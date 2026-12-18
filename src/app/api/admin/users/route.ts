import { NextResponse } from "next/server";
import { listUsersForAdmin } from "@/services/admin.service";
import { getCurrentUser } from "@/services/auth.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await listUsersForAdmin(user);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ users: result.data }, { status: 200 });
}
