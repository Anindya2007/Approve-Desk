import { NextResponse } from "next/server";
import { logoutUser } from "@/services/auth.service";

export async function POST() {
  const result = await logoutUser();

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ message: "Logged out successfully." }, { status: 200 });
}
