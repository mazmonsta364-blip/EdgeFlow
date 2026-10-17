/**
 * EdgeFlow Trading Academy™ — Glossary Addendum
 * Options vs Futures comparison terms
 *
 * Add these four terms to the existing glossary seed or run this
 * as a standalone addendum after seed-academy-glossary.ts has run.
 *
 * node --experimental-strip-types prisma/seed-academy-glossary-options-futures.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const NEW_TERMS = [
  {
    term: 'Obligation (Futures)',
    slug: 'futures-obligation',
    definition:
      'Unlike options buyers who hold a right, both parties in a futures contract hold an obligation — the long must buy and the short must sell at the agreed price at expiration. Most traders close positions before expiration to avoid physical delivery.',
    extendedDef:
      'This obligation is what makes futures a symmetrical instrument: gains and losses are equal and opposite for the long and short. Options are asymmetrical — the buyer has limited downside (the premium) and the seller has limited upside (the premium received).',
    relatedSlugs: ['futures-contract', 'physical-settlement', 'mark-to-market'],
    lessonSlugs: ['options-vs-futures-rights-vs-obligations'],
    schoolSlugs: ['FOUNDATIONS', 'FUTURES_TRADING'],
  },
  {
    term: 'Notional Value',
    slug: 'notional-value',
    definition:
      'The full underlying value controlled by a futures contract, calculated as the contract multiplier times the current price. One ES contract at 5,500 has a notional value of $275,000 ($50 × 5,500), though the margin required to hold it may be only $5,000–$15,000.',
    extendedDef:
      'Notional value matters for risk management: the actual dollar exposure is the notional, not the margin. A 1% move against you on $275,000 notional = $2,750 loss, regardless of how much margin you posted.',
    relatedSlugs: ['initial-margin', 'leverage', 'es', 'mark-to-market'],
    lessonSlugs: ['options-vs-futures-leverage-and-risk', 'futures-intro-leverage-and-margin'],
    schoolSlugs: ['FOUNDATIONS', 'FUTURES_TRADING'],
  },
  {
    term: 'Instrument Selection',
    slug: 'instrument-selection',
    definition:
      'The decision of whether to use options or futures (or both) for a given trading objective. The choice depends on: directional vs volatility-based thesis, capital available, desired risk profile (defined vs undefined), time horizon, and tax treatment.',
    relatedSlugs: ['options-vs-futures-use-cases', 'section-1256', 'implied-volatility'],
    lessonSlugs: [
      'options-vs-futures-tax-and-use-cases',
      'options-vs-futures-volatility-and-decay',
    ],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING', 'FUTURES_TRADING'],
  },
  {
    term: 'Portfolio Hedge',
    slug: 'portfolio-hedge',
    definition:
      'A position taken to offset the risk of an existing portfolio. Futures can hedge a large equity portfolio to near-zero delta in one or two trades. Put options provide asymmetric hedging — protecting against large declines while preserving upside.',
    extendedDef:
      'Futures hedges are capital-efficient but symmetrical: they protect against declines but also cap upside. Options hedges cost a premium but allow the portfolio to participate in rallies above the hedge strike.',
    relatedSlugs: ['futures-obligation', 'long-puts', 'delta', 'portfolio-management'],
    lessonSlugs: [
      'options-vs-futures-tax-and-use-cases',
      'portfolio-hedging',
    ],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING', 'FUTURES_TRADING'],
  },
];

async function main() {
  console.log('Seeding options vs futures glossary terms...\n');
  let added = 0;

  for (const entry of NEW_TERMS) {
    const sortLetter = entry.term[0].toUpperCase();
    await db.glossaryTerm.upsert({
      where: { slug: entry.slug },
      update: {
        term: entry.term,
        definition: entry.definition,
        extendedDef: entry.extendedDef ?? null,
        relatedSlugs: entry.relatedSlugs,
        lessonSlugs: entry.lessonSlugs,
        schoolSlugs: entry.schoolSlugs,
        sortLetter,
      },
      create: {
        term: entry.term,
        slug: entry.slug,
        definition: entry.definition,
        extendedDef: entry.extendedDef ?? null,
        relatedSlugs: entry.relatedSlugs,
        lessonSlugs: entry.lessonSlugs,
        schoolSlugs: entry.schoolSlugs,
        sortLetter,
      },
    });
    console.log(`  ✓ ${entry.term}`);
    added++;
  }

  console.log(`\nAdded ${added} terms. Glossary now has 64 total terms.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
