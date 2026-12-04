import { NextRequest, NextResponse } from "next/server";
import { lookupOemCodes } from "@/app/lib/utils/OemTowCodes";
import { guardRequest, readJsonWithLimit } from "@/app/lib/utils/guard";
import { VISION_MAX_BYTES, VisionSchema, type VisionScanMode } from "@/app/lib/utils/Validations";

export type { VisionScanMode };

const VISION_TIMEOUT_MS = 15_000;
const MODE_PROMPTS: Record<VisionScanMode, string> = {
  door_jamb:
    "Inspect this vehicle door-jamb tire/loading or certification sticker. Extract JSON only with keys: vin (string|null), payloadLbs (number|null - from 'combined weight of occupants and cargo should never exceed XXXX lbs'), gvwrLbs (number|null), axleCode (string|null - from AXLE field), axleRatio (string|null), summary (short 1-sentence string).",
  rpo_sticker:
    "Inspect this vehicle window sticker (Monroney) or glovebox RPO/SPID code sticker. Extract JSON only with keys: vin (string|null), rpoCodes (array of 3-char strings like NHT, Z82, 53T, 53C, AHC, GT4), towPackageName (string|null), axleRatio (string|null), summary (short 1-sentence string).",
  hardware_check:
    "Inspect this vehicle rear hitch receiver, wiring plug, or dashboard trailer brake controller photo. Extract JSON only with keys: hitchClass (string|null e.g. 'Class III', 'Class IV', 'Class V'), has7Pin (boolean|null), hasBrakeController (boolean|null), towPackageName (string|null), summary (short 1-sentence string).",
};

export async function POST(req: NextRequest) {
  const maxBytes = VISION_MAX_BYTES + 4096;
  const extra = { fallbackToOffline: true };
  const blocked = await guardRequest(req, "vision", { maxBytes, requireOrigin: true, extra });
  if (blocked) return blocked;
  try {
    const body = await readJsonWithLimit(req, maxBytes, extra);
    if (body.error) return body.error;
    const input = VisionSchema.safeParse(body.data);
    if (!input.success) {
      return NextResponse.json({ fallbackToOffline: true, error: "Invalid image scan request." }, { status: 400 });
    }
    const { imageBase64, mimeType, mode: scanMode, vehicleHint } = input.data;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          fallbackToOffline: true,
          error:
            "Cloud Vision API key (GEMINI_API_KEY) is not configured on this server. Use Offline Barcode Scan, On-Device AI, or Manual OEM Code Entry.",
        },
        { status: 503 }
      );
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
    const prompt = `${MODE_PROMPTS[scanMode]}${
      vehicleHint ? ` Vehicle context: ${vehicleHint}.` : ""
    } Return ONLY valid JSON without markdown code fences.`;

    const geminiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(VISION_TIMEOUT_MS),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      }),
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          fallbackToOffline: true,
          error: `Cloud Vision returned HTTP ${response.status}.`,
        },
        { status: 502 }
      );
    }

    const data = await response.json();
    const textOut = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    let parsed: Record<string, any> = {};
    try {
      parsed = JSON.parse(textOut);
    } catch {
      parsed = { summary: "Could not parse structured fields from image." };
    }

    // Cross-reference any extracted axleCode or rpoCodes against our verified offline dictionary
    const codeTokens = [
      parsed.axleCode || "",
      ...(Array.isArray(parsed.rpoCodes) ? parsed.rpoCodes : []),
    ]
      .filter(Boolean)
      .join(" ");
    const matchedCodes = lookupOemCodes(codeTokens);

    const resolvedAxleRatio =
      parsed.axleRatio ||
      matchedCodes.find((m) => m.axleRatio)?.axleRatio ||
      undefined;
    const resolvedTowPackage =
      parsed.towPackageName ||
      matchedCodes.find((m) => m.towPackageHint)?.towPackageHint ||
      undefined;

    return NextResponse.json({
      source: "cloud_vision",
      vin: parsed.vin || undefined,
      payloadLbs: typeof parsed.payloadLbs === "number" ? parsed.payloadLbs : undefined,
      gvwrLbs: typeof parsed.gvwrLbs === "number" ? parsed.gvwrLbs : undefined,
      axleCode: parsed.axleCode || undefined,
      axleRatio: resolvedAxleRatio,
      rpoCodes: Array.isArray(parsed.rpoCodes) ? parsed.rpoCodes : undefined,
      towPackageName: resolvedTowPackage,
      hitchClass: parsed.hitchClass || undefined,
      has7Pin: typeof parsed.has7Pin === "boolean" ? parsed.has7Pin : undefined,
      hasBrakeController:
        typeof parsed.hasBrakeController === "boolean"
          ? parsed.hasBrakeController
          : matchedCodes.some((m) => m.hasBrakeController) || undefined,
      matchedCodes,
      confidence: "high",
      summary:
        parsed.summary ||
        "Scanned image successfully via Cloud Vision.",
    });
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    console.error("Vision tow-package scan error:", timedOut ? "Upstream timeout" : err);
    return NextResponse.json(
      { fallbackToOffline: true, error: timedOut ? "Cloud Vision timed out." : "Unexpected error during image analysis." },
      { status: timedOut ? 504 : 500 }
    );
  }
}
