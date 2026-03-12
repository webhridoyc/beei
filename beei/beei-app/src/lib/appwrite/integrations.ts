import { getDatabases } from "./client";
import { APPWRITE_CONFIG, COLLECTIONS } from "./config";
import { ID, Query } from "appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INTEGRATIONS;

export interface IntegrationDoc {
  $id: string;
  $createdAt: string;
  userId: string;
  name: string;
  provider: string;
  status: "connected" | "disconnected" | "error";
  category: "analytics" | "social" | "commerce" | "productivity" | "ads";
  config: string; // JSON
}

export async function listIntegrations(userId: string): Promise<IntegrationDoc[]> {
  const db = getDatabases();
  const res = await db.listDocuments(DB, COL, [
    Query.equal("userId", userId),
    Query.orderAsc("name"),
    Query.limit(50),
  ]);
  return res.documents as unknown as IntegrationDoc[];
}

export async function createIntegration(
  userId: string,
  data: { name: string; provider: string; category: IntegrationDoc["category"]; config?: Record<string, unknown> }
): Promise<IntegrationDoc> {
  const db = getDatabases();
  return db.createDocument(DB, COL, ID.unique(), {
    userId,
    name: data.name,
    provider: data.provider,
    status: "disconnected",
    category: data.category,
    config: JSON.stringify(data.config || {}),
  }) as unknown as Promise<IntegrationDoc>;
}

export async function updateIntegration(
  integrationId: string,
  data: Partial<{ status: IntegrationDoc["status"]; config: Record<string, unknown> }>
): Promise<IntegrationDoc> {
  const db = getDatabases();
  const payload: Record<string, unknown> = {};
  if (data.status !== undefined) payload.status = data.status;
  if (data.config !== undefined) payload.config = JSON.stringify(data.config);
  return db.updateDocument(DB, COL, integrationId, payload) as unknown as Promise<IntegrationDoc>;
}

export async function deleteIntegration(integrationId: string): Promise<void> {
  const db = getDatabases();
  await db.deleteDocument(DB, COL, integrationId);
}

export async function toggleIntegration(integrationId: string, currentStatus: IntegrationDoc["status"]): Promise<IntegrationDoc> {
  const newStatus = currentStatus === "connected" ? "disconnected" : "connected";
  return updateIntegration(integrationId, { status: newStatus });
}
