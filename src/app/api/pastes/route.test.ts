import { describe, expect, it } from "vitest";
import { GET as getPaste } from "./[id]/route";
import { POST as createPaste } from "./route";

describe("paste API request handling", () => {
  it("returns 400 for malformed JSON", async () => {
    const response = await createPaste(new Request("http://localhost/api/pastes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "INVALID_JSON", message: "Request body must be valid JSON." },
    });
  });

  it("returns a consistent 400 for invalid create input", async () => {
    const response = await createPaste(new Request("http://localhost/api/pastes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: "  " }),
    }));

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("INVALID_INPUT");
  });

  it("returns 404 for an invalid paste ID", async () => {
    const response = await getPaste(new Request("http://localhost/api/pastes/nope"), {
      params: Promise.resolve({ id: "nope" }),
    });

    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("NOT_FOUND");
  });
});
