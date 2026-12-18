import { NextResponse } from "next/server";
import { hasPlan } from "../../../lib/auth";

type PosState = {
  connected: boolean;
  provider: string;
  restaurant: string;
  lastSyncedAt: string | null;
  importedOrders: number;
  syncedMenuItems: number;
  illustrative: boolean;
};

const state: PosState = {
  connected: false,
  provider: "Petpooja",
  restaurant: "Marginly Kitchens",
  lastSyncedAt: null,
  importedOrders: 0,
  syncedMenuItems: 0,
  illustrative: true,
};

export async function GET(request: Request) {
  if (!hasPlan(request, ["workspace"])) return NextResponse.json({ error: "Workspace plan required" }, { status: 403 });
  return NextResponse.json(state);
}

export async function POST(request: Request) {
  if (!hasPlan(request, ["workspace"])) return NextResponse.json({ error: "Workspace plan required" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as {
    action?: "connect" | "sync" | "disconnect";
    provider?: string;
  };

  if (body.provider) state.provider = body.provider;

  if (body.action === "connect") {
    state.connected = true;
    state.lastSyncedAt = new Date().toISOString();
    state.importedOrders = 24;
    state.syncedMenuItems = 86;
  }

  if (body.action === "sync" && state.connected) {
    state.lastSyncedAt = new Date().toISOString();
    state.importedOrders += 3;
    state.syncedMenuItems = 86;
  }

  if (body.action === "disconnect") {
    state.connected = false;
    state.lastSyncedAt = null;
    state.importedOrders = 0;
    state.syncedMenuItems = 0;
  }

  return NextResponse.json(state);
}
