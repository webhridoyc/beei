import { getStorage } from "./client";
import { BUCKETS } from "./config";
import { ID } from "appwrite";

export async function uploadAttachment(file: File): Promise<{ id: string; url: string }> {
  const storage = getStorage();
  const result = await storage.createFile(BUCKETS.ATTACHMENTS, ID.unique(), file);
  const url = storage.getFileView(BUCKETS.ATTACHMENTS, result.$id).toString();
  return { id: result.$id, url };
}

export async function deleteAttachment(fileId: string): Promise<void> {
  const storage = getStorage();
  await storage.deleteFile(BUCKETS.ATTACHMENTS, fileId);
}

export function getAttachmentUrl(fileId: string): string {
  const storage = getStorage();
  return storage.getFileView(BUCKETS.ATTACHMENTS, fileId).toString();
}

export function getAttachmentPreview(fileId: string, width = 200, height = 200): string {
  const storage = getStorage();
  return storage.getFilePreview(BUCKETS.ATTACHMENTS, fileId, width, height).toString();
}

export async function uploadAvatar(file: File): Promise<{ id: string; url: string }> {
  const storage = getStorage();
  const result = await storage.createFile(BUCKETS.AVATARS, ID.unique(), file);
  const url = storage.getFileView(BUCKETS.AVATARS, result.$id).toString();
  return { id: result.$id, url };
}

export function getAvatarUrl(fileId: string): string {
  const storage = getStorage();
  return storage.getFileView(BUCKETS.AVATARS, fileId).toString();
}
