import { NextResponse, type NextRequest } from "next/server";
import { signupSchema } from "@/lib/validations/auth";
import { signupUser } from "@/services/auth.service";
import { parseRequestBody } from "@/utils/parse-request";

export async function POST(request: NextRequest) {
  const parsed = await parseRequestBody(request, signupSchema);
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  const callbackUrl = `${request.nextUrl.origin}/auth/callback`;
  const result = await signupUser(parsed.data, callbackUrl);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: 201 });
}
