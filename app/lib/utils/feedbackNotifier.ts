/**
 * Non-blocking, PII-redacted feedback notification router for POST /api/contact.
 *
 * Routes actionable user reports (`missing_vehicle` and `incorrect_spec`) to optional
 * GitHub Issues (`GITHUB_FEEDBACK_TOKEN` + `GITHUB_REPO`) and/or Discord webhooks
 * (`DISCORD_WEBHOOK_URL`) using native `fetch` with a strict timeout.
 *
 * Security & privacy invariants:
 * - Never accepts or forwards submitter `Name` or `Email` (stored privately in MongoDB Atlas).
 * - Redacts inline email addresses from public GitHub Issue bodies.
 * - Enforces strict allowlists on `GITHUB_REPO` (`owner/repo`) and Discord webhook origins.
 * - Uses `Promise.allSettled` + bounded timeout so downstream failures never break user submissions.
 */

export type FeedbackCategory =
  | "missing_vehicle"
  | "incorrect_spec"
  | "feature_request"
  | "general";

export type AlertableFeedbackCategory = "missing_vehicle" | "incorrect_spec";

export interface FeedbackVehicleContext {
  Year?: number;
  Make?: string;
  Model?: string;
  Trim?: string;
  VIN?: string;
}

export interface FeedbackAlertPayload {
  FeedbackType: FeedbackCategory;
  Rating?: number;
  VehicleContext?: FeedbackVehicleContext;
  Message: string;
  feedbackId?: string | null;
  savedToDatabase: boolean;
}

export type ChannelStatus = "sent" | "failed" | "skipped";

export interface FeedbackDispatchResult {
  eligible: boolean;
  dispatched: boolean;
  channels: {
    github: ChannelStatus;
    discord: ChannelStatus;
  };
}

export interface FeedbackDispatchOptions {
  env?: Record<string, string | undefined>;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const VALID_GITHUB_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ALLOWED_DISCORD_HOSTS = new Set([
  "discord.com",
  "discordapp.com",
  "ptb.discord.com",
  "canary.discord.com",
]);
const INLINE_EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const DEFAULT_TIMEOUT_MS = 3_500;

export function isAlertableFeedbackType(
  category: string | undefined
): category is AlertableFeedbackCategory {
  return category === "missing_vehicle" || category === "incorrect_spec";
}

export function isValidGitHubRepo(repo: string): boolean {
  return VALID_GITHUB_REPO_RE.test(repo.trim());
}

export function isValidDiscordWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === "https:" &&
      ALLOWED_DISCORD_HOSTS.has(parsed.hostname.toLowerCase()) &&
      parsed.pathname.startsWith("/api/webhooks/")
    );
  } catch {
    return false;
  }
}

function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function redactInlineEmails(text: string): string {
  return text.replace(INLINE_EMAIL_RE, "[email redacted]");
}

function sanitizeCodeFenceContent(text: string, maxLen: number): string {
  return redactInlineEmails(stripControlChars(text))
    .replace(/```/g, "'''")
    .trim()
    .slice(0, maxLen);
}

export function formatVehicleSummary(ctx?: FeedbackVehicleContext): string {
  if (!ctx) return "Unspecified vehicle";
  const core = [ctx.Year ? String(ctx.Year) : "", ctx.Make?.trim() || "", ctx.Model?.trim() || ""]
    .filter(Boolean)
    .join(" ");
  const trim = ctx.Trim?.trim();
  if (core && trim) return `${core} (${trim.slice(0, 80)})`;
  return core || trim?.slice(0, 80) || "Unspecified vehicle";
}

export function buildGitHubIssuePayload(payload: FeedbackAlertPayload) {
  const isMissing = payload.FeedbackType === "missing_vehicle";
  const tag = isMissing ? "Missing Vehicle" : "Spec Correction";
  const vehicleSummary = formatVehicleSummary(payload.VehicleContext);
  const title = stripControlChars(`[${tag}] ${vehicleSummary}`).slice(0, 120);
  const safeMessage = sanitizeCodeFenceContent(payload.Message, 1800);

  const details: string[] = [
    `- **Category:** \`${payload.FeedbackType}\``,
    `- **Vehicle:** ${stripControlChars(vehicleSummary)}`,
  ];
  if (payload.VehicleContext?.VIN) {
    details.push(`- **VIN:** \`${stripControlChars(payload.VehicleContext.VIN)}\``);
  }
  if (typeof payload.Rating === "number") {
    details.push(`- **Rating:** ${payload.Rating}/5`);
  }
  details.push(
    `- **MongoDB Atlas (\`Towing/contacts\`):** ${
      payload.savedToDatabase && payload.feedbackId
        ? `Saved (\`${stripControlChars(payload.feedbackId)}\`)`
        : "Not persisted (fallback log only)"
    }`
  );

  const body = [
    `## User ${tag} Report`,
    "",
    ...details,
    "",
    "### Submitted Details",
    "```text",
    safeMessage,
    "```",
    "",
    "_Submitter Name and Email are intentionally omitted from public GitHub Issues and retained only in MongoDB Atlas (`Towing/contacts`)._",
  ].join("\n");

  return {
    title,
    body,
    labels: ["user-feedback", isMissing ? "missing-vehicle" : "spec-correction"],
  };
}

