import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";

export async function parseRequestBody<T>(
  request: NextRequest,
  schema: z.ZodType<T>,
): Promise<{ data: T } | { errorResponse: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      ),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      errorResponse: NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid request input.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      ),
    };
  }

  return { data: parsed.data };
}
