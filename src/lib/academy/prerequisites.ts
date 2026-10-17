/**
 * EdgeFlow Trading Academy — Prerequisite Check Engine
 *
 * Pure functions. No Prisma: the caller loads modules and user progress.
 */

export interface ModuleUnlockInput {
  moduleId: string;
  prerequisiteModuleId: string | null;
  /** IDs of modules where every published lesson is completed for this user. */
  completedModuleIds: Set<string>;
}

export interface ModuleUnlockResult {
  isUnlocked: boolean;
  /** Null when unlocked. The module title blocking access when locked. */
  blockedBy: string | null;
}

export function checkModuleUnlocked(
  input: ModuleUnlockInput,
  prerequisiteTitle?: string,
): ModuleUnlockResult {
  if (!input.prerequisiteModuleId) {
    return { isUnlocked: true, blockedBy: null };
  }

  const prereqComplete = input.completedModuleIds.has(input.prerequisiteModuleId);

  return {
    isUnlocked: prereqComplete,
    blockedBy: prereqComplete ? null : (prerequisiteTitle ?? input.prerequisiteModuleId),
  };
}

export interface ModuleDefinition {
  id: string;
  title: string;
  prerequisiteModuleId: string | null;
  prerequisiteModule?: { title: string } | null;
}

export function buildModuleLockMap(
  modules: ModuleDefinition[],
  completedModuleIds: Set<string>,
): Map<string, ModuleUnlockResult> {
  const result = new Map<string, ModuleUnlockResult>();

  for (const mod of modules) {
    result.set(
      mod.id,
      checkModuleUnlocked(
        {
          moduleId: mod.id,
          prerequisiteModuleId: mod.prerequisiteModuleId,
          completedModuleIds,
        },
        mod.prerequisiteModule?.title,
      ),
    );
  }

  return result;
}

export function computeCompletedModules(
  lessonStatusByModule: Map<string, { total: number; completed: number }>,
): Set<string> {
  const completed = new Set<string>();

  for (const [moduleId, counts] of lessonStatusByModule) {
    if (counts.total > 0 && counts.completed >= counts.total) {
      completed.add(moduleId);
    }
  }

  return completed;
}
