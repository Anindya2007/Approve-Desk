import { NextResponse, type NextRequest } from "next/server";
import { updateUserRoleSchema } from "@/lib/validations/admin";
import { updateUserRole } from "@/services/admin.service";
import { parseRequestBody, requireAuthAndId } from "@/utils/parse-request";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuthAndId(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const parsedBody = await parseRequestBody(request, updateUserRoleSchema);
  if ("errorResponse" in parsedBody) {
    return parsedBody.errorResponse;
  }

  const result = await updateUserRole(
    auth.user,
    auth.id,
    parsedBody.data.role,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ user: result.data }, { status: 200 });
}
