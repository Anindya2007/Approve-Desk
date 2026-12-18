import { NextResponse, type NextRequest } from "next/server";
import { createRequestSchema } from "@/lib/validations/request";
import { reviseRejectedRequest } from "@/services/request.service";
import { parseRequestBody, requireAuthAndId } from "@/utils/parse-request";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuthAndId(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const parsedBody = await parseRequestBody(request, createRequestSchema);
  if ("errorResponse" in parsedBody) {
    return parsedBody.errorResponse;
  }

  const result = await reviseRejectedRequest(
    auth.user,
    auth.id,
    parsedBody.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ request: result.data }, { status: 200 });
}
