import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  const products = await prisma.labsProduct.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      tier: true,
      pricingModel: true,
      priceOnetime: true,
      priceMonthly: true,
      isFeatured: true,
      platforms: true,
      features: true,
    },
  });

  return NextResponse.json({ products });
}
