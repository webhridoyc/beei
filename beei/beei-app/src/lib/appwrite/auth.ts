import { getAccount } from "./client";
import { ID, OAuthProvider, type Models } from "appwrite";

export type AppwriteUser = Models.User<Models.Preferences>;

// ── Auth Service (browser-side) ──

export async function signUp(email: string, password: string, name: string): Promise<AppwriteUser> {
  const account = getAccount();
  const user = await account.create(ID.unique(), email, password, name);
  // Create session so we can send verification email
  await account.createEmailPasswordSession(email, password);
  // Send email verification link
  await account.createVerification(`${window.location.origin}/verify-email`);
  return user;
}

export async function signIn(email: string, password: string): Promise<Models.Session> {
  const account = getAccount();
  // Clear any existing session first to avoid "session already active" error
  try {
    await account.deleteSession("current");
  } catch {
    // No active session — that's fine
  }
  return account.createEmailPasswordSession(email, password);
}

export async function signOut(): Promise<void> {
  const account = getAccount();
  await account.deleteSession("current");
}

export async function getCurrentUser(): Promise<AppwriteUser | null> {
  try {
    const account = getAccount();
    return await account.get();
  } catch {
    return null;
  }
}

// ── Email Verification ──

export async function sendVerificationEmail(): Promise<void> {
  const account = getAccount();
  await account.createVerification(`${window.location.origin}/verify-email`);
}

export async function confirmEmailVerification(userId: string, secret: string): Promise<void> {
  const account = getAccount();
  await account.updateVerification(userId, secret);
}

// ── Profile Updates ──

export async function updateName(name: string): Promise<AppwriteUser> {
  const account = getAccount();
  return account.updateName(name);
}

export async function updateEmail(email: string, password: string): Promise<AppwriteUser> {
  const account = getAccount();
  return account.updateEmail(email, password);
}

export async function updatePassword(newPassword: string, oldPassword: string): Promise<AppwriteUser> {
  const account = getAccount();
  return account.updatePassword(newPassword, oldPassword);
}

// ── Password Reset ──

export async function requestPasswordReset(email: string): Promise<void> {
  const account = getAccount();
  await account.createRecovery(email, `${window.location.origin}/reset-password`);
}

export async function confirmPasswordReset(
  userId: string,
  secret: string,
  newPassword: string
): Promise<void> {
  const account = getAccount();
  await account.updateRecovery(userId, secret, newPassword);
}

// ── OAuth providers ──

export async function signInWithGoogle(): Promise<void> {
  const account = getAccount();
  account.createOAuth2Session(
    OAuthProvider.Google,
    `${window.location.origin}/dashboard`,
    `${window.location.origin}/login`
  );
}

export async function signInWithGithub(): Promise<void> {
  const account = getAccount();
  account.createOAuth2Session(
    OAuthProvider.Github,
    `${window.location.origin}/dashboard`,
    `${window.location.origin}/login`
  );
}
