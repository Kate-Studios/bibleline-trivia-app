// Utility functions that can be shared across services
import { APIError } from "encore.dev/api";

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validateUsername(username: string): boolean {
  // Username should be 3-20 characters, alphanumeric, underscores, and spaces allowed
  const usernameRegex = /^[a-zA-Z0-9_\s]{3,20}$/;
  return usernameRegex.test(username);
}

export function validatePassword(password: string): boolean {
  // Password should be at least 8 characters
  return password.length >= 8;
}

export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function createValidationError(message: string): APIError {
  return APIError.invalidArgument(message);
}

export function createNotFoundError(resource: string): APIError {
  return APIError.notFound(`${resource} not found`);
}

export function createPermissionError(action: string): APIError {
  return APIError.permissionDenied(`Permission denied: ${action}`);
}
