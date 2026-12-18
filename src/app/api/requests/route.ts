import { NextResponse, type NextRequest } from "next/server";
import { createRequestSchema } from "@/lib/validations/request";
import { getCurrentUser } from "@/services/auth.service";
import { createRequest, listRequests } from "@/services/request.service";
import { parseRequestBody } from "@/utils/parse-request";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await listRequests(user);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ requests: result.data }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const parsed = await parseRequestBody(request, createRequestSchema);
  if ("errorResponse" in parsed) {
    return parsed.errorResponse;
  }

  const result = await createRequest(user, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ request: result.data }, { status: 201 });
}
