import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const licenses = await prisma.labsLicense.findMany({
    where: {
      userId,
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: { product: { select: { slug: true, name: true, category: true } } },
  });

  const licenseMap = Object.fromEntries(
    licenses.map((license) => [
      license.product.slug,
      {
        productSlug: license.product.slug,
        productName: license.product.name,
        source: license.source,
        expiresAt: license.expiresAt,
        grantedAt: license.grantedAt,
      },
    ]),
  );

  return NextResponse.json({ licenses: licenseMap, count: licenses.length });
}
