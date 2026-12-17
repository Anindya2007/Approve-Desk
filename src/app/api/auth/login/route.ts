import { NextResponse, type NextRequest } from "next/server";
import { loginSchema } from "@/lib/validations/auth";
import { loginUser } from "@/services/auth.service";
import { parseRequestBody } from "@/utils/parse-request";

export async function POST(request: NextRequest) {
  const parsed = await parseRequestBody(request, loginSchema);
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  const result = await loginUser(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ user: result.data.user }, { status: 200 });
}
