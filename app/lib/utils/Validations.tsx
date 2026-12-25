/**
 * Zod schemas for input validation:
 * - TowingSchema: Validates vehicle lookup criteria (Year, Make, Model, TrimName).
 * - ContactSchema: Validates user feedback submissions with optional category, rating, and vehicleContext.
 * - VisionSchema: Validates Cloud Vision photo scans (image size, mime allowlist, mode, sanitized hint).
 */
import { z } from "zod";

const str = (max: number) => z.string().trim().max(max);

export const TowingSchema = z.object({
  Year: z.number().int().min(1970, "Must be a valid model year").max(2100),
  Make: str(60).min(2, "Must be at least 2 characters"),
  Model: str(60).min(1, "Model is required"),
  TrimName: str(200).optional(),
});

export const ContactSchema = z.object({
  Name: str(80).min(2, "Name must be at least 2 characters"),
  Email: str(254).email("Please provide a valid email address"),
  FeedbackType: z
    .enum(["missing_vehicle", "incorrect_spec", "spec_correction", "feature_request", "general"])
    .optional()
    .default("general")
    .transform((v) => (v === "spec_correction" ? "incorrect_spec" : v)),
  Rating: z.number().int().min(1).max(5).optional(),
  VehicleContext: z
    .object({
      Year: z.number().int().min(1900).max(2100).optional(),
      Make: str(60).optional(),
      Model: str(60).optional(),
      Trim: str(200).optional(),
      VIN: str(17).optional(),
    })
    .optional(),
  Message: str(2000).min(5, "Message must be at least 5 characters"),
});

export const VISION_MAX_BYTES = 4_000_000;
export const VisionSchema = z.object({
  imageBase64: z.string().min(100).max(VISION_MAX_BYTES, "Image is too large"),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]).default("image/jpeg"),
  mode: z.enum(["door_jamb", "rpo_sticker", "hardware_check"]).default("door_jamb"),
  vehicleHint: z
    .string()
    .default("")
    .transform((s) => s.replace(/[^\w\s.\-/]/g, "").trim().slice(0, 80)),
});
export type VisionScanMode = z.infer<typeof VisionSchema>["mode"];

export const ReverseSearchSchema = z.object({
  trailerWeight: z.coerce.number().finite().min(500, "Trailer weight must be at least 500 lbs").max(38000, "Trailer weight cannot exceed 38,000 lbs"),
  safetyRule: z.enum(["80", "raw"]).default("80"),
  towType: z.enum(["all", "conventional", "weight_distributing", "fifth_wheel", "gooseneck"]).default("all"),
  bodyStyle: z.enum(["all", "truck", "suv", "compact", "van", "ev"]).default("all"),
  drivetrain: z.enum(["all", "4WD", "AWD", "RWD", "FWD", "2WD"]).default("all"),
  make: str(60).optional(),
  minYear: z.coerce.number().int().min(1990).max(2040).optional(),
  maxYear: z.coerce.number().int().min(1990).max(2040).optional(),
  sort: z.enum(["capacity_desc", "capacity_asc", "headroom_best", "year_desc", "name_asc"]).default("capacity_desc"),
  groupBy: z.enum(["model", "year"]).default("model"),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type ReverseSearchInput = z.infer<typeof ReverseSearchSchema>;

