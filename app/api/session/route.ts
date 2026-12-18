import { NextResponse } from "next/server";
import { createSessionToken } from "../../../lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  if (typeof body.email !== "string" || !/^\S+@\S+\.\S+$/.test(body.email))
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  const role = ["owner", "manager", "staff"].includes(body.role)
    ? body.role
    : "owner";
  const plan = body.plan === "Early access" || body.plan === "early_access"
    ? "early_access"
    : body.plan === "Workspace" || body.plan === "workspace"
      ? "workspace"
      : "benchmark"
  const token = createSessionToken({ email: body.email.trim().toLowerCase(), role, plan });
  const response = NextResponse.json({
    ok: true,
    demo: true,
    user: { email: body.email.trim().toLowerCase(), role },
  });
  response.cookies.set("marginly_demo_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return response;
}
