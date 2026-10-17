// ===========================================================================
// EdgeFlow Trading Academy — Schema Addendum v2
//
// Applied to prisma/schema.academy.prisma:
// - AcademyModule.prerequisiteModuleId and self-relation for module locks
// - AcademyLesson.isCapstone and AcademyLesson.reviewApproved
// - GlossaryTerm model for Academy-wide definitions
//
// When the live prisma/schema.prisma lock clears, append the full Academy
// schema plus this addendum and create one combined migration for the Academy
// foundation. Do not run a separate migration just for this addendum.
// ===========================================================================

export {};
