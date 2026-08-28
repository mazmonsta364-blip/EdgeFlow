export type AccessPlan = "FREE" | "PRO" | "ELITE";

const planRank: Record<AccessPlan, number> = {
  FREE: 0,
  PRO: 1,
  ELITE: 2
};

export function hasPlanAccess(currentPlan: AccessPlan, requiredPlan: AccessPlan) {
  return planRank[currentPlan] >= planRank[requiredPlan];
}

export function assertPlanAccess(currentPlan: AccessPlan, requiredPlan: AccessPlan) {
  if (!hasPlanAccess(currentPlan, requiredPlan)) {
    throw new Error("Plan access denied");
  }
}
