export const MCC_MAP: Record<string, string> = {
  "5812": "restaurants",
  "5813": "bars",
  "5814": "fast-food",
  "5499": "groceries",
  "5411": "groceries",
  "5541": "gas",
  "5542": "gas",
  "4121": "rideshare",
  "4111": "public-transit",
  "7523": "parking",
  "4784": "parking",
  "3000": "travel",
  "3500": "travel",
  "4511": "travel",
  "7011": "travel",
  "4722": "travel",
  "5311": "shopping",
  "5651": "clothing",
  "5732": "electronics",
  "5712": "home-goods",
  "5200": "home-goods",
  "5912": "healthcare",
  "8062": "healthcare",
  "8011": "healthcare",
  "4900": "utilities",
  "4814": "phone",
  "4899": "internet",
  "6300": "insurance",
  "7997": "fitness",
  "7230": "personal-care",
  "7832": "events",
  "5815": "streaming",
  "5816": "gaming",
  "6011": "fees",
  "6012": "fees",
};

export interface MerchantRule {
  match: string | RegExp;
  slug: string;
}

export const MERCHANT_RULES: MerchantRule[] = [
  { match: /edgeflow tax reserve/, slug: "tax-reserve" },
  { match: /edgeflow/, slug: "subscriptions" },
  { match: /\brancho san joaqu/, slug: "rent" },
  { match: /\bcapital one\b/, slug: "credit-card-payment" },
  { match: /\baffirm(?: com)?(?: payme| payment| st)?\b/, slug: "debt-payment" },
  { match: /\bbrigit(?: com)?\b/, slug: "subscriptions" },
  { match: /\batm withdrawal\b/, slug: "cash-withdrawal" },
  { match: /\b(starbucks|dunkin|peet|blue bottle|philz|caribou coffee|coffee bean)\b/, slug: "coffee" },
  { match: /\b(mcdonald|chipotle|subway|taco bell|wendy|burger king|chick fil(?: a)?|popeyes|in n out|shake shack|panera|five guys|raising cane)/, slug: "fast-food" },
  { match: /\bsweetgreen\b/, slug: "restaurants" },
  { match: /\b(doordash|uber eats|ubereats|grubhub|postmates|seamless|caviar|instacart)\b/, slug: "delivery" },
  { match: /\b(whole foods|trader joe|safeway|kroger|ralphs|vons|albertsons|publix|wegmans|aldi|sprouts|h e b|heb|food4less|smart final|costco whse|sams club)\b/, slug: "groceries" },
  { match: /\b(netflix|hulu|disney plus|disney\+|hbo max|max com|paramount|peacock|apple tv|youtube premium|crunchyroll)\b/, slug: "streaming" },
  { match: /\b(spotify|apple music|pandora|tidal|audible|soundcloud)\b/, slug: "streaming" },
  { match: /\b(icloud|dropbox|google storage|google one|adobe|notion|figma|github|openai|anthropic|chatgpt|claude ai)\b/, slug: "subscriptions" },
  { match: /\b(uber|lyft)\b/, slug: "rideshare" },
  { match: /\b(shell|chevron|exxon|mobil|arco|76 gas|valero|circle k|bp)\b/, slug: "gas" },
  { match: /\b(metro|mta|bart|caltrain|amtrak|transit)\b/, slug: "public-transit" },
  { match: /\b(parkwhiz|spothero|parking|fastrak|ez pass)\b/, slug: "parking" },
  { match: /\b(delta|united air|southwest|american airlines|jetblue|alaska air|spirit air|frontier air)\b/, slug: "travel" },
  { match: /\b(marriott|hilton|hyatt|airbnb|vrbo|booking com|expedia|priceline)\b/, slug: "travel" },
  { match: /\b(verizon|at t wireless|t mobile|tmobile|sprint|mint mobile|visible)\b/, slug: "phone" },
  { match: /\b(comcast|xfinity|spectrum|cox comm|frontier comm|centurylink|google fiber)\b/, slug: "internet" },
  { match: /\b(edison|pg e|socalgas|con edison|duke energy|national grid|water dept)\b/, slug: "electric" },
  { match: /\b(geico|state farm|progressive|allstate|liberty mutual|usaa|lemonade ins)\b/, slug: "insurance" },
  { match: /\b(cvs|walgreens|rite aid|kaiser|blue cross|blue shield|quest diagnostics)\b/, slug: "healthcare" },
  { match: /\b(equinox|planet fitness|24 hour fitness|la fitness|orangetheory|classpass|peloton|barry|crossfit)\b/, slug: "fitness" },
  { match: /\b(supercuts|great clips|sephora|ulta|barber)\b/, slug: "personal-care" },
  { match: /\b(home depot|lowes|ace hardware|ikea|wayfair|west elm|crate barrel)\b/, slug: "home-goods" },
  { match: /\b(best buy|apple store|newegg|micro center)\b/, slug: "electronics" },
  { match: /\b(nike|adidas|lululemon|zara|h m|uniqlo|nordstrom|macy|gap|old navy)\b/, slug: "clothing" },
  { match: /\b(amc theatres|regal cinemas|cinemark|ticketmaster|stubhub|live nation|eventbrite)\b/, slug: "events" },
  { match: /\b(steam games|playstation|xbox|nintendo|epic games|riot games)\b/, slug: "gaming" },
  { match: /\b(petco|petsmart|chewy)\b/, slug: "pets" },
  { match: /\b(payroll|direct dep|dir dep|salary)\b/, slug: "paycheck" },
  { match: /\b(overdraft|nsf fee|atm fee|monthly service fee|late fee|interest charge)\b/, slug: "fees" },
];

