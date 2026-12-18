import { NextResponse } from "next/server";
import { hasDemoSession } from "../../../lib/auth";
export async function GET(request: Request) {
  if (!hasDemoSession(request)) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  return NextResponse.json({
    illustrative: true,
    period: "This month",
    metrics: {
      commissionSaved: 48120,
      directOrderMix: 61,
      repeatCustomerValue: 2.4,
    },
    series: [18, 24, 31, 29, 42, 55, 61],
  });
}
