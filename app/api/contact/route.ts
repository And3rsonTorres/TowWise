import { ConnectFeedbackDB } from "@/app/lib/mongo/index";
import { getFeedbackModel } from "@/app/models/Contact";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ContactSchema } from "@/app/lib/utils/Validations";
import { guardRequest, readJsonWithLimit } from "@/app/lib/utils/guard";

/**
 * Handles POST requests for user feedback, inquiries, and missing vehicle requests.
 * Saves to the dedicated Feedback MongoDB Atlas database (FEEDBACK_DB_URI or TOWING_URI).
 * Falls back to non-PII serverless logging if no database connection string is configured.
 */
export async function POST(req: NextRequest) {
  const blocked = await guardRequest(req, "contact", { maxBytes: 16_384, requireOrigin: true });
  if (blocked) return blocked;
  try {
    const body = await readJsonWithLimit(req, 16_384);
    if (body.error) return body.error;
    const parsed = ContactSchema.safeParse(body.data);

    if (!parsed.success) {
      return NextResponse.json(
        { error: z.flattenError(parsed.error) },
        { status: 400 }
      );
    }

    const { Name, Email, FeedbackType, Rating, VehicleContext, Message } = parsed.data;

    let savedToDatabase = false;
    let feedbackId = null;

    try {
      const feedbackConn = await ConnectFeedbackDB();
      if (feedbackConn) {
        const FeedbackModel = getFeedbackModel(feedbackConn);
        const newDoc = new FeedbackModel({
          Name,
          Email,
          FeedbackType: FeedbackType || "general",
          Rating,
          VehicleContext,
          Message,
          Status: "new",
        });
        const saved = await newDoc.save();
        savedToDatabase = true;
        feedbackId = saved._id;
        console.log(`[TowWise Feedback] Saved feedback document #${saved._id} to MongoDB Atlas.`);
      } else {
        console.log("[TowWise Feedback (Serverless Log, PII redacted)]", {
          FeedbackType,
          Rating,
          VehicleContext,
          messageLength: Message.length,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (dbErr: any) {
      console.warn("Could not write to MongoDB Atlas, falling back to serverless log:", dbErr.message);
    }

    return NextResponse.json(
      {
        message: "Your feedback has been received! Thank you for helping improve TowWise.",
        savedToDatabase,
        id: feedbackId,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error processing feedback submission:", error);
    return NextResponse.json(
      { error: "An error occurred while submitting your feedback. Please try again." },
      { status: 500 }
    );
  }
}
