import { NextResponse, type NextRequest } from "next/server";
import { markNotificationAsRead } from "@/services/notification.service";
import { requireAuthAndId } from "@/utils/parse-request";

export async function PATCH(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAuthAndId(context);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  const updated = await markNotificationAsRead(auth.user.id, auth.id);
  if (!updated) {
    return NextResponse.json(
      { error: "Notification not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({ notification: updated }, { status: 200 });
}
