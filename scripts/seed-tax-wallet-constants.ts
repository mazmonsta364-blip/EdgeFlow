import { prisma } from "@/lib/db/client";
import { SECTION_1256_SEED } from "@/lib/tax/classification";

async function main() {
  const result = await prisma.section1256Config.createMany({
    data: SECTION_1256_SEED,
    skipDuplicates: true,
  });
  console.log(`Seeded ${result.count} Section 1256 config rows.`);
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
