import "dotenv/config";

let prismaClient: any = null;

async function getPrisma() {
  prismaClient ??= (await import("../src/lib/db/client" + ".ts")).prisma;
  return prismaClient;
}

interface CategorySeed {
  slug: string;
  name: string;
  parent?: string;
  isDiscretionary: boolean;
  isSpending?: boolean;
  sortOrder: number;
}

export const SPENDING_CATEGORIES: CategorySeed[] = [
  { slug: "housing", name: "Housing", isDiscretionary: false, sortOrder: 10 },
  { slug: "rent", name: "Rent", parent: "housing", isDiscretionary: false, sortOrder: 11 },
  { slug: "mortgage", name: "Mortgage", parent: "housing", isDiscretionary: false, sortOrder: 12 },
  { slug: "home-maintenance", name: "Home Maintenance", parent: "housing", isDiscretionary: false, sortOrder: 13 },
  { slug: "utilities", name: "Utilities", isDiscretionary: false, sortOrder: 20 },
  { slug: "electric", name: "Electric", parent: "utilities", isDiscretionary: false, sortOrder: 21 },
  { slug: "internet", name: "Internet", parent: "utilities", isDiscretionary: false, sortOrder: 22 },
  { slug: "phone", name: "Phone", parent: "utilities", isDiscretionary: false, sortOrder: 23 },
  { slug: "groceries", name: "Groceries", isDiscretionary: false, sortOrder: 30 },
  { slug: "insurance", name: "Insurance", isDiscretionary: false, sortOrder: 40 },
  { slug: "healthcare", name: "Healthcare", isDiscretionary: false, sortOrder: 50 },
  { slug: "transportation", name: "Transportation", isDiscretionary: false, sortOrder: 60 },
  { slug: "gas", name: "Gas & Fuel", parent: "transportation", isDiscretionary: false, sortOrder: 61 },
  { slug: "auto-payment", name: "Auto Payment", parent: "transportation", isDiscretionary: false, sortOrder: 62 },
  { slug: "public-transit", name: "Public Transit", parent: "transportation", isDiscretionary: false, sortOrder: 63 },
  { slug: "rideshare", name: "Rideshare & Taxi", parent: "transportation", isDiscretionary: true, sortOrder: 64 },
  { slug: "parking", name: "Parking & Tolls", parent: "transportation", isDiscretionary: false, sortOrder: 65 },
  { slug: "cash-withdrawal", name: "Cash Withdrawal", parent: "transfer", isDiscretionary: true, sortOrder: 66 },
  { slug: "debt-payment", name: "Debt Payments", isDiscretionary: false, sortOrder: 70 },
  { slug: "childcare", name: "Childcare", isDiscretionary: false, sortOrder: 80 },
  { slug: "education", name: "Education", isDiscretionary: false, sortOrder: 90 },
  { slug: "fees", name: "Fees & Charges", isDiscretionary: false, sortOrder: 95 },
  { slug: "dining", name: "Dining", isDiscretionary: true, sortOrder: 100 },
  { slug: "restaurants", name: "Restaurants", parent: "dining", isDiscretionary: true, sortOrder: 101 },
  { slug: "coffee", name: "Coffee", parent: "dining", isDiscretionary: true, sortOrder: 102 },
  { slug: "fast-food", name: "Fast Food", parent: "dining", isDiscretionary: true, sortOrder: 103 },
  { slug: "delivery", name: "Food Delivery", parent: "dining", isDiscretionary: true, sortOrder: 104 },
  { slug: "bars", name: "Bars & Alcohol", parent: "dining", isDiscretionary: true, sortOrder: 105 },
  { slug: "shopping", name: "Shopping", isDiscretionary: true, sortOrder: 110 },
  { slug: "clothing", name: "Clothing", parent: "shopping", isDiscretionary: true, sortOrder: 111 },
  { slug: "electronics", name: "Electronics", parent: "shopping", isDiscretionary: true, sortOrder: 112 },
  { slug: "home-goods", name: "Home Goods", parent: "shopping", isDiscretionary: true, sortOrder: 113 },
  { slug: "entertainment", name: "Entertainment", isDiscretionary: true, sortOrder: 120 },
  { slug: "streaming", name: "Streaming", parent: "entertainment", isDiscretionary: true, sortOrder: 121 },
  { slug: "events", name: "Events & Tickets", parent: "entertainment", isDiscretionary: true, sortOrder: 122 },
  { slug: "gaming", name: "Gaming", parent: "entertainment", isDiscretionary: true, sortOrder: 123 },
  { slug: "subscriptions", name: "Subscriptions", isDiscretionary: true, sortOrder: 130 },
  { slug: "travel", name: "Travel", isDiscretionary: true, sortOrder: 140 },
  { slug: "fitness", name: "Fitness", isDiscretionary: true, sortOrder: 150 },
  { slug: "personal-care", name: "Personal Care", isDiscretionary: true, sortOrder: 160 },
  { slug: "gifts-donations", name: "Gifts & Donations", isDiscretionary: true, sortOrder: 170 },
  { slug: "pets", name: "Pets", isDiscretionary: true, sortOrder: 180 },
  { slug: "hobbies", name: "Hobbies", isDiscretionary: true, sortOrder: 190 },
  { slug: "income", name: "Income", isDiscretionary: false, isSpending: false, sortOrder: 900 },
  { slug: "paycheck", name: "Paycheck", parent: "income", isDiscretionary: false, isSpending: false, sortOrder: 901 },
  { slug: "trading-proceeds", name: "Trading Proceeds", parent: "income", isDiscretionary: false, isSpending: false, sortOrder: 902 },
  { slug: "refund", name: "Refunds", parent: "income", isDiscretionary: false, isSpending: false, sortOrder: 903 },
  { slug: "transfer", name: "Transfer", isDiscretionary: false, isSpending: false, sortOrder: 910 },
  { slug: "credit-card-payment", name: "Credit Card Payment", parent: "transfer", isDiscretionary: false, isSpending: false, sortOrder: 911 },
  { slug: "tax-reserve", name: "Tax Reserve", parent: "transfer", isDiscretionary: false, isSpending: false, sortOrder: 912 },
  { slug: "investment", name: "Investment", isDiscretionary: false, isSpending: false, sortOrder: 920 },
  { slug: "savings", name: "Savings", isDiscretionary: false, isSpending: false, sortOrder: 921 },
  { slug: "retirement", name: "Retirement", parent: "investment", isDiscretionary: false, isSpending: false, sortOrder: 922 },
  { slug: "uncategorized", name: "Uncategorized", isDiscretionary: true, sortOrder: 999 },
];

async function main() {
  const prisma = await getPrisma();

  for (const category of SPENDING_CATEGORIES) {
    await prisma.spendingCategory.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        isDiscretionary: category.isDiscretionary,
        isSpending: category.isSpending ?? true,
        sortOrder: category.sortOrder,
        isActive: true,
      },
      create: {
        slug: category.slug,
        name: category.name,
        isDiscretionary: category.isDiscretionary,
        isSpending: category.isSpending ?? true,
        sortOrder: category.sortOrder,
      },
    });
  }

  for (const category of SPENDING_CATEGORIES) {
    if (!category.parent) continue;
    const parent = await prisma.spendingCategory.findUnique({ where: { slug: category.parent } });
    if (!parent) throw new Error(`Parent category "${category.parent}" not found for "${category.slug}"`);
    await prisma.spendingCategory.update({
      where: { slug: category.slug },
      data: { parentId: parent.id },
    });
  }

  const count = await prisma.spendingCategory.count();
  console.log(`Seeded spending categories. Total in table: ${count}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prismaClient?.$disconnect();
  });
