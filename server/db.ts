import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// TODO: add feature queries here as your schema grows.

import { and } from "drizzle-orm";
import { questionnaires, files, processingJobs, Questionnaire, File, ProcessingJob } from "../drizzle/schema";

// Questionnaire queries
export async function createQuestionnaire(userId: number, title: string, description?: string): Promise<Questionnaire> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(questionnaires).values({
    userId,
    title,
    description,
    status: "draft",
  });
  
  const created = await getUserQuestionnaires(userId);
  return created[created.length - 1]!;
}

export async function getUserQuestionnaires(userId: number): Promise<Questionnaire[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(questionnaires).where(eq(questionnaires.userId, userId));
}

export async function getQuestionnaireById(id: number, userId: number): Promise<Questionnaire | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(questionnaires).where(and(eq(questionnaires.id, id), eq(questionnaires.userId, userId))).limit(1);
  return result[0];
}

export async function updateQuestionnaireStatus(id: number, status: string, progress: number = 0): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  await db.update(questionnaires).set({ status: status as any, progress }).where(eq(questionnaires.id, id));
}

// File queries
export async function createFile(questionnaireId: number, fileType: string, fileName: string, fileKey: string, fileUrl: string, mimeType?: string, size?: number): Promise<File> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(files).values({
    questionnaireId,
    fileType: fileType as any,
    fileName,
    fileKey,
    fileUrl,
    mimeType,
    size,
  });
  
  const created = await getQuestionnaireFiles(questionnaireId);
  return created[created.length - 1]!;
}

export async function getQuestionnaireFiles(questionnaireId: number): Promise<File[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(files).where(eq(files.questionnaireId, questionnaireId));
}

// Processing job queries
export async function createProcessingJob(questionnaireId: number): Promise<ProcessingJob> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(processingJobs).values({
    questionnaireId,
    status: "pending",
  });
  
  const created = await getProcessingJob(questionnaireId);
  return created!;
}

export async function getProcessingJob(questionnaireId: number): Promise<ProcessingJob | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(processingJobs).where(eq(processingJobs.questionnaireId, questionnaireId)).limit(1);
  return result[0];
}

export async function updateProcessingJob(id: number, status: string, progress: number = 0, errorMessage?: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  
  const updates: any = { status, progress };
  if (errorMessage) updates.errorMessage = errorMessage;
  if (status === "completed") updates.completedAt = new Date();
  if (status === "processing") updates.startedAt = new Date();
  
  await db.update(processingJobs).set(updates).where(eq(processingJobs.id, id));
}
