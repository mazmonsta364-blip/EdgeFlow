import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const FILE_URLS: Record<string, string | undefined> = {
  "gex-intelligence-suite": process.env.LABS_FILE_GEX_URL,
  "spx-0dte-scalper": process.env.LABS_FILE_SPX_URL,
  "iron-condor-builder": process.env.LABS_FILE_IC_URL,
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug } = await params;
  const product = await prisma.labsProduct.findUnique({ where: { slug } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const license = await prisma.labsLicense.findUnique({
    where: { userId_productId: { userId, productId: product.id } },
  });
  if (!license || license.status !== "ACTIVE") {
    return NextResponse.json({ error: "No active license" }, { status: 403 });
  }
  if (license.expiresAt && license.expiresAt < new Date()) {
    return NextResponse.json({ error: "License expired" }, { status: 403 });
  }

  await prisma.labsDownload.create({
    data: {
      userId,
      productId: product.id,
      fileSlug: `${slug}-v1.0`,
      ip: req.headers.get("x-forwarded-for") ?? undefined,
      userAgent: req.headers.get("user-agent") ?? undefined,
    },
  });

  const downloadUrl = FILE_URLS[slug];
  if (!downloadUrl) return NextResponse.json({ error: "File not yet available" }, { status: 503 });

  return NextResponse.json({ downloadUrl, product: { slug, name: product.name } });
}
