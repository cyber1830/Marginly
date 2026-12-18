import { NextResponse } from "next/server";
import { hasRole } from "../../../lib/auth";
export async function GET(request: Request) {
  if (!hasRole(request, ["owner", "manager"])) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  return NextResponse.json({
    illustrative: true,
    assets: [
      {
        id: "visual_1",
        dish: "Rigatoni",
        status: "pending",
        authenticity: "Original food preserved",
      },
      {
        id: "visual_2",
        dish: "Chicken sandwich",
        status: "approved",
        authenticity: "Original food preserved",
      },
    ],
  });
}
export async function POST(request: Request) {
  if (!hasRole(request, ["owner", "manager"])) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json();
  return NextResponse.json({
    ok: true,
    id: body.id,
    status: "approved",
    illustrative: true,
  });
}
