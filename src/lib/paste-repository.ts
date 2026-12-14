import { getPrismaClient } from "@/lib/prisma";
import type { PasteRecord, PasteRepository } from "@/lib/pastes";

export const pasteRepository: PasteRepository = {
  async create(input) {
    return getPrismaClient().paste.create({ data: input });
  },

  async incrementIfAvailable(id, now) {
    const updated = await getPrismaClient().$queryRaw<PasteRecord[]>`
      UPDATE "Paste"
      SET "viewCount" = "viewCount" + 1
      WHERE "id" = ${id}
        AND ("expiresAt" IS NULL OR "expiresAt" > ${now})
        AND ("maxViews" IS NULL OR "viewCount" < "maxViews")
      RETURNING "id", "content", "createdAt", "expiresAt", "maxViews", "viewCount"
    `;

    return updated[0] ?? null;
  },
};
