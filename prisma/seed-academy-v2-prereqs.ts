/**
 * EdgeFlow Trading Academy™ — Prerequisite Lock Seed
 *
 * Sets prerequisiteModuleId on modules that require a prior module
 * to be completed before they unlock.
 *
 * Run AFTER schema migration and prisma generate.
 * node --experimental-strip-types prisma/seed-academy-v2-prereqs.ts
 *
 * PREREQUISITE MAP
 * ─────────────────────────────────────────────────────────────────
 * School 2 (Options Trading):
 *   Risk Management          requires: Options Pricing & Theory
 *   The Greeks               requires: Risk Management
 *   Volatility & IV          requires: The Greeks
 *   Debit Spreads            requires: Volatility & IV
 *   Credit Spreads           requires: Debit Spreads
 *   Iron Condors             requires: Credit Spreads
 *   Butterflies              requires: Iron Condors
 *   Calendar & Diagonal      requires: The Greeks (not Iron Condors — separate branch)
 *   Ratio Spreads            requires: Butterflies
 *   0DTE Trading             requires: Iron Condors (high risk — must complete condors first)
 *   Earnings Strategies      requires: Iron Condors
 *   Portfolio Management     requires: Iron Condors
 *
 * School 3 (Futures):
 *   ES & NQ                  requires: Futures Mechanics & Contracts
 *   CL & GC                  requires: Futures Mechanics & Contracts
 *   Position Sizing & Margin requires: ES & NQ
 *   Session Analysis         requires: Position Sizing & Margin
 *   Execution & Risk Controls requires: Session Analysis
 *
 * School 4 (Trade Execution):
 *   Using AI Coach           requires: Building a Trade Plan
 *   Trade Scoring            requires: Using AI Coach
 *   Risk Controls            requires: Trade Scoring
 *   Journal Workflow         requires: Risk Controls
 *   Review Process           requires: Journal Workflow
 *
 * School 5 (Mental Edge):
 *   Decision Making          requires: Discipline & Consistency
 *   Cognitive Biases         requires: Decision Making Under Pressure
 *   Emotional Control        requires: Cognitive Biases
 *   Confidence Calibration   requires: Emotional Control
 *   Routines & Preparation   requires: Confidence Calibration
 *   Recovery After Losses    requires: Routines & Preparation
 *   Performance Reviews      requires: Recovery After Losses
 *
 * School 6 (Professional Business):
 *   Tax Fundamentals         requires: Record Keeping & Reporting
 *   Entity Structures        requires: Tax Fundamentals
 *   Capital Allocation       requires: Entity Structures
 *   Banking & Credit         requires: Capital Allocation
 *   Retirement Planning      requires: Banking & Credit
 *   Risk of Ruin             requires: Retirement Planning
 *
 * School 1 (Foundations): no prerequisites — always open
 * ─────────────────────────────────────────────────────────────────
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

type PrereqRule = {
  school: string;
  module: string;       // title of module to lock
  requires: string;     // title of module that must be complete first
};

const PREREQ_RULES: PrereqRule[] = [
  // ── School 2: Options Trading ──────────────────────────────────
  { school: 'OPTIONS_TRADING', module: 'Risk Management',               requires: 'Options Pricing & Theory' },
  { school: 'OPTIONS_TRADING', module: 'The Greeks',                    requires: 'Risk Management' },
  { school: 'OPTIONS_TRADING', module: 'Volatility & IV',               requires: 'The Greeks' },
  { school: 'OPTIONS_TRADING', module: 'Debit Spreads',                 requires: 'Volatility & IV' },
  { school: 'OPTIONS_TRADING', module: 'Credit Spreads',                requires: 'Debit Spreads' },
  { school: 'OPTIONS_TRADING', module: 'Iron Condors',                  requires: 'Credit Spreads' },
  { school: 'OPTIONS_TRADING', module: 'Butterflies',                   requires: 'Iron Condors' },
  { school: 'OPTIONS_TRADING', module: 'Calendar & Diagonal Spreads',   requires: 'The Greeks' },
  { school: 'OPTIONS_TRADING', module: 'Ratio Spreads & Broken Wing Butterflies', requires: 'Butterflies' },
  { school: 'OPTIONS_TRADING', module: '0DTE Trading',                  requires: 'Iron Condors' },
  { school: 'OPTIONS_TRADING', module: 'Earnings Strategies',           requires: 'Iron Condors' },
  { school: 'OPTIONS_TRADING', module: 'Portfolio Management',          requires: 'Iron Condors' },

  // ── School 3: Futures Trading ──────────────────────────────────
  { school: 'FUTURES_TRADING', module: 'ES & NQ — Index Futures',       requires: 'Futures Mechanics & Contracts' },
  { school: 'FUTURES_TRADING', module: 'CL & GC — Commodities',         requires: 'Futures Mechanics & Contracts' },
  { school: 'FUTURES_TRADING', module: 'Position Sizing & Margin',      requires: 'ES & NQ — Index Futures' },
  { school: 'FUTURES_TRADING', module: 'Session Analysis',              requires: 'Position Sizing & Margin' },
  { school: 'FUTURES_TRADING', module: 'Execution & Risk Controls',     requires: 'Session Analysis' },

  // ── School 4: Trade Execution ──────────────────────────────────
  { school: 'TRADE_EXECUTION', module: 'Using AI Coach',                requires: 'Building a Trade Plan' },
  { school: 'TRADE_EXECUTION', module: 'Trade Scoring',                 requires: 'Using AI Coach' },
  { school: 'TRADE_EXECUTION', module: 'Risk Controls & Position Sizing', requires: 'Trade Scoring' },
  { school: 'TRADE_EXECUTION', module: 'The Journal Workflow',          requires: 'Risk Controls & Position Sizing' },
  { school: 'TRADE_EXECUTION', module: 'The Review Process',            requires: 'The Journal Workflow' },

  // ── School 5: Mental Edge ──────────────────────────────────────
  { school: 'MENTAL_EDGE', module: 'Decision Making Under Pressure',    requires: 'Discipline & Consistency' },
  { school: 'MENTAL_EDGE', module: 'Cognitive Biases in Trading',       requires: 'Decision Making Under Pressure' },
  { school: 'MENTAL_EDGE', module: 'Emotional Control',                 requires: 'Cognitive Biases in Trading' },
  { school: 'MENTAL_EDGE', module: 'Confidence Calibration',            requires: 'Emotional Control' },
  { school: 'MENTAL_EDGE', module: 'Routines & Preparation',            requires: 'Confidence Calibration' },
  { school: 'MENTAL_EDGE', module: 'Recovery After Losses',             requires: 'Routines & Preparation' },
  { school: 'MENTAL_EDGE', module: 'Performance Reviews',               requires: 'Recovery After Losses' },

  // ── School 6: Professional Business ───────────────────────────
  { school: 'PROFESSIONAL_BUSINESS', module: 'Tax Fundamentals for Traders', requires: 'Record Keeping & Reporting' },
  { school: 'PROFESSIONAL_BUSINESS', module: 'Entity Structures',       requires: 'Tax Fundamentals for Traders' },
  { school: 'PROFESSIONAL_BUSINESS', module: 'Capital Allocation',      requires: 'Entity Structures' },
  { school: 'PROFESSIONAL_BUSINESS', module: 'Banking & Credit',        requires: 'Capital Allocation' },
  { school: 'PROFESSIONAL_BUSINESS', module: 'Retirement Planning',     requires: 'Banking & Credit' },
  { school: 'PROFESSIONAL_BUSINESS', module: 'Risk of Ruin & Long-Term Wealth', requires: 'Retirement Planning' },
];

async function main() {
  console.log('Seeding prerequisite locks...\n');

  let set = 0;
  let skipped = 0;

  for (const rule of PREREQ_RULES) {
    // Find the school
    const school = await db.academySchool.findUnique({
      where: { slug: rule.school as any },
    });
    if (!school) {
      console.warn(`  ! School ${rule.school} not found`);
      skipped++;
      continue;
    }

    // Find the module to lock
    const mod = await db.academyModule.findFirst({
      where: { schoolId: school.id, title: rule.module },
    });
    if (!mod) {
      console.warn(`  ! Module "${rule.module}" not found in ${rule.school}`);
      skipped++;
      continue;
    }

    // Find the prerequisite module
    const prereq = await db.academyModule.findFirst({
      where: { schoolId: school.id, title: rule.requires },
    });
    if (!prereq) {
      console.warn(`  ! Prerequisite "${rule.requires}" not found in ${rule.school}`);
      skipped++;
      continue;
    }

    await db.academyModule.update({
      where: { id: mod.id },
      data: { prerequisiteModuleId: prereq.id },
    });

    console.log(`  ✓ "${rule.module}" requires "${rule.requires}"`);
    set++;
  }

  console.log(`\nDone: ${set} prerequisites set, ${skipped} skipped`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());