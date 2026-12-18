import { NextResponse } from "next/server";
import { getCurrentUser } from "@/services/auth.service";
import { listNotificationsForUser } from "@/services/notification.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const data = await listNotificationsForUser(user.id);
  return NextResponse.json(data, { status: 200 });
}
