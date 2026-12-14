import { getAvailablePaste } from "@/lib/pastes";
import { pasteRepository } from "@/lib/paste-repository";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/pastes/[id]">,
) {
  const { id } = await context.params;
  try {
    const paste = await getAvailablePaste(id, pasteRepository);
    if (!paste) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Paste not found or no longer available." } },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(
      {
        data: {
          id: paste.id,
          content: paste.content,
          createdAt: paste.createdAt,
          expiresAt: paste.expiresAt,
          maxViews: paste.maxViews,
          viewCount: paste.viewCount,
          remainingViews: paste.maxViews === null ? null : paste.maxViews - paste.viewCount,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Paste retrieval failed.", error);
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not retrieve the paste." } },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
