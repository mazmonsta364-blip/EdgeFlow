export type AcademyLevel = "Foundation" | "Applied" | "Advanced";

export interface AcademyCheckpoint {
  prompt: string;
  answer: string;
  choices: string[];
}

export interface AcademyLesson {
  id: string;
  title: string;
  durationMinutes: number;
  level: AcademyLevel;
  moduleTitle: string;
  outcome: string;
  body: string[];
  toolHref?: string;
  toolLabel?: string;
  checkpoint: AcademyCheckpoint;
}

export interface AcademyModule {
  id: string;
  title: string;
  description: string;
  lessons: AcademyLesson[];
  publishNote?: string;
}

export interface AcademySchool {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  plannedModules: number;
  plannedLessons: number;
  modules: AcademyModule[];
  reviewNote?: string;
}

export const academyPublishingSequence = [
  "Publish School 1 first so every trader has the shared market-language foundation.",
  "Publish School 2 Modules 1 and 2 before any strategy module. Pricing and risk management are prerequisites.",
  "Publish the remaining School 2 strategy modules in order.",
  "Publish Schools 3-6 after their lesson lists are reviewed and tool handoffs are mapped.",
];

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function levelForTitle(title: string, fallback: AcademyLevel): AcademyLevel {
  if (/black-scholes|greeks|volatility|assignment|pin risk|ratio|0dte|portfolio|cash-settled/i.test(title)) return "Advanced";
  if (/spread|condor|butterfly|calendar|diagonal|earnings|risk|execution|slippage|dark pool|level 2/i.test(title)) return "Applied";
  return fallback;
}

function toolForTitle(title: string): Pick<AcademyLesson, "toolHref" | "toolLabel"> {
  if (/tax|statement|balance sheet|cash flow|income statement/i.test(title)) {
    return { toolHref: "/tax", toolLabel: "Open Tax Wallet" };
  }
  if (/mental|discipline|routine|emotion|bias|review/i.test(title)) {
    return { toolHref: "/mental-edge", toolLabel: "Open Mental Edge" };
  }
  if (/order|execution|spread|condor|butterfly|calendar|diagonal|0dte|earnings|portfolio|greeks|options|futures/i.test(title)) {
    return { toolHref: "/terminal", toolLabel: "Open Terminal" };
  }
  return {};
}

function makeLesson(
  schoolId: string,
  moduleTitle: string,
  title: string,
  index: number,
  fallbackLevel: AcademyLevel,
): AcademyLesson {
  const level = levelForTitle(title, fallbackLevel);
  const tool = toolForTitle(title);
  return {
    id: `${schoolId}-${slug(moduleTitle)}-${slug(title)}`,
    title,
    moduleTitle,
    durationMinutes: level === "Advanced" ? 14 : level === "Applied" ? 11 : 8,
    level,
    outcome: `Understand ${title.toLowerCase()} well enough to explain the concept and use it inside EdgeFlow.`,
    body: [
      `${title} is part of the ${moduleTitle} module. The lesson should connect the concept to a real trading decision, not just define vocabulary.`,
      "The in-app version should include a plain-English explanation, a market example, a mistake beginners make, and a quick check for understanding.",
      "When the concept connects to an EdgeFlow tool, the lesson should end with a platform action so learning turns into workflow practice.",
    ],
    ...tool,
    checkpoint: {
      prompt: `What should this lesson help the trader do?`,
      answer: "Make a better trading decision inside EdgeFlow",
      choices: [
        "Memorize a term without using it",
        "Make a better trading decision inside EdgeFlow",
        "Skip risk planning",
        "Treat every setup the same way",
      ],
    },
  };
}

function makeModule(
  schoolId: string,
  title: string,
  lessonTitles: string[],
  fallbackLevel: AcademyLevel,
  publishNote?: string,
): AcademyModule {
  return {
    id: `${schoolId}-${slug(title)}`,
    title,
    description: `${lessonTitles.length} lessons covering ${title.toLowerCase()}.`,
    publishNote,
    lessons: lessonTitles.map((lessonTitle, index) => makeLesson(schoolId, title, lessonTitle, index + 1, fallbackLevel)),
  };
}

