import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { notifyOwner } from "./_core/notification";
import { createQuestionnaire, getUserQuestionnaires, getQuestionnaireById, updateQuestionnaireStatus, createFile, getQuestionnaireFiles, createProcessingJob, getProcessingJob, updateProcessingJob } from "./db";
import { storagePut, storageGet } from "./storage";
import { createUserWithPassword, authenticateUser, hashPassword, verifyPassword, getUserByEmail } from "./auth";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    
    signup: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string().min(8),
        companyName: z.string().min(1),
      }))
      .mutation(async ({ input }) => {
        try {
          const user = await createUserWithPassword(input.email, input.password, input.companyName);
          return { success: true, user };
        } catch (error: any) {
          throw new Error(error.message || "Failed to create account");
        }
      }),
    
    login: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await getUserByEmail(input.email);
          if (!user) throw new Error("Invalid email or password");
          
          // TODO: Implement password verification with stored hash
          // For now, authenticate the user
          const authenticated = await authenticateUser(input.email, input.password);
          if (!authenticated) throw new Error("Invalid email or password");
          
          return { success: true, user: authenticated };
        } catch (error: any) {
          throw new Error(error.message || "Failed to login");
        }
      }),
    
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  contact: router({
    submitEmail: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .mutation(async ({ input }) => {
        // Send notification to owner
        await notifyOwner({
          title: "New TrustOps Signup",
          content: `Email: ${input.email}\n\nA new prospect has signed up for Arkline TrustOps.`,
        });
        
        return { success: true };
      }),
  }),

  questionnaires: router({
    list: protectedProcedure
      .query(async ({ ctx }) => {
        return await getUserQuestionnaires(ctx.user!.id);
      }),
    
    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await createQuestionnaire(ctx.user!.id, input.title, input.description);
      }),
    
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return await getQuestionnaireById(input.id, ctx.user!.id);
      }),
    
    uploadQuestionnaire: protectedProcedure
      .input(z.object({
        questionnaireId: z.number(),
        fileName: z.string(),
        fileData: z.instanceof(Buffer),
        mimeType: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Verify questionnaire belongs to user
        const questionnaire = await getQuestionnaireById(input.questionnaireId, ctx.user!.id);
        if (!questionnaire) throw new Error("Questionnaire not found");
        
        // Upload to S3
        const fileKey = `questionnaires/${ctx.user!.id}/${input.questionnaireId}/${input.fileName}`;
        const { url } = await storagePut(fileKey, input.fileData, input.mimeType);
        
        // Create file record
        const file = await createFile(
          input.questionnaireId,
          "questionnaire",
          input.fileName,
          fileKey,
          url,
          input.mimeType,
          input.fileData.length
        );
        
        // Update questionnaire status
        await updateQuestionnaireStatus(input.questionnaireId, "uploaded");
        
        return file;
      }),
    
    uploadComplianceDocs: protectedProcedure
      .input(z.object({
        questionnaireId: z.number(),
        files: z.array(z.object({
          fileName: z.string(),
          fileData: z.instanceof(Buffer),
          mimeType: z.string(),
        })),
      }))
      .mutation(async ({ ctx, input }) => {
        // Verify questionnaire belongs to user
        const questionnaire = await getQuestionnaireById(input.questionnaireId, ctx.user!.id);
        if (!questionnaire) throw new Error("Questionnaire not found");
        
        const uploadedFiles = [];
        
        for (const file of input.files) {
          const fileKey = `compliance-docs/${ctx.user!.id}/${input.questionnaireId}/${file.fileName}`;
          const { url } = await storagePut(fileKey, file.fileData, file.mimeType);
          
          const fileRecord = await createFile(
            input.questionnaireId,
            "compliance_doc",
            file.fileName,
            fileKey,
            url,
            file.mimeType,
            file.fileData.length
          );
          
          uploadedFiles.push(fileRecord);
        }
        
        return uploadedFiles;
      }),
    
    submit: protectedProcedure
      .input(z.object({ questionnaireId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        // Verify questionnaire belongs to user
        const questionnaire = await getQuestionnaireById(input.questionnaireId, ctx.user!.id);
        if (!questionnaire) throw new Error("Questionnaire not found");
        
        // Create processing job
        const job = await createProcessingJob(input.questionnaireId);
        
        // Update questionnaire status
        await updateQuestionnaireStatus(input.questionnaireId, "processing");
        
        return job;
      }),
    
    getStatus: protectedProcedure
      .input(z.object({ questionnaireId: z.number() }))
      .query(async ({ ctx, input }) => {
        // Verify questionnaire belongs to user
        const questionnaire = await getQuestionnaireById(input.questionnaireId, ctx.user!.id);
        if (!questionnaire) throw new Error("Questionnaire not found");
        
        const job = await getProcessingJob(input.questionnaireId);
        return { questionnaire, job };
      }),
    
    download: protectedProcedure
      .input(z.object({ questionnaireId: z.number() }))
      .query(async ({ ctx, input }) => {
        // Verify questionnaire belongs to user
        const questionnaire = await getQuestionnaireById(input.questionnaireId, ctx.user!.id);
        if (!questionnaire) throw new Error("Questionnaire not found");
        
        // Get completed questionnaire file
        const files = await getQuestionnaireFiles(input.questionnaireId);
        const completedFile = files.find(f => f.fileType === "completed_questionnaire");
        
        if (!completedFile) throw new Error("Completed questionnaire not found");
        
        // Get presigned download URL
        const { url } = await storageGet(completedFile.fileKey);
        
        return { url, fileName: completedFile.fileName };
      }),
  }),

  webhooks: router({
    processingStatus: publicProcedure
      .input(z.object({
        questionnaireId: z.number(),
        status: z.enum(["pending", "processing", "completed", "failed"]),
        progress: z.number().min(0).max(100).optional(),
        errorMessage: z.string().optional(),
        completedFileUrl: z.string().optional(),
        completedFileName: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          // Get the processing job
          const job = await getProcessingJob(input.questionnaireId);
          if (!job) throw new Error("Processing job not found");
          
          // Update processing job status
          await updateProcessingJob(
            job.id,
            input.status,
            input.progress || 0,
            input.errorMessage
          );
          
          // Update questionnaire status
          await updateQuestionnaireStatus(input.questionnaireId, input.status, input.progress || 0);
          
          // If completed, create a file record for the completed questionnaire
          if (input.status === "completed" && input.completedFileUrl && input.completedFileName) {
            await createFile(
              input.questionnaireId,
              "completed_questionnaire",
              input.completedFileName,
              `completed/${input.questionnaireId}/${input.completedFileName}`,
              input.completedFileUrl,
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            );
          }
          
          // Send notification to owner on completion
          if (input.status === "completed") {
            await notifyOwner({
              title: "Questionnaire Processing Complete",
              content: `Questionnaire #${input.questionnaireId} has been successfully processed and is ready for download.`,
            });
          }
          
          // Send notification on failure
          if (input.status === "failed") {
            await notifyOwner({
              title: "Questionnaire Processing Failed",
              content: `Questionnaire #${input.questionnaireId} failed to process.\n\nError: ${input.errorMessage || "Unknown error"}`,
            });
          }
          
          return { success: true };
        } catch (error: any) {
          console.error("[Webhook] Error processing status update:", error);
          throw new Error(error.message || "Failed to process webhook");
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
