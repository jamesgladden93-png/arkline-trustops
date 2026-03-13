import { Router } from "express";
import { z } from "zod";
import { updateProcessingJob, getProcessingJob, updateQuestionnaireStatus, createFile } from "./db";
import { notifyOwner } from "./_core/notification";

const router = Router();

// Webhook secret - should be set in environment variables
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "default-secret-change-me";

// Middleware to validate webhook requests
const validateWebhookSecret = (req: any, res: any, next: any) => {
  const secret = req.headers["x-webhook-secret"];
  if (secret !== WEBHOOK_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
};

// Webhook endpoint for processing status updates
router.post("/processing-status", validateWebhookSecret, async (req, res) => {
  try {
    const payload = z.object({
      questionnaireId: z.number(),
      status: z.enum(["pending", "processing", "completed", "failed"]),
      progress: z.number().min(0).max(100).optional(),
      errorMessage: z.string().optional(),
      completedFileUrl: z.string().optional(),
      completedFileName: z.string().optional(),
    }).parse(req.body);

    // Get the processing job
    const job = await getProcessingJob(payload.questionnaireId);
    if (!job) {
      return res.status(404).json({ error: "Processing job not found" });
    }

    // Update processing job status
    await updateProcessingJob(
      job.id,
      payload.status,
      payload.progress || 0,
      payload.errorMessage
    );

    // Update questionnaire status
    await updateQuestionnaireStatus(
      payload.questionnaireId,
      payload.status,
      payload.progress || 0
    );

    // If completed, create a file record for the completed questionnaire
    if (payload.status === "completed" && payload.completedFileUrl && payload.completedFileName) {
      await createFile(
        payload.questionnaireId,
        "completed_questionnaire",
        payload.completedFileName,
        `completed/${payload.questionnaireId}/${payload.completedFileName}`,
        payload.completedFileUrl,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    }

    // Send notification to owner on completion
    if (payload.status === "completed") {
      await notifyOwner({
        title: "Questionnaire Processing Complete",
        content: `Questionnaire #${payload.questionnaireId} has been successfully processed and is ready for download.`,
      });
    }

    // Send notification on failure
    if (payload.status === "failed") {
      await notifyOwner({
        title: "Questionnaire Processing Failed",
        content: `Questionnaire #${payload.questionnaireId} failed to process.\n\nError: ${payload.errorMessage || "Unknown error"}`,
      });
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error("[Webhook] Error processing status update:", error);
    res.status(400).json({ error: error.message || "Failed to process webhook" });
  }
});

export default router;
