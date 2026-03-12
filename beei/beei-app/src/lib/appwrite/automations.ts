import { getDatabases } from "./client";
import { APPWRITE_CONFIG, COLLECTIONS } from "./config";
import { ID, Query } from "appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.AUTOMATIONS;

export interface AutomationDoc {
  $id: string;
  $createdAt: string;
  userId: string;
  name: string;
  description: string;
  trigger: string;
  action: string;
  agent: string;
  enabled: boolean;
  lastRun?: string;
  runs: number;
}

export async function listAutomations(userId: string): Promise<AutomationDoc[]> {
  const db = getDatabases();
  const res = await db.listDocuments(DB, COL, [
    Query.equal("userId", userId),
    Query.orderDesc("$createdAt"),
    Query.limit(50),
  ]);
  return res.documents as unknown as AutomationDoc[];
}

export async function createAutomation(
  userId: string,
  data: { name: string; description: string; trigger: string; action: string; agent: string }
): Promise<AutomationDoc> {
  const db = getDatabases();
  return db.createDocument(DB, COL, ID.unique(), {
    userId,
    name: data.name,
    description: data.description,
    trigger: data.trigger,
    action: data.action,
    agent: data.agent,
    enabled: true,
    lastRun: null,
    runs: 0,
  }) as unknown as Promise<AutomationDoc>;
}

export async function updateAutomation(
  automationId: string,
  data: Partial<{ name: string; description: string; trigger: string; action: string; agent: string; enabled: boolean; lastRun: string; runs: number }>
): Promise<AutomationDoc> {
  const db = getDatabases();
  return db.updateDocument(DB, COL, automationId, data) as unknown as Promise<AutomationDoc>;
}

export async function deleteAutomation(automationId: string): Promise<void> {
  const db = getDatabases();
  await db.deleteDocument(DB, COL, automationId);
}

export async function incrementAutomationRuns(automationId: string, currentRuns: number): Promise<void> {
  const db = getDatabases();
  await db.updateDocument(DB, COL, automationId, {
    runs: currentRuns + 1,
    lastRun: new Date().toISOString(),
  });
}
