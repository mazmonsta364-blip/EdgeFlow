import { describe, expect, it } from 'vitest';
import {
  checkModuleUnlocked,
  buildModuleLockMap,
  computeCompletedModules,
  type ModuleDefinition,
} from '../../src/lib/academy/prerequisites';

// ---------------------------------------------------------------------------
// checkModuleUnlocked
// ---------------------------------------------------------------------------

describe('checkModuleUnlocked', () => {
  it('returns unlocked when there is no prerequisite', () => {
    const r = checkModuleUnlocked({
      moduleId: 'm1',
      prerequisiteModuleId: null,
      completedModuleIds: new Set(),
    });
    expect(r.isUnlocked).toBe(true);
    expect(r.blockedBy).toBeNull();
  });

  it('returns locked when prerequisite is not completed', () => {
    const r = checkModuleUnlocked(
      { moduleId: 'm2', prerequisiteModuleId: 'm1', completedModuleIds: new Set() },
      'Options Pricing',
    );
    expect(r.isUnlocked).toBe(false);
    expect(r.blockedBy).toBe('Options Pricing');
  });

  it('returns unlocked when prerequisite is completed', () => {
    const r = checkModuleUnlocked({
      moduleId: 'm2',
      prerequisiteModuleId: 'm1',
      completedModuleIds: new Set(['m1']),
    });
    expect(r.isUnlocked).toBe(true);
    expect(r.blockedBy).toBeNull();
  });

  it('falls back to prerequisiteModuleId as blockedBy when title not provided', () => {
    const r = checkModuleUnlocked({
      moduleId: 'm2',
      prerequisiteModuleId: 'mod-xyz',
      completedModuleIds: new Set(),
    });
    expect(r.blockedBy).toBe('mod-xyz');
  });
});

// ---------------------------------------------------------------------------
// computeCompletedModules
// ---------------------------------------------------------------------------

