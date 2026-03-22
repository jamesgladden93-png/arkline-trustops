import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { notifyOwner } from "./_core/notification";
import { createQuestionnaire, getUserQuestionnaires, getQuestionnaireById, updateQuestionnaireStatus, createFile, getQuestionnaireFiles, createProcessingJob, getProcessingJob, updateProcessingJob } from "./db";
import { storagePut, storageGet } from "./storage";
import { registerUser, authenticateUser, createSessionToken, registerOrAuthenticateGoogle, registerOrAuthenticateMicrosoft } from "./auth";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    
    signup: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string().min(8),
        name: z.string().min(1),
        companyName: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await registerUser(input.email, input.password, input.name, input.companyName);
          
          // Create session token
          const token = await createSessionToken(user.id);
          const cookieOptions = getSessionCookieOptions(ctx.req);
          const cookieString = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000`;
          ctx.res.setHeader("Set-Cookie", cookieString);
          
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
          const user = await authenticateUser(input.email, input.password);
          
          // Create session token
          const token = await createSessionToken(user.id);
          const cookieOptions = getSessionCookieOptions(ctx.req);
          const cookieString = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000`;
          ctx.res.setHeader("Set-Cookie", cookieString);
          
          return { success: true, user };
        } catch (error: any) {
          throw new Error(error.message || "Failed to login");
        }
      }),
    
    googleAuth: publicProcedure
      .input(z.object({
        googleId: z.string(),
        email: z.string().email(),
        name: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await registerOrAuthenticateGoogle(input.googleId, input.email, input.name);
          
          // Create session token
          const token = await createSessionToken(user.id);
          const cookieString = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000`;
          ctx.res.setHeader("Set-Cookie", cookieString);
          
          return { success: true, user };
        } catch (error: any) {
          throw new Error(error.message || "Failed to authenticate with Google");
        }
      }),
    
    microsoftAuth: publicProcedure
      .input(z.object({
        microsoftId: z.string(),
        email: z.string().email(),
        name: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await registerOrAuthenticateMicrosoft(input.microsoftId, input.email, input.name);
          
          // Create session token
          const token = await createSessionToken(user.id);
          const cookieString = `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000`;
          ctx.res.setHeader("Set-Cookie", cookieString);
          
          return { success: true, user };
        } catch (error: any) {
          throw new Error(error.message || "Failed to authenticate with Microsoft");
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
        
        // Update questionnaire status to processing
        await updateQuestionnaireStatus(input.questionnaireId, "processing");
        
        return job;
      }),
    
    getStatus: protectedProcedure
      .input(z.object({ questionnaireId: z.number() }))
      .query(async ({ ctx, input }) => {
        // Verify questionnaire belongs to user
        const questionnaire = await getQuestionnaireById(input.questionnaireId, ctx.user!.id);
        if (!questionnaire) throw new Error("Questionnaire not found");
        
        // Get processing job
        const job = await getProcessingJob(input.questionnaireId);
        
        return {
          questionnaire,
          job,
        };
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
        
        // Get presigned URL
        const { url } = await storageGet(completedFile.fileKey);
        
        return { url, fileName: completedFile.fileName };
      }),
  }),
});

export type AppRouter = typeof appRouter;
