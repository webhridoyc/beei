import { Client, Databases, Storage, Users, Account } from "node-appwrite";
import { APPWRITE_CONFIG } from "./config";
import { cookies } from "next/headers";

// Server-side Appwrite client (for API routes & setup scripts)
let serverClient: Client | null = null;

export function getServerClient(): Client {
  if (serverClient) return serverClient;
  serverClient = new Client()
    .setEndpoint(APPWRITE_CONFIG.endpoint)
    .setProject(APPWRITE_CONFIG.projectId)
    .setKey(APPWRITE_CONFIG.apiKey);
  return serverClient;
}

export function getServerDatabases(): Databases {
  return new Databases(getServerClient());
}

export function getServerStorage(): Storage {
  return new Storage(getServerClient());
}

export function getServerUsers(): Users {
  return new Users(getServerClient());
}

/**
 * Create a session-scoped client from the request cookies.
 * Returns the authenticated user if valid, null otherwise.
 */
export async function getAuthenticatedUser(): Promise<{ userId: string; name: string; email: string } | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.getAll().find((c) => c.name.startsWith("a_session_"));

    if (!sessionCookie) return null;

    // Create a session-scoped client (no API key — uses session cookie)
    const sessionClient = new Client()
      .setEndpoint(APPWRITE_CONFIG.endpoint)
      .setProject(APPWRITE_CONFIG.projectId)
      .setSession(sessionCookie.value);

    const account = new Account(sessionClient);
    const user = await account.get();

    return { userId: user.$id, name: user.name, email: user.email };
  } catch {
    return null;
  }
}
