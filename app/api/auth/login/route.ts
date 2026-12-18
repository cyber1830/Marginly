import { NextResponse } from "next/server";
import { createSessionToken } from "../../../../lib/auth";
import { verifyPassword } from "../../../../lib/passwords";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    return NextResponse.json(
      { error: "Enter a valid email and an 8-character password" },
      { status: 400 },
    );
  }

  if (!process.env.DATABASE_URL) {
    const response = NextResponse.json({ ok: true, demo: true });
    response.cookies.set("marginly_demo_session", createSessionToken({ email, role: "owner" }), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return response;
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, user: { email, role: user.role } });
  response.cookies.set("marginly_demo_session", createSessionToken({ email, role: user.role === "marginly_team" ? "owner" : user.role }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return response;
}
