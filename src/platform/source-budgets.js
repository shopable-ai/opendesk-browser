// Source-only budgets. These do not expand RPC values, page frames, params,
// results, capabilities or storage quotas. JSON envelopes are bounded separately
// because escaped source and authoring snapshots can duplicate executable text.
export const CONTROLLER_SOURCE_LIMIT = 2 * 1024 * 1024;
export const CONTROLLER_AUTHORING_LIMIT = 4 * 1024 * 1024;
export const TASK_PACKAGE_LIMIT = 4 * 1024 * 1024;
export const CONTROLLER_DRAFT_LIMIT = 12 * 1024 * 1024;

// Tracked Page ESM inputs include comments and modules the compiler may drop.
export const PAGE_PROJECT_AUTHORING_LIMIT = 144 * 1024;
// Plain Page executable UTF-8 bytes shared by draft validation and execution.
export const PAGE_SOURCE_LIMIT = 128 * 1024;
