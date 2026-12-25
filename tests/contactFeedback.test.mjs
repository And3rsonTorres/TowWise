import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
import {
  dispatchFeedbackAlert,
  buildGitHubIssuePayload,
  buildDiscordWebhookPayload,
  isValidDiscordWebhookUrl,
  isValidGitHubRepo,
} from "../app/lib/utils/feedbackNotifier.ts";
import { POST } from "../app/api/contact/route.ts";

console.log("🧪 Running TowWise Feedback Notification & POST /api/contact Fallback Tests...\n");

let ipCounter = 10;
const makeContactReq = (payload) =>
  new NextRequest("http://localhost:3000/api/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "x-real-ip": `198.51.100.${++ipCounter}`,
    },
    body: JSON.stringify(payload),
  });

// 1. Non-actionable categories ("general", "feature_request") skip alerting with zero fetch calls
{
  let called = 0;
  const fetchSpy = async () => {
    called++;
    return new Response("ok", { status: 200 });
  };
  for (const cat of ["general", "feature_request"]) {
    const res = await dispatchFeedbackAlert(
      { FeedbackType: cat, Message: "Love the calculator!", savedToDatabase: false },
      {
        env: {
          GITHUB_FEEDBACK_TOKEN: "ghp_test",
          GITHUB_REPO: "And3rsonTorres/TowWise",
          DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/abc",
        },
        fetchFn: fetchSpy,
      }
    );
    assert.equal(res.eligible, false);
    assert.equal(res.dispatched, false);
  }
  assert.equal(called, 0, "general/feature_request must not call webhook APIs");
  console.log("  ✓ Non-actionable categories (general, feature_request) skip webhooks");
}

// 2. Unset env vars resolve cleanly with zero errors
{
  let called = 0;
  const res = await dispatchFeedbackAlert(
    {
      FeedbackType: "missing_vehicle",
      VehicleContext: { Year: 2026, Make: "Lexus", Model: "TX 500h" },
      Message: "Please add 2026 Lexus TX 500h towing specs.",
      savedToDatabase: true,
      feedbackId: "65f000000000000000000001",
    },
    { env: {}, fetchFn: async () => ((called++), new Response("ok", { status: 200 })) }
  );
  assert.equal(res.eligible, true);
  assert.equal(res.dispatched, false);
  assert.equal(res.channels.github, "skipped");
  assert.equal(res.channels.discord, "skipped");
  assert.equal(called, 0);
  console.log("  ✓ Unset webhook env vars skip cleanly with zero outbound calls");
}

// 3. GitHub Issues & Discord dispatch with PII redaction and mention suppression
{
  const calls = [];
  const res = await dispatchFeedbackAlert(
    {
      FeedbackType: "incorrect_spec",
      Rating: 4,
      VehicleContext: { Year: 2024, Make: "Ford", Model: "F-150", Trim: "3.5L PowerBoost" },
      Message: "Reach me at driver@example.com — PowerBoost max tow should be 11,200 lbs.",
      savedToDatabase: true,
      feedbackId: "65f000000000000000000002",
    },
    {
      env: {
        GITHUB_FEEDBACK_TOKEN: "ghp_secret_token",
        GITHUB_REPO: "And3rsonTorres/TowWise",
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123456/secret_hook",
      },
      fetchFn: async (url, init) => {
        calls.push({ url: String(url), headers: init.headers, body: JSON.parse(String(init.body)) });
        return new Response(JSON.stringify({ id: 42 }), { status: 201 });
      },
    }
  );

  assert.equal(res.eligible, true);
  assert.equal(res.dispatched, true);
  assert.equal(res.channels.github, "sent");
  assert.equal(res.channels.discord, "sent");
  assert.equal(calls.length, 2);

  const gh = calls.find((c) => c.url.includes("api.github.com"));
  assert.equal(gh.url, "https://api.github.com/repos/And3rsonTorres/TowWise/issues");
  assert.equal(gh.headers.Authorization, "Bearer ghp_secret_token");
  assert.deepEqual(gh.body.labels, ["user-feedback", "spec-correction"]);
  assert.ok(gh.body.title.includes("[Spec Correction] 2024 Ford F-150"));
  assert.ok(!gh.body.body.includes("driver@example.com"), "Inline email must be redacted from public GitHub Issues");
  assert.ok(gh.body.body.includes("[email redacted]"));
  assert.ok(gh.body.body.includes("65f000000000000000000002"));

  const discord = calls.find((c) => c.url.includes("discord.com"));
  assert.deepEqual(discord.body.allowed_mentions, { parse: [] });
  assert.ok(!discord.body.embeds[0].description.includes("driver@example.com"));
  console.log("  ✓ GitHub Issue & Discord dispatch verified with PII redaction and mention suppression");
}

// 4. SSRF / repo format validation rejects unsafe env values
{
  assert.equal(isValidGitHubRepo("And3rsonTorres/TowWise"), true);
  assert.equal(isValidGitHubRepo("../evil/repo"), false);
  assert.equal(isValidDiscordWebhookUrl("https://discord.com/api/webhooks/123/abc"), true);
  assert.equal(isValidDiscordWebhookUrl("http://discord.com/api/webhooks/123/abc"), false);
  assert.equal(isValidDiscordWebhookUrl("https://evil.example/api/webhooks/123/abc"), false);

  let called = 0;
  const res = await dispatchFeedbackAlert(
    { FeedbackType: "missing_vehicle", Message: "Missing 2026 Scout Terra", savedToDatabase: false },
    {
      env: {
        GITHUB_FEEDBACK_TOKEN: "ghp_test",
        GITHUB_REPO: "../../admin",
        DISCORD_WEBHOOK_URL: "https://169.254.169.254/latest/meta-data",
      },
      fetchFn: async () => ((called++), new Response("ok", { status: 200 })),
    }
  );
  assert.equal(called, 0, "Invalid repo or non-Discord URL must never be fetched");
  assert.equal(res.channels.github, "failed");
  assert.equal(res.channels.discord, "failed");
  console.log("  ✓ SSRF & GITHUB_REPO format guards block invalid destinations");
}

