import { Client, Account, Databases, Storage, Teams } from "appwrite";
import { APPWRITE_CONFIG } from "./config";

// Browser-side Appwrite client (singleton)
let client: Client | null = null;

export function getClient(): Client {
  if (client) return client;
  client = new Client()
    .setEndpoint(APPWRITE_CONFIG.endpoint)
    .setProject(APPWRITE_CONFIG.projectId);
  return client;
}

export function getAccount(): Account {
  return new Account(getClient());
}

export function getDatabases(): Databases {
  return new Databases(getClient());
}

export function getStorage(): Storage {
  return new Storage(getClient());
}

export function getTeams(): Teams {
  return new Teams(getClient());
}

// Check if Appwrite is configured
export function isAppwriteConfigured(): boolean {
  return Boolean(APPWRITE_CONFIG.projectId);
}
