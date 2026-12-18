import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { uuidSchema } from "@/lib/validations/request";
import { getCurrentUser, type SafeUserProfile } from "@/services/auth.service";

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

export async function requireAuthAndId(context: {
  params: Promise<{ id: string }>;
}): Promise<
  { user: SafeUserProfile; id: string } | { errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 },
      ),
    };
  }

  const { id } = await context.params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return {
      errorResponse: NextResponse.json(
        { error: parsedId.error.issues[0]?.message ?? "Invalid ID." },
        { status: 400 },
      ),
    };
  }

  return { user, id: parsedId.data };
}