// 5. Partial & total downstream failures (500 / network throw / timeout) never throw
{
  const partial = await dispatchFeedbackAlert(
    { FeedbackType: "missing_vehicle", Message: "Please add 2026 Ramcharger", savedToDatabase: false },
    {
      env: {
        GITHUB_FEEDBACK_TOKEN: "ghp_test",
        GITHUB_REPO: "And3rsonTorres/TowWise",
        DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/abc",
      },
      fetchFn: async (url) => {
        if (String(url).includes("api.github.com")) {
          return new Response("Internal Server Error", { status: 500 });
        }
        return new Response(null, { status: 204 });
      },
    }
  );
  assert.equal(partial.channels.github, "failed");
  assert.equal(partial.channels.discord, "sent");
  assert.equal(partial.dispatched, true);

  const timedOut = await dispatchFeedbackAlert(
    { FeedbackType: "missing_vehicle", Message: "Please add 2026 Rivian R2", savedToDatabase: false },
    {
      env: { DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/123/abc" },
      timeoutMs: 30,
      fetchFn: (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    }
  );
  assert.equal(timedOut.channels.discord, "failed");
  assert.equal(timedOut.dispatched, false);
  console.log("  ✓ Partial channel 500s and webhook timeouts isolate cleanly without throwing");
}

// 6. End-to-end POST /api/contact fallback behavior when DB is unset & webhooks fail or succeed
{
  const savedEnv = {
    TOWING_URI: process.env.TOWING_URI,
    FEEDBACK_DB_URI: process.env.FEEDBACK_DB_URI,
    GITHUB_FEEDBACK_TOKEN: process.env.GITHUB_FEEDBACK_TOKEN,
    GITHUB_REPO: process.env.GITHUB_REPO,
    DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL,
  };
  const origFetch = globalThis.fetch;

  try {
    delete process.env.TOWING_URI;
    delete process.env.FEEDBACK_DB_URI;
    delete process.env.GITHUB_FEEDBACK_TOKEN;
    delete process.env.GITHUB_REPO;
    delete process.env.DISCORD_WEBHOOK_URL;

    // 6a. Unconfigured DB + unconfigured webhooks -> HTTP 200
    const resUnset = await POST(
      makeContactReq({
        Name: "Jane Driver",
        Email: "jane.driver@example.com",
        FeedbackType: "missing_vehicle",
        VehicleContext: { Year: 2026, Make: "Scout", Model: "Traveler" },
        Message: "Please add the 2026 Scout Traveler SUV.",
      })
    );
    assert.equal(resUnset.status, 200);
    const jsonUnset = await resUnset.json();
    assert.equal(jsonUnset.savedToDatabase, false);

    // 6b. Configured webhooks that fail (throw network error) -> POST /api/contact STILL returns HTTP 200
    process.env.GITHUB_FEEDBACK_TOKEN = "ghp_test";
    process.env.GITHUB_REPO = "And3rsonTorres/TowWise";
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/999/fail";
    const capturedBodies = [];
    globalThis.fetch = async (_url, init) => {
      capturedBodies.push(String(init?.body || ""));
      throw new Error("Simulated upstream outage");
    };

    const resFail = await POST(
      makeContactReq({
        Name: "Jane PrivateName",
        Email: "jane.private@example.com",
        FeedbackType: "spec_correction",
        VehicleContext: { Year: 2025, Make: "Toyota", Model: "Tundra" },
        Message: "Tundra Limited hybrid towing limit check.",
      })
    );
    assert.equal(resFail.status, 200, "POST /api/contact must still return 200 when webhooks fail");
    assert.equal(capturedBodies.length, 2, "spec_correction alias should normalize and attempt both channels");
    for (const rawBody of capturedBodies) {
      assert.ok(!rawBody.includes("Jane PrivateName"), "Submitter Name must never be sent to GitHub/Discord");
      assert.ok(!rawBody.includes("jane.private@example.com"), "Submitter Email must never be sent to GitHub/Discord");
    }

    // 6c. Payload builder sanity check for missing_vehicle
    const ghBuild = buildGitHubIssuePayload({
      FeedbackType: "missing_vehicle",
      VehicleContext: { Year: 2026, Make: "Rivian", Model: "R2" },
      Message: "Add Rivian R2 specs",
      savedToDatabase: false,
    });
    assert.deepEqual(ghBuild.labels, ["user-feedback", "missing-vehicle"]);
    const dcBuild = buildDiscordWebhookPayload({
      FeedbackType: "missing_vehicle",
      VehicleContext: { Year: 2026, Make: "Rivian", Model: "R2" },
      Message: "Add Rivian R2 specs",
      savedToDatabase: false,
    });
    assert.equal(dcBuild.embeds[0].color, 0x14b8a6);
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
  console.log("  ✓ POST /api/contact returns 200 on unset & failing webhooks and never leaks Name/Email PII");
}

console.log("\n🎉 All 6 Feedback Notification & /api/contact Fallback Test Suites Passed!");
