import { NextResponse } from "next/server";
import { hasDemoSession } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

const menuCatalog = {
  thali: { name: "Marginly Special Thali", price: 299 },
  tikka: { name: "Tandoori Paneer Tikka", price: 249 },
  biryani: { name: "Lucknowi Chicken Biryani", price: 349 },
} as const;

const processedCheckoutKeys = new Map<string, object>();

export async function GET(request: Request) {
  if (!hasDemoSession(request)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  return NextResponse.json({
    illustrative: true,
    source: "demo",
    orders: [
      {
        id: "ML-1048",
        items: "Chicken biryani ×2",
        total: 698,
        status: "Preparing",
      },
      {
        id: "ML-1047",
        items: "Paneer tikka, chai",
        total: 329,
        status: "Ready",
      },
      {
        id: "ML-1046",
        items: "Family thali combo",
        total: 899,
        status: "Delivered",
      },
    ],
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const checkoutKey = request.headers.get("Idempotency-Key");
  if (!checkoutKey || checkoutKey.length < 16 || checkoutKey.length > 128) {
    return NextResponse.json(
      { error: "A valid Idempotency-Key is required" },
      { status: 400 },
    );
  }
  const previousOrder = processedCheckoutKeys.get(checkoutKey);
  if (previousOrder) return NextResponse.json(previousOrder, { status: 200 });

  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    body.items.length > 20 ||
    body.items.some((item: unknown) => typeof item !== "string")
  ) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }
  const itemIds = body.items as string[];
  const selectedItems = itemIds.map((id) => menuCatalog[id as keyof typeof menuCatalog]);
  if (selectedItems.some((item) => !item)) {
    return NextResponse.json({ error: "Cart contains an unavailable item" }, { status: 400 });
  }
  const total = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const response = {
      ok: true,
      illustrative: true,
      order: {
        id: `ML-${Date.now()}`,
        status: "Received",
        total,
        currency: "INR",
        payment: body.payment === "UPI" ? "UPI" : "PAY_ON_CONFIRMATION",
        items: selectedItems.map((item) => item.name),
        posSync: "Awaiting POS connection",
      },
  };
  if (process.env.DATABASE_URL) {
    const restaurant = await prisma.restaurant.findFirst({
      include: { locations: { take: 1 } },
    });
    if (restaurant) {
      const saved = await prisma.order.create({
        data: {
          restaurantId: restaurant.id,
          locationId: restaurant.locations[0]?.id,
          channel: "direct_storefront",
          status: "received",
          totalCents: total * 100,
          idempotencyKey: checkoutKey,
        },
      });
      response.order.id = saved.id;
    }
  }
  processedCheckoutKeys.set(checkoutKey, response);
  return NextResponse.json(response, { status: 201 });
}
