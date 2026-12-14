import { createPaste, PasteInputError } from "@/lib/pastes";
import { pasteRepository } from "@/lib/paste-repository";

function errorResponse(code: string, message: string, status: number) {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_JSON", "Request body must be valid JSON.", 400);
  }

  try {
    const paste = await createPaste(body, pasteRepository);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL
      ? new URL(process.env.NEXT_PUBLIC_BASE_URL).origin
      : new URL(request.url).origin;
    return Response.json(
      { data: { id: paste.id, url: `${baseUrl}/${paste.id}` } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof PasteInputError) {
      return errorResponse("INVALID_INPUT", error.message, 400);
    }
    console.error("Paste creation failed.", error);
    return errorResponse("INTERNAL_ERROR", "Could not create the paste.", 500);
  }
}
