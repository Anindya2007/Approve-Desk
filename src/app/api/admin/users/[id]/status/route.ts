import { NextResponse, type NextRequest } from "next/server";
import { updateUserStatusSchema } from "@/lib/validations/admin";
import { updateUserAccountStatus } from "@/services/admin.service";
import { parseRequestBody, requireAuthAndId } from "@/utils/parse-request";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuthAndId(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const parsedBody = await parseRequestBody(request, updateUserStatusSchema);
  if ("errorResponse" in parsedBody) {
    return parsedBody.errorResponse;
  }

  const result = await updateUserAccountStatus(
    auth.user,
    auth.id,
    parsedBody.data.accountStatus,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ user: result.data }, { status: 200 });
}
