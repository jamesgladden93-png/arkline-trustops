import bcryptjs from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { SignJWT } from "jose";
import { ENV } from "./_core/env";

const SALT_ROUNDS = 10;

/**
 * Hash a password using bcryptjs
 */
export async function hashPassword(password: string): Promise<string> {
  return bcryptjs.hash(password, SALT_ROUNDS);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(password, hash);
}

/**
 * Create a session JWT token
 */
export async function createSessionToken(userId: number): Promise<string> {
  const secret = new TextEncoder().encode(ENV.cookieSecret);
  
  const token = await new SignJWT({
    userId,
    type: "session",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);

  return token;
}

/**
 * Register a new user with email and password
 */
export async function registerUser(
  email: string,
  password: string,
  name: string,
  companyName?: string
): Promise<{ id: number; email: string; name: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if email already exists
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("Email already registered");
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create user
  const result = await db.insert(users).values({
    email,
    passwordHash,
    name,
    companyName,
    loginMethod: "email",
    lastSignedIn: new Date(),
  });

  const userId = (result as any).insertId;

  return {
    id: userId,
    email,
    name,
  };
}

/**
 * Authenticate user with email and password
 */
export async function authenticateUser(
  email: string,
  password: string
): Promise<{ id: number; email: string; name: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Find user by email
  const userList = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (userList.length === 0) {
    throw new Error("Invalid email or password");
  }

  const user = userList[0];

  // Verify password
  if (!user.passwordHash) {
    throw new Error("Invalid email or password");
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    throw new Error("Invalid email or password");
  }

  // Update last signed in
  await db
    .update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, user.id));

  return {
    id: user.id,
    email: user.email!,
    name: user.name || "",
  };
}

/**
 * Register or authenticate user via Google OAuth
 */
export async function registerOrAuthenticateGoogle(
  googleId: string,
  email: string,
  name: string
): Promise<{ id: number; email: string; name: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if user exists by Google ID
  let userList = await db
    .select()
    .from(users)
    .where(eq(users.googleId, googleId))
    .limit(1);

  if (userList.length > 0) {
    const user = userList[0];
    // Update last signed in
    await db
      .update(users)
      .set({ lastSignedIn: new Date() })
      .where(eq(users.id, user.id));

    return {
      id: user.id,
      email: user.email || email,
      name: user.name || name,
    };
  }

  // Check if email exists
  userList = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (userList.length > 0) {
    const user = userList[0];
    // Link Google ID to existing user
    await db
      .update(users)
      .set({
        googleId,
        loginMethod: "google",
        lastSignedIn: new Date(),
      })
      .where(eq(users.id, user.id));

    return {
      id: user.id,
      email: user.email!,
      name: user.name || name,
    };
  }

  // Create new user
  const result = await db.insert(users).values({
    googleId,
    email,
    name,
    loginMethod: "google",
    lastSignedIn: new Date(),
  });

  const userId = (result as any).insertId;

  return {
    id: userId,
    email,
    name,
  };
}

/**
 * Register or authenticate user via Microsoft OAuth
 */
export async function registerOrAuthenticateMicrosoft(
  microsoftId: string,
  email: string,
  name: string
): Promise<{ id: number; email: string; name: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if user exists by Microsoft ID
  let userList = await db
    .select()
    .from(users)
    .where(eq(users.microsoftId, microsoftId))
    .limit(1);

  if (userList.length > 0) {
    const user = userList[0];
    // Update last signed in
    await db
      .update(users)
      .set({ lastSignedIn: new Date() })
      .where(eq(users.id, user.id));

    return {
      id: user.id,
      email: user.email || email,
      name: user.name || name,
    };
  }

  // Check if email exists
  userList = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (userList.length > 0) {
    const user = userList[0];
    // Link Microsoft ID to existing user
    await db
      .update(users)
      .set({
        microsoftId,
        loginMethod: "microsoft",
        lastSignedIn: new Date(),
      })
      .where(eq(users.id, user.id));

    return {
      id: user.id,
      email: user.email!,
      name: user.name || name,
    };
  }

  // Create new user
  const result = await db.insert(users).values({
    microsoftId,
    email,
    name,
    loginMethod: "microsoft",
    lastSignedIn: new Date(),
  });

  const userId = (result as any).insertId;

  return {
    id: userId,
    email,
    name,
  };
}