const foundationsModules = [
  makeModule("foundations", "How Markets Work", [
    "Exchanges, ECNs, and Where Trades Actually Happen",
    "Who Is On the Other Side of Your Trade",
    "Market Sessions: When Liquidity Lives",
  ], "Foundation"),
  makeModule("foundations", "Stocks & ETFs", [
    "What a Share of Stock Actually Represents",
    "ETFs: Creation, Redemption, and Why They Track Their Index",
    "Reading an Income Statement",
    "Reading a Balance Sheet and Cash Flow Statement",
  ], "Foundation"),
  makeModule("foundations", "Introduction to Options", [
    "What an Options Contract Is",
    "Intrinsic Value vs Extrinsic Value",
    "Buying vs Selling Options: The Risk Profile Difference",
  ], "Foundation"),
  makeModule("foundations", "Introduction to Futures", [
    "What a Futures Contract Is",
    "Leverage, Margin, and Why Futures Are Different",
  ], "Foundation"),
  makeModule("foundations", "Order Types & Execution", [
    "Market Orders vs Limit Orders",
    "Stop Orders, Stop-Limits, GTC, and Conditional Orders",
    "Getting Filled: Slippage, Midpoint Orders, and Negotiating the Spread",
  ], "Applied"),
  makeModule("foundations", "Market Participants & Structure", [
    "Smart Money, Retail Money, and Dark Pools",
    "Level 1, Level 2, and the Depth of Market",
    "The Full Picture: From Order Entry to Market Movement",
  ], "Applied"),
];

const optionsModules = [
  makeModule("options-trading", "Options Pricing & Theory", [
    "How Options Are Priced: Black-Scholes and Beyond",
    "Implied Volatility: What the Market Is Saying",
    "IV Rank and IV Percentile: Knowing When Premium Is Cheap or Expensive",
  ], "Advanced"),
  makeModule("options-trading", "Risk Management", [
    "Defined Risk vs Undefined Risk: What You Can Actually Lose",
    "Credit Spreads vs Naked Options: Why Professionals Choose Spreads",
    "Out-of-the-Money Options: How They Work and Why They Mislead Beginners",
    "Assignment Risk: What It Is, When It Happens, and How to Manage It",
    "Cash-Settled vs Physically-Settled: The SPX/NDX Advantage",
    "Pin Risk: The Hidden Danger at Expiration on Physically-Settled Options",
    "When Buying a Naked Call or Put Is the Right Trade",
    "The Risk-First Framework: Making Every Trade Decision in the Right Order",
  ], "Applied", "Required before strategy modules are published."),
  makeModule("options-trading", "The Greeks", [
    "Delta: Directional Exposure and the Probability Shortcut",
    "Gamma: Why Your Delta Changes and Why It Matters Near Expiration",
    "Theta: Time Decay as Income",
    "Vega: Your Exposure to Volatility Changes",
    "Reading a Position's Full Greek Profile",
  ], "Advanced"),
  makeModule("options-trading", "Volatility & IV", [
    "Historical Volatility vs Implied Volatility",
    "The VIX: Fear Gauge and Hedging Tool",
    "Volatility Skew and the Smile",
  ], "Advanced"),
  makeModule("options-trading", "Debit Spreads", [
    "The Bull Call Spread",
    "The Bear Put Spread",
  ], "Applied"),
  makeModule("options-trading", "Credit Spreads", [
    "The Bull Put Spread",
    "The Bear Call Spread",
  ], "Applied"),
  makeModule("options-trading", "Iron Condors", [
    "Iron Condor Mechanics: Selling Both Sides",
    "Managing an Iron Condor: Defense, Adjustment, and Exit",
  ], "Advanced"),
  makeModule("options-trading", "Butterflies", [
    "The Standard Butterfly: Pinning the Strike",
    "The Broken Wing Butterfly: Creating a Directional Bias and Potential Credit",
  ], "Advanced"),
  makeModule("options-trading", "Calendar & Diagonal Spreads", [
    "Calendar Spreads: Trading Time Differential",
    "Diagonal Spreads: Combining Direction and Time",
  ], "Advanced"),
  makeModule("options-trading", "Ratio Spreads", [
    "Ratio Spreads: Getting Paid to be Wrong",
  ], "Advanced"),
  makeModule("options-trading", "0DTE Trading", [
    "0DTE Options: The Rules Are Different",
    "0DTE Strategies: Credit Spreads, Butterflies, and Iron Condors",
  ], "Advanced"),
  makeModule("options-trading", "Earnings Strategies", [
    "Using Financial Statements to Set Earnings Expectations",
    "IV Crush: The Earnings Options Seller's Edge",
    "Choosing the Right Strategy for Each Earnings Setup",
  ], "Advanced"),
  makeModule("options-trading", "Portfolio Management", [
    "Position Sizing for an Options Portfolio",
    "Portfolio Hedging with Options",
    "The Weekly Portfolio Review: What to Check and When to Adjust",
  ], "Advanced"),
];

