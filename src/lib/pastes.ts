import { randomBytes } from "node:crypto";

export interface PasteRecord {
  id: string;
  content: string;
  createdAt: Date;
  expiresAt: Date | null;
  maxViews: number | null;
  viewCount: number;
}

export interface PasteRepository {
  create(input: {
    id: string;
    content: string;
    expiresAt: Date | null;
    maxViews: number | null;
  }): Promise<PasteRecord>;
  incrementIfAvailable(id: string, now: Date): Promise<PasteRecord | null>;
}

export class PasteInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PasteInputError";
  }
}

interface ParsedPasteInput {
  content: string;
  expiresAt: Date | null;
  maxViews: number | null;
}

export function parsePasteInput(input: unknown, now = new Date()): ParsedPasteInput {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new PasteInputError("Request body must be a JSON object.");
  }

  const body = input as Record<string, unknown>;
  if (typeof body.content !== "string" || body.content.trim().length === 0) {
    throw new PasteInputError("Content must be a non-empty string.");
  }
  if (body.content.length > 1_000_000) {
    throw new PasteInputError("Content must be 1,000,000 characters or fewer.");
  }

  let expiresAt: Date | null = null;
  if (body.expiresAt !== undefined && body.expiresAt !== null) {
    if (typeof body.expiresAt !== "string") {
      throw new PasteInputError("Expiration must be a valid ISO 8601 date.");
    }
    const isoDate = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d)(?:\.\d{1,9})?)?(Z|[+-]\d\d:\d\d)$/.exec(body.expiresAt);
    if (!isoDate) {
      throw new PasteInputError("Expiration must be a valid ISO 8601 date.");
    }
    expiresAt = new Date(body.expiresAt);
    const calendarDate = new Date(`${isoDate[1]}-${isoDate[2]}-${isoDate[3]}T00:00:00.000Z`);
    if (
      !Number.isFinite(expiresAt.getTime()) ||
      !Number.isFinite(calendarDate.getTime()) ||
      calendarDate.toISOString().slice(0, 10) !== `${isoDate[1]}-${isoDate[2]}-${isoDate[3]}`
    ) {
      throw new PasteInputError("Expiration must be a valid ISO 8601 date.");
    }
    if (expiresAt <= now) {
      throw new PasteInputError("Expiration must be in the future.");
    }
  }

  let maxViews: number | null = null;
  if (body.maxViews !== undefined && body.maxViews !== null && body.maxViews !== "") {
    if (
      typeof body.maxViews !== "number" ||
      !Number.isSafeInteger(body.maxViews) ||
      body.maxViews < 1 ||
      body.maxViews > 2_147_483_647
    ) {
      throw new PasteInputError("Maximum views must be a positive whole number.");
    }
    maxViews = body.maxViews;
  }

  return { content: body.content, expiresAt, maxViews };
}

export async function createPaste(
  input: unknown,
  repository: PasteRepository,
  now = new Date(),
): Promise<PasteRecord> {
  const parsed = parsePasteInput(input, now);
  return repository.create({
    id: randomBytes(18).toString("base64url"),
    ...parsed,
  });
}

export async function getAvailablePaste(
  id: string,
  repository: PasteRepository,
  now = new Date(),
): Promise<PasteRecord | null> {
  if (!/^[A-Za-z0-9_-]{24}$/.test(id)) {
    return null;
  }
  return repository.incrementIfAvailable(id, now);
}
