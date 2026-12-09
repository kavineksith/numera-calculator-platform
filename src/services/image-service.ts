// src/services/image-service.ts
// Server-only service for image upload, transformation, deletion.

import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import {
  createImage,
  getImageById,
  deleteImage,
  listImages,
  getStorageStats,
} from "@/repositories/image-repo";
import { STORAGE_PATHS, ensureStorageDirs, isPathSafe } from "@/lib/storage/paths";
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_DIMENSION,
  detectImageMime,
  sanitizeFilename,
} from "@/lib/validation/image";

export interface UploadResult {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSize: number;
}

// API-17 fix: per-instance storage quota. Without it, an attacker (or a
// careless user) could fill the disk with 5 MB uploads indefinitely.
export const MAX_IMAGE_COUNT = Number(process.env.MAX_IMAGE_COUNT ?? 200);
export const MAX_TOTAL_STORAGE_BYTES = Number(
  process.env.MAX_TOTAL_STORAGE_MB ?? 50,
) * 1024 * 1024;

export async function uploadImage(
  buffer: Buffer,
  originalName: string,
  clientMime: string
): Promise<UploadResult> {
  ensureStorageDirs();

  // 0. Quota check (API-17): count + total stored bytes.
  const stats = await getStorageStats();
  if (stats.count >= MAX_IMAGE_COUNT) {
    throw new Error(
      `Upload quota reached (${stats.count}/${MAX_IMAGE_COUNT} images). Delete some images first.`
    );
  }
  if (stats.totalBytes + buffer.byteLength > MAX_TOTAL_STORAGE_BYTES) {
    throw new Error(
      `Storage quota reached (${(stats.totalBytes / 1024 / 1024).toFixed(1)} MB used). Delete some images first.`
    );
  }

  // 1. File-size check
  if (buffer.byteLength > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(
      `File exceeds maximum allowed size (${MAX_IMAGE_SIZE_BYTES} bytes)`
    );
  }

  // 2. Magic-byte validation (NEVER trust client MIME type)
  const detectedMime = detectImageMime(new Uint8Array(buffer.slice(0, 32)));
  if (!detectedMime) {
    throw new Error("File is not a valid image (magic byte check failed)");
  }
  if (clientMime && clientMime !== detectedMime) {
    // Accept the detected one but warn — we never trust the client value.
  }

  // 3. Decode with sharp (catches truncated/malformed files)
  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch (e) {
    throw new Error(`Failed to decode image: ${e instanceof Error ? e.message : "unknown error"}`);
  }
  if (metadata.width && metadata.height) {
    if (metadata.width > MAX_IMAGE_DIMENSION || metadata.height > MAX_IMAGE_DIMENSION) {
      throw new Error(`Image dimensions exceed maximum (${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION})`);
    }
    if (metadata.width * metadata.height > 16_000_000) {
      throw new Error("Image has too many pixels");
    }
  }

  // 4. Randomize internal filename (never trust user-supplied name as path)
  const sanitizedOriginal = sanitizeFilename(originalName);
  const ext = path.extname(sanitizedOriginal) || mimeToExtension(detectedMime);
  const randomId = crypto.randomBytes(16).toString("hex");
  const internalFilename = `${randomId}${ext}`;
  const targetPath = path.join(STORAGE_PATHS.uploads, internalFilename);

  // 5. Verify path safety (defense against path traversal)
  if (!isPathSafe(STORAGE_PATHS.uploads, targetPath)) {
    throw new Error("Resolved path is outside the uploads directory");
  }

  // 6. Write to disk
  await fs.writeFile(targetPath, buffer);

  // 7. Persist metadata
  const row = await createImage({
    filename: internalFilename,
    originalName: sanitizedOriginal,
    mimeType: detectedMime,
    fileSize: buffer.byteLength,
    width: metadata.width ?? null,
    height: metadata.height ?? null,
  });

  return {
    id: row.id,
    filename: internalFilename,
    originalName: sanitizedOriginal,
    mimeType: detectedMime,
    width: metadata.width ?? 0,
    height: metadata.height ?? 0,
    fileSize: buffer.byteLength,
  };
}

export async function getImageFile(
  id: string
): Promise<{ buffer: Buffer; mimeType: string; filename: string } | null> {
  const row = await getImageById(id);
  if (!row) return null;
  const filePath = path.join(STORAGE_PATHS.uploads, row.filename);
  if (!isPathSafe(STORAGE_PATHS.uploads, filePath)) return null;
  try {
    const buffer = await fs.readFile(filePath);
    return { buffer, mimeType: row.mimeType, filename: row.filename };
  } catch {
    return null;
  }
}

export async function removeImage(id: string): Promise<boolean> {
  // API-16 fix: unlink the file BEFORE deleting the DB row. The old order
  // (row first, then unlink) orphaned the file forever if unlink failed,
  // with no DB record left to retry from.
  const row = await getImageById(id);
  if (!row) return false;
  const filePath = path.join(STORAGE_PATHS.uploads, row.filename);
  if (!isPathSafe(STORAGE_PATHS.uploads, filePath)) return false;
  try {
    await fs.unlink(filePath);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      // Real failure (permissions etc.) — keep the DB row so the deletion
      // can be retried; never orphan the file.
      console.warn(`[images] Failed to unlink ${row.filename}:`, code);
      return false;
    }
    // file already gone — proceed to remove the row
  }
  await deleteImage(id);
  return true;
}

export async function listAllImages(limit = 50) {
  return listImages(limit);
}

function mimeToExtension(mime: string): string {
  switch (mime) {
    case "image/png":
      return ".png";
    case "image/jpeg":
    case "image/jpg":
      return ".jpg";
    case "image/webp":
      return ".webp";
    case "image/gif":
      return ".gif";
    default:
      return ".bin";
  }
}