export const academySchools: AcademySchool[] = [
  {
    id: "foundations",
    title: "Foundations",
    eyebrow: "School 01",
    description: "Everything users need before advanced trading: markets, stocks, ETFs, options, futures, order types, and market structure.",
    plannedModules: 6,
    plannedLessons: 18,
    modules: foundationsModules,
  },
  {
    id: "options-trading",
    title: "Professional Options Trading",
    eyebrow: "School 02 - Flagship",
    description: "The flagship options track: pricing, risk management, Greeks, volatility, spreads, 0DTE, earnings, and portfolio management.",
    plannedModules: 13,
    plannedLessons: 38,
    modules: optionsModules,
  },
  {
    id: "futures-trading",
    title: "Futures Trading",
    eyebrow: "School 03",
    description: "Futures mechanics, margin, major contracts, session analysis, and execution for leveraged markets.",
    plannedModules: 6,
    plannedLessons: 11,
    modules: [],
  },
  {
    id: "trade-execution",
    title: "Trade Execution",
    eyebrow: "School 04",
    description: "Trade planning, AI Coach usage, risk controls, journaling, review loops, and execution discipline.",
    plannedModules: 6,
    plannedLessons: 10,
    modules: [],
  },
  {
    id: "mental-edge",
    title: "Mental Edge",
    eyebrow: "School 05",
    description: "Discipline, cognitive bias, emotional control, confidence calibration, routines, loss recovery, and performance reviews.",
    plannedModules: 8,
    plannedLessons: 17,
    modules: [],
  },
  {
    id: "professional-business",
    title: "Professional Trader Business",
    eyebrow: "School 06",
    description: "Record keeping, taxes, entities, capital allocation, banking, credit, retirement planning, and long-term trader wealth.",
    plannedModules: 7,
    plannedLessons: 13,
    modules: [],
    reviewNote: "School 6 should stay unpublished until tax and entity-structure lessons are reviewed by a CPA and attorney.",
  },
];

export function getAcademyLessons() {
  return academySchools.flatMap((school) => school.modules.flatMap((module) => module.lessons));
}

export function getAcademyTotals() {
  const liveLessons = getAcademyLessons();
  const plannedModules = academySchools.reduce((sum, school) => sum + school.plannedModules, 0);
  const plannedLessons = academySchools.reduce((sum, school) => sum + school.plannedLessons, 0);
  const minutes = liveLessons.reduce((sum, lesson) => sum + lesson.durationMinutes, 0);
  return {
    schools: academySchools.length,
    modules: plannedModules,
    lessons: plannedLessons,
    wiredLessons: liveLessons.length,
    minutes,
  };
}
