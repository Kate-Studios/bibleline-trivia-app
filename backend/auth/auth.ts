import { api, APIError, Header } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { hashPassword, verifyPassword } from "./password.js";
import { authHandler, AuthData as EncoreAuthData } from "encore.dev/auth";
import { validateEmail, validateUsername, validatePassword, generateId, createValidationError, createNotFoundError } from "../shared/utils.js";

const db = new SQLDatabase("auth", {
  migrations: "./migrations",
});

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  xp: number;
  streak: number;
  isPremium: boolean;
  createdAt: Date;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface AuthData extends EncoreAuthData {
  userID: string;
  username: string;
  isPremium: boolean;
}

// Auth handler validates the Authorization header.
export const handler = authHandler<{ authorization: Header<"Authorization"> }, AuthData>(async ({ authorization }) => {
  const token = authorization?.replace("Bearer ", "");
  if (!token) {
    throw APIError.unauthenticated("missing token");
  }

  const result = await db.queryRow`
    SELECT u.id, u.username, u.is_premium
    FROM users u
    JOIN user_tokens t ON u.id = t.user_id
    WHERE t.token = ${token} AND t.expires_at > NOW()
  `;

  if (!result) {
    throw APIError.unauthenticated("invalid or expired token");
  }

  return {
    userID: result.id,
    username: result.username,
    isPremium: result.is_premium,
  };
});

// Creates a new user account.
export const signup = api<SignupRequest, AuthResponse>(
  { expose: true, method: "POST", path: "/auth/signup" },
  async (req) => {
    // Validate input
    if (!validateEmail(req.email)) {
      throw createValidationError("Invalid email format");
    }
    if (!validateUsername(req.username)) {
      throw createValidationError("Username must be 3-20 characters, alphanumeric and underscores only");
    }
    if (!validatePassword(req.password)) {
      throw createValidationError("Password must be at least 8 characters");
    }

    // Check if user already exists
    const existingUser = await db.queryRow`
      SELECT id FROM users WHERE email = ${req.email} OR username = ${req.username}
    `;
    
    if (existingUser) {
      throw APIError.alreadyExists("User with this email or username already exists");
    }

    const hashedPassword = await hashPassword(req.password);
    const userId = generateId();
    const token = generateId();

    await db.exec`
      INSERT INTO users (id, username, email, password_hash, xp, streak, is_premium, created_at)
      VALUES (${userId}, ${req.username}, ${req.email}, ${hashedPassword}, 0, 0, false, NOW())
    `;

    await db.exec`
      INSERT INTO user_tokens (user_id, token, expires_at)
      VALUES (${userId}, ${token}, NOW() + INTERVAL '30 days')
    `;

    const user = await db.queryRow<User>`
      SELECT id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt"
      FROM users WHERE id = ${userId}
    `;

    return { user: user!, token };
  }
);

// Logs in an existing user.
export const login = api<LoginRequest, AuthResponse>(
  { expose: true, method: "POST", path: "/auth/login" },
  async (req) => {
    if (!validateEmail(req.email)) {
      throw createValidationError("Invalid email format");
    }

    const userRow = await db.queryRow`
      SELECT id, username, email, password_hash, xp, streak, is_premium, created_at
      FROM users WHERE email = ${req.email}
    `;

    if (!userRow || !(await verifyPassword(req.password, userRow.password_hash))) {
      throw APIError.unauthenticated("Invalid email or password");
    }

    const token = generateId();
    await db.exec`
      INSERT INTO user_tokens (user_id, token, expires_at)
      VALUES (${userRow.id}, ${token}, NOW() + INTERVAL '30 days')
    `;

    const user: User = {
        id: userRow.id,
        username: userRow.username,
        email: userRow.email,
        xp: userRow.xp,
        streak: userRow.streak,
        isPremium: userRow.is_premium,
        createdAt: userRow.created_at
    }

    return { user, token };
  }
);