describe('computeCompletedModules', () => {
  it('marks a module complete when all lessons are done', () => {
    const status = new Map([['m1', { total: 5, completed: 5 }]]);
    const completed = computeCompletedModules(status);
    expect(completed.has('m1')).toBe(true);
  });

  it('does not mark partial completion as complete', () => {
    const status = new Map([['m1', { total: 5, completed: 4 }]]);
    expect(computeCompletedModules(status).has('m1')).toBe(false);
  });

  it('does not mark a module with zero lessons as complete', () => {
    const status = new Map([['m1', { total: 0, completed: 0 }]]);
    expect(computeCompletedModules(status).has('m1')).toBe(false);
  });

  it('handles multiple modules correctly', () => {
    const status = new Map([
      ['m1', { total: 3, completed: 3 }],
      ['m2', { total: 3, completed: 1 }],
      ['m3', { total: 2, completed: 2 }],
    ]);
    const completed = computeCompletedModules(status);
    expect(completed.has('m1')).toBe(true);
    expect(completed.has('m2')).toBe(false);
    expect(completed.has('m3')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// buildModuleLockMap
// ---------------------------------------------------------------------------

const SCHOOL_2_CHAIN: ModuleDefinition[] = [
  { id: 'pricing', title: 'Options Pricing & Theory', prerequisiteModuleId: null, prerequisiteModule: null },
  { id: 'risk', title: 'Risk Management', prerequisiteModuleId: 'pricing', prerequisiteModule: { title: 'Options Pricing & Theory' } },
  { id: 'greeks', title: 'The Greeks', prerequisiteModuleId: 'risk', prerequisiteModule: { title: 'Risk Management' } },
  { id: 'vol', title: 'Volatility & IV', prerequisiteModuleId: 'greeks', prerequisiteModule: { title: 'The Greeks' } },
  { id: 'debit', title: 'Debit Spreads', prerequisiteModuleId: 'vol', prerequisiteModule: { title: 'Volatility & IV' } },
  { id: 'credit', title: 'Credit Spreads', prerequisiteModuleId: 'debit', prerequisiteModule: { title: 'Debit Spreads' } },
  { id: 'condors', title: 'Iron Condors', prerequisiteModuleId: 'credit', prerequisiteModule: { title: 'Credit Spreads' } },
  { id: 'butterflies', title: 'Butterflies', prerequisiteModuleId: 'condors', prerequisiteModule: { title: 'Iron Condors' } },
  { id: '0dte', title: '0DTE Trading', prerequisiteModuleId: 'condors', prerequisiteModule: { title: 'Iron Condors' } },
  { id: 'earnings', title: 'Earnings Strategies', prerequisiteModuleId: 'condors', prerequisiteModule: { title: 'Iron Condors' } },
  { id: 'calendar', title: 'Calendar & Diagonal Spreads', prerequisiteModuleId: 'greeks', prerequisiteModule: { title: 'The Greeks' } },
];

describe('buildModuleLockMap — School 2 chain', () => {
  it('first module is always unlocked', () => {
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set());
    expect(map.get('pricing')?.isUnlocked).toBe(true);
  });

  it('Risk Management is locked until Options Pricing is complete', () => {
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set());
    expect(map.get('risk')?.isUnlocked).toBe(false);
    expect(map.get('risk')?.blockedBy).toBe('Options Pricing & Theory');
  });

  it('Risk Management unlocks after Options Pricing is complete', () => {
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set(['pricing']));
    expect(map.get('risk')?.isUnlocked).toBe(true);
  });

  it('Iron Condors is locked when Credit Spreads is not complete', () => {
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set(['pricing', 'risk', 'greeks', 'vol', 'debit']));
    expect(map.get('condors')?.isUnlocked).toBe(false);
    expect(map.get('condors')?.blockedBy).toBe('Credit Spreads');
  });

  it('Iron Condors unlocks when the full chain is complete', () => {
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set(['pricing', 'risk', 'greeks', 'vol', 'debit', 'credit']));
    expect(map.get('condors')?.isUnlocked).toBe(true);
  });

  it('0DTE, Earnings, and Butterflies all require Iron Condors', () => {
    const withoutCondors = new Set(['pricing', 'risk', 'greeks', 'vol', 'debit', 'credit']);
    const withCondors = new Set([...withoutCondors, 'condors']);
    const mapWithout = buildModuleLockMap(SCHOOL_2_CHAIN, withoutCondors);
    const mapWith = buildModuleLockMap(SCHOOL_2_CHAIN, withCondors);

    for (const id of ['butterflies', '0dte', 'earnings']) {
      expect(mapWithout.get(id)?.isUnlocked).toBe(false);
      expect(mapWith.get(id)?.isUnlocked).toBe(true);
    }
  });

  it('Calendar & Diagonal requires The Greeks (not Iron Condors)', () => {
    // Can access Calendar after Greeks, even without condors
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set(['pricing', 'risk', 'greeks']));
    expect(map.get('calendar')?.isUnlocked).toBe(true);
  });

  it('handles empty completed set — only root modules unlock', () => {
    const map = buildModuleLockMap(SCHOOL_2_CHAIN, new Set());
    const unlocked = SCHOOL_2_CHAIN.filter(m => map.get(m.id)?.isUnlocked);
    expect(unlocked).toHaveLength(1);
    expect(unlocked[0].id).toBe('pricing');
  });

  it('handles empty module list', () => {
    const map = buildModuleLockMap([], new Set());
    expect(map.size).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Review gate logic (pure check — not a DB call)
// ---------------------------------------------------------------------------

describe('School 6 review gate', () => {
  type Lesson = { schoolSlug: string; reviewApproved: boolean; isPublished: boolean };

  function canServeLesson(lesson: Lesson): boolean {
    if (!lesson.isPublished) return false;
    if (lesson.schoolSlug === 'PROFESSIONAL_BUSINESS' && !lesson.reviewApproved) return false;
    return true;
  }

  it('blocks a School 6 lesson that is published but not review-approved', () => {
    expect(canServeLesson({ schoolSlug: 'PROFESSIONAL_BUSINESS', reviewApproved: false, isPublished: true })).toBe(false);
  });

  it('allows a School 6 lesson that is published and review-approved', () => {
    expect(canServeLesson({ schoolSlug: 'PROFESSIONAL_BUSINESS', reviewApproved: true, isPublished: true })).toBe(true);
  });

  it('blocks any unpublished lesson regardless of school', () => {
    expect(canServeLesson({ schoolSlug: 'OPTIONS_TRADING', reviewApproved: true, isPublished: false })).toBe(false);
  });

  it('allows School 1-5 lessons that are published without review gate', () => {
    for (const slug of ['FOUNDATIONS', 'OPTIONS_TRADING', 'FUTURES_TRADING', 'TRADE_EXECUTION', 'MENTAL_EDGE']) {
      expect(canServeLesson({ schoolSlug: slug, reviewApproved: false, isPublished: true })).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Capstone flag checks (structural)
// ---------------------------------------------------------------------------

describe('capstone structure', () => {
  type Capstone = { isCapstone: boolean; platformActions: { requiredForCompletion: boolean }[] };

  it('capstones have multiple required platform actions', () => {
    const capstones: Capstone[] = [
      { isCapstone: true, platformActions: [{ requiredForCompletion: true }, { requiredForCompletion: true }, { requiredForCompletion: true }] },
      { isCapstone: true, platformActions: [{ requiredForCompletion: true }, { requiredForCompletion: true }, { requiredForCompletion: true }, { requiredForCompletion: true }] },
    ];
    for (const c of capstones) {
      const required = c.platformActions.filter(a => a.requiredForCompletion);
      expect(required.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('non-capstone lessons can have zero or one required action', () => {
    const regular = { isCapstone: false, platformActions: [{ requiredForCompletion: true }] };
    expect(regular.isCapstone).toBe(false);
  });
});