export const AMBIGUOUS_MERCHANTS = new Set([
  "amazon",
  "amazon mktp",
  "amzn mktp",
  "target",
  "walmart",
  "costco",
  "paypal",
  "venmo",
  "cash app",
  "square",
  "zelle",
  "apple",
  "apple com bill",
  "google",
  "ebay",
  "etsy",
]);

export const AMBIGUOUS_DEFAULTS: Record<string, string> = {
  amazon: "shopping",
  "amazon mktp": "shopping",
  "amzn mktp": "shopping",
  target: "shopping",
  walmart: "shopping",
  costco: "groceries",
  apple: "subscriptions",
  "apple com bill": "subscriptions",
  ebay: "shopping",
  etsy: "shopping",
};

export interface RuleMatch {
  slug: string;
  via: "mcc" | "rule" | "ambiguous";
  confidence: number;
  needsReview: boolean;
}

export function matchMcc(mcc: string | null | undefined): RuleMatch | null {
  if (!mcc) return null;
  const slug = MCC_MAP[mcc.trim()];
  return slug ? { slug, via: "mcc", confidence: 0.95, needsReview: false } : null;
}

export function matchMerchantRule(normalizedName: string): RuleMatch | null {
  if (!normalizedName) return null;
  if (AMBIGUOUS_MERCHANTS.has(normalizedName)) {
    const slug = AMBIGUOUS_DEFAULTS[normalizedName];
    return slug ? { slug, via: "ambiguous", confidence: 0.4, needsReview: true } : null;
  }

  for (const rule of MERCHANT_RULES) {
    const hit = typeof rule.match === "string" ? normalizedName.includes(rule.match) : rule.match.test(normalizedName);
    if (hit) return { slug: rule.slug, via: "rule", confidence: 0.85, needsReview: false };
  }
  return null;
}

export function knownSlugs(): Set<string> {
  const slugs = new Set<string>(Object.values(MCC_MAP));
  for (const rule of MERCHANT_RULES) slugs.add(rule.slug);
  for (const slug of Object.values(AMBIGUOUS_DEFAULTS)) slugs.add(slug);
  return slugs;
}
