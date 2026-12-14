import { describe, expect, it } from "vitest";
import {
  createPaste,
  getAvailablePaste,
  PasteInputError,
  type PasteRecord,
  type PasteRepository,
} from "./pastes";

class MemoryPasteRepository implements PasteRepository {
  readonly pastes = new Map<string, PasteRecord>();
  incrementAttempts = 0;

  async create(input: {
    id: string;
    content: string;
    expiresAt: Date | null;
    maxViews: number | null;
  }) {
    const paste: PasteRecord = {
      ...input,
      createdAt: new Date(),
      viewCount: 0,
    };
    this.pastes.set(paste.id, paste);
    return paste;
  }

  async incrementIfAvailable(id: string, now: Date) {
    this.incrementAttempts += 1;
    const paste = this.pastes.get(id);
    if (
      !paste ||
      (paste.expiresAt !== null && paste.expiresAt <= now) ||
      (paste.maxViews !== null && paste.viewCount >= paste.maxViews)
    ) {
      return null;
    }

    paste.viewCount += 1;
    return { ...paste };
  }
}

const now = new Date("2026-12-14T06:00:00.000Z");
const validInput = { content: "A useful snippet" };

describe("paste operations", () => {
  it("creates and stores a paste", async () => {
    const repository = new MemoryPasteRepository();
    const paste = await createPaste(validInput, repository, now);

    expect(paste.content).toBe(validInput.content);
    expect(paste.viewCount).toBe(0);
    expect(paste.expiresAt).toBeNull();
    expect(paste.maxViews).toBeNull();
    expect(repository.pastes.has(paste.id)).toBe(true);
  });

  it("rejects empty or whitespace-only content", async () => {
    await expect(createPaste({ content: " \n " }, new MemoryPasteRepository(), now))
      .rejects.toBeInstanceOf(PasteInputError);
  });

  it("generates unique unguessable IDs for different pastes", async () => {
    const repository = new MemoryPasteRepository();
    const first = await createPaste(validInput, repository, now);
    const second = await createPaste(validInput, repository, now);

    expect(first.id).not.toBe(second.id);
    expect(first.id).toMatch(/^[A-Za-z0-9_-]{24}$/);
  });

  it("retrieves a paste and increments its successful view count", async () => {
    const repository = new MemoryPasteRepository();
    const created = await createPaste(validInput, repository, now);

    const retrieved = await getAvailablePaste(created.id, repository, now);

    expect(retrieved?.content).toBe(validInput.content);
    expect(retrieved?.viewCount).toBe(1);
  });

  it("makes a time-expired paste unavailable", async () => {
    const repository = new MemoryPasteRepository();
    const created = await createPaste({
      content: "temporary",
      expiresAt: new Date(now.getTime() + 1_000).toISOString(),
    }, repository, now);

    expect(await getAvailablePaste(created.id, repository, new Date(now.getTime() + 1_000)))
      .toBeNull();
  });

  it("allows retrievals only up to the configured view limit", async () => {
    const repository = new MemoryPasteRepository();
    const created = await createPaste({ content: "limited", maxViews: 2 }, repository, now);

    expect(await getAvailablePaste(created.id, repository, now)).not.toBeNull();
    expect(await getAvailablePaste(created.id, repository, now)).not.toBeNull();
    expect(await getAvailablePaste(created.id, repository, now)).toBeNull();
    expect(repository.pastes.get(created.id)?.viewCount).toBe(2);
  });

  it("allows unlimited views when no maximum is set", async () => {
    const repository = new MemoryPasteRepository();
    const created = await createPaste(validInput, repository, now);

    for (let view = 1; view <= 12; view += 1) {
      expect(await getAvailablePaste(created.id, repository, now)).not.toBeNull();
    }
    expect(repository.pastes.get(created.id)?.viewCount).toBe(12);
  });

  it("returns unavailable for malformed or unknown IDs", async () => {
    const repository = new MemoryPasteRepository();

    expect(await getAvailablePaste("not a paste id", repository, now)).toBeNull();
    expect(repository.incrementAttempts).toBe(0);
  });

  it("does not increment views for an expired paste", async () => {
    const repository = new MemoryPasteRepository();
    const created = await createPaste({
      content: "expired",
      expiresAt: new Date(now.getTime() + 1_000).toISOString(),
    }, repository, now);

    expect(await getAvailablePaste(created.id, repository, new Date(now.getTime() + 1_000)))
      .toBeNull();
    expect(repository.pastes.get(created.id)?.viewCount).toBe(0);
  });

  it("does not increment views for an exhausted paste", async () => {
    const repository = new MemoryPasteRepository();
    const created = await createPaste({ content: "one view", maxViews: 1 }, repository, now);

    await getAvailablePaste(created.id, repository, now);
    expect(await getAvailablePaste(created.id, repository, now)).toBeNull();
    expect(repository.pastes.get(created.id)?.viewCount).toBe(1);
  });

  it("keeps concurrent retrievals within the maximum view count", async () => {
    const repository = new MemoryPasteRepository();
    const maxViews = 5;
    const created = await createPaste({ content: "race", maxViews }, repository, now);

    const results = await Promise.all(
      Array.from({ length: 30 }, () => getAvailablePaste(created.id, repository, now)),
    );

    expect(results.filter(Boolean)).toHaveLength(maxViews);
    expect(repository.pastes.get(created.id)?.viewCount).toBe(maxViews);
  });

  it("rejects invalid request shapes, dates, view limits, and oversized content", async () => {
    const invalidInputs: unknown[] = [
      null,
      { content: "ok", expiresAt: "not-a-date" },
      { content: "ok", expiresAt: new Date(now.getTime()).toISOString() },
      { content: "ok", maxViews: 0 },
      { content: "ok", maxViews: 1.5 },
      { content: "ok", maxViews: -1 },
      { content: "x".repeat(1_000_001) },
    ];

    for (const input of invalidInputs) {
      await expect(createPaste(input, new MemoryPasteRepository(), now))
        .rejects.toBeInstanceOf(PasteInputError);
    }
  });
});
