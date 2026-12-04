// ABOUTME: Cross-end LLM contract. The conversation engine model and the start-rate
// limit are shared by the server provider, the simulation gate and the UI settings
// card. The default model id must exist in the Host model catalog
// (host.llm.listModels) or generation fails with an upstream gateway error.

/** Settings key for the user-selected model (falls back to WORKBENCH_LLM_MODEL). */
export const SETTING_LLM_MODEL = 'llm_model';

/** Settings key for the conversation start frequency, stored in minutes per start. */
export const SETTING_LLM_START_INTERVAL_MINUTES = 'llm_start_interval_minutes';

/**
 * The default model the workbench conversation engine calls. The plain
 * `doubao-seed` id is not provisioned in the current Host gateway (LLM_HTTP_503);
 * `doubao-seed-evolving` is the provisioned Doubao-family text model and was
 * verified live through host.llm.generateText.
 */
export const WORKBENCH_LLM_MODEL = 'doubao-seed-evolving';

/** Initial frequency shown in the UI and used before the user changes it. */
export const DEFAULT_START_INTERVAL_MINUTES = 5;

/**
 * Smallest allowed interval in minutes per start. Frequencies higher than
 * 1 minute/time (sub-minute or non-integer values) are rejected.
 */
export const MIN_START_INTERVAL_MINUTES = 1;

/** Upper bound: one full day between conversation starts. Integer minutes only. */
export const MAX_START_INTERVAL_MINUTES = 1440;
