import { getDatabases } from "./client";
import { APPWRITE_CONFIG, COLLECTIONS } from "./config";
import { ID, Query } from "appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.TEAM_MEMBERS;

export interface TeamMemberDoc {
  $id: string;
  $createdAt: string;
  ownerId: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "editor" | "viewer";
  avatar: string;
  status: "online" | "offline" | "invited";
  lastActive?: string;
}

export async function listTeamMembers(ownerId: string): Promise<TeamMemberDoc[]> {
  const db = getDatabases();
  const res = await db.listDocuments(DB, COL, [
    Query.equal("ownerId", ownerId),
    Query.orderDesc("$createdAt"),
    Query.limit(50),
  ]);
  return res.documents as unknown as TeamMemberDoc[];
}

export async function createTeamMember(
  ownerId: string,
  data: { name: string; email: string; role: TeamMemberDoc["role"]; avatar?: string }
): Promise<TeamMemberDoc> {
  const db = getDatabases();
  return db.createDocument(DB, COL, ID.unique(), {
    ownerId,
    name: data.name,
    email: data.email,
    role: data.role,
    avatar: data.avatar || data.name[0]?.toUpperCase() || "?",
    status: "invited",
    lastActive: null,
  }) as unknown as Promise<TeamMemberDoc>;
}

export async function updateTeamMember(
  memberId: string,
  data: Partial<{ name: string; email: string; role: TeamMemberDoc["role"]; status: TeamMemberDoc["status"] }>
): Promise<TeamMemberDoc> {
  const db = getDatabases();
  return db.updateDocument(DB, COL, memberId, data) as unknown as Promise<TeamMemberDoc>;
}

export async function deleteTeamMember(memberId: string): Promise<void> {
  const db = getDatabases();
  await db.deleteDocument(DB, COL, memberId);
}
