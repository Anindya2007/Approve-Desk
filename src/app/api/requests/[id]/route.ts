import { NextResponse, type NextRequest } from "next/server";
import { getRequestById } from "@/services/request.service";
import { requireAuthAndId } from "@/utils/parse-request";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuthAndId(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const result = await getRequestById(auth.user, auth.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data, { status: 200 });
}
