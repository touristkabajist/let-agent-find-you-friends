// ABOUTME: Cross-end LLM contract. The conversation engine model is a compile-time
// constant shared by the server provider and the UI status card; neither side may
// pick another model at runtime. The id must exist in the Host model catalog
// (host.llm.listModels) or generation fails with an upstream gateway error.

/**
 * The only model the workbench conversation engine is allowed to call.
 * `doubao-seed` is not provisioned in the current Host gateway (LLM_HTTP_503);
 * `doubao-seed-evolving` is the provisioned Doubao-family text model and was
 * verified live through host.llm.generateText.
 */
export const WORKBENCH_LLM_MODEL = 'doubao-seed-evolving';
