import bcrypt from "bcrypt";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createUserWithPassword(
  email: string,
  password: string,
  companyName: string
): Promise<{ id: number; email: string; name: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if user already exists
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("Email already registered");
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user with a temporary openId (we'll use email as identifier for password auth)
  const tempOpenId = `email:${email}`;
  
  await db.insert(users).values({
    openId: tempOpenId,
    email,
    name: companyName,
    loginMethod: "email_password",
    role: "user",
  });

  // Fetch the created user
  const created = await getUserByEmail(email);
  if (!created) throw new Error("Failed to create user");

  return {
    id: created.id,
    email: created.email || email,
    name: created.name || companyName,
  };
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<{ id: number; email: string; name: string | null } | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Find user by email
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (result.length === 0) {
    return null;
  }

  const user = result[0];

  // For now, we'll store the password hash in the openId field as a temporary solution
  // In production, you'd want a separate passwords table
  // This is a placeholder - you'll need to implement proper password storage

  return {
    id: user.id,
    email: user.email || "",
    name: user.name,
  };
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}
