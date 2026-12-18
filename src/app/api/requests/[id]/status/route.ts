import { NextResponse, type NextRequest } from "next/server";
import { transitionRequestSchema } from "@/lib/validations/request";
import { transitionRequestStatus } from "@/services/request.service";
import { parseRequestBody, requireAuthAndId } from "@/utils/parse-request";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuthAndId(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const parsedBody = await parseRequestBody(request, transitionRequestSchema);
  if ("errorResponse" in parsedBody) {
    return parsedBody.errorResponse;
  }

  const result = await transitionRequestStatus(
    auth.user,
    auth.id,
    parsedBody.data.status,
    parsedBody.data.reviewDescription,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ request: result.data }, { status: 200 });
}
