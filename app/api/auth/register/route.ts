import { NextResponse } from "next/server";
import { createSessionToken } from "../../../../lib/auth";
import { hashPassword } from "../../../../lib/passwords";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const restaurant = typeof body.restaurant === "string" ? body.restaurant.trim() : "";
  const plan = body.plan === "Early access" ? "early_access" : body.plan === "Workspace" ? "workspace" : "benchmark";
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || restaurant.length < 2) {
    return NextResponse.json({ error: "Email, restaurant and 8-character password are required" }, { status: 400 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database is not configured yet" }, { status: 503 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "Account already exists" }, { status: 409 });
  const created = await prisma.restaurant.create({
    data: {
      name: restaurant,
      plan,
      users: {
        create: { email, passwordHash: await hashPassword(password), role: "owner" },
      },
    },
    select: { users: { select: { email: true, role: true } } },
  });
  const user = created.users[0];
  const response = NextResponse.json({ ok: true, user });
  response.cookies.set("marginly_demo_session", createSessionToken({ email, role: "owner", plan }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return response;
}