export function buildDiscordWebhookPayload(payload: FeedbackAlertPayload) {
  const isMissing = payload.FeedbackType === "missing_vehicle";
  const tag = isMissing ? "Missing Vehicle Request" : "Spec Correction Report";
  const vehicleSummary = formatVehicleSummary(payload.VehicleContext);
  const safeMessage = sanitizeCodeFenceContent(payload.Message, 900);

  const fields = [
    { name: "Category", value: `\`${payload.FeedbackType}\``, inline: true },
    { name: "Vehicle", value: stripControlChars(vehicleSummary).slice(0, 200), inline: true },
    {
      name: "Atlas Record",
      value:
        payload.savedToDatabase && payload.feedbackId
          ? `\`${stripControlChars(payload.feedbackId)}\``
          : "Fallback log only",
      inline: true,
    },
  ];

  if (payload.VehicleContext?.VIN) {
    fields.push({ name: "VIN", value: `\`${stripControlChars(payload.VehicleContext.VIN)}\``, inline: true });
  }
  if (typeof payload.Rating === "number") {
    fields.push({ name: "Rating", value: `${payload.Rating}/5`, inline: true });
  }

  return {
    allowed_mentions: { parse: [] as string[] },
    embeds: [
      {
        title: `TowWise Feedback · ${tag}`,
        color: isMissing ? 0x14b8a6 : 0xf97316,
        description: safeMessage,
        fields,
        footer: { text: "PII redacted · Full submission stored in MongoDB Atlas (Towing/contacts)" },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

async function postJsonWithTimeout(
  fetchFn: typeof fetch,
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Dispatches optional GitHub Issue and/or Discord alerts for actionable feedback.
 * Always resolves cleanly and never throws, so POST /api/contact never fails due to alerting.
 */
export async function dispatchFeedbackAlert(
  payload: FeedbackAlertPayload,
  options: FeedbackDispatchOptions = {}
): Promise<FeedbackDispatchResult> {
  const result: FeedbackDispatchResult = {
    eligible: isAlertableFeedbackType(payload.FeedbackType),
    dispatched: false,
    channels: {
      github: "skipped",
      discord: "skipped",
    },
  };

  if (!result.eligible) {
    return result;
  }

  const env = options.env ?? process.env;
  const fetchFn = options.fetchFn ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (typeof fetchFn !== "function") {
    return result;
  }

  const githubToken = env.GITHUB_FEEDBACK_TOKEN?.trim() || "";
  const githubRepo = env.GITHUB_REPO?.trim() || "";
  const discordUrl = env.DISCORD_WEBHOOK_URL?.trim() || "";

  const tasks: Promise<void>[] = [];

  if (githubToken && githubRepo) {
    if (!isValidGitHubRepo(githubRepo)) {
      console.warn("[TowWise Feedback] Ignoring invalid GITHUB_REPO format (expected owner/repo).");
      result.channels.github = "failed";
    } else {
      tasks.push(
        (async () => {
          try {
            const issuePayload = buildGitHubIssuePayload(payload);
            const res = await postJsonWithTimeout(
              fetchFn,
              `https://api.github.com/repos/${githubRepo}/issues`,
              {
                Authorization: `Bearer ${githubToken}`,
                Accept: "application/vnd.github+json",
                "Content-Type": "application/json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "TowWise-Feedback-Bot",
              },
              issuePayload,
              timeoutMs
            );
            if (!res.ok) {
              console.warn(`[TowWise Feedback] GitHub Issue dispatch returned HTTP ${res.status}.`);
              result.channels.github = "failed";
              return;
            }
            result.channels.github = "sent";
            result.dispatched = true;
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "unknown error";
            console.warn(`[TowWise Feedback] GitHub Issue dispatch failed: ${msg}`);
            result.channels.github = "failed";
          }
        })()
      );
    }
  }

  if (discordUrl) {
    if (!isValidDiscordWebhookUrl(discordUrl)) {
      console.warn("[TowWise Feedback] Ignoring invalid DISCORD_WEBHOOK_URL origin.");
      result.channels.discord = "failed";
    } else {
      tasks.push(
        (async () => {
          try {
            const discordPayload = buildDiscordWebhookPayload(payload);
            const res = await postJsonWithTimeout(
              fetchFn,
              discordUrl,
              { "Content-Type": "application/json" },
              discordPayload,
              timeoutMs
            );
            if (!res.ok) {
              console.warn(`[TowWise Feedback] Discord webhook returned HTTP ${res.status}.`);
              result.channels.discord = "failed";
              return;
            }
            result.channels.discord = "sent";
            result.dispatched = true;
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "unknown error";
            console.warn(`[TowWise Feedback] Discord webhook dispatch failed: ${msg}`);
            result.channels.discord = "failed";
          }
        })()
      );
    }
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }

  return result;
}
