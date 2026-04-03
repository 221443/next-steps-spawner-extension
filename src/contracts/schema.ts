export const NEXT_STEP_SCHEMA_VERSION = 1;
export const MAX_STEPS = 10;
export const MAX_PROMPT_LENGTH = 8000;

export const NEXT_STEP_TOP_LEVEL_KEYS = [
  'version',
  'sourceSessionId',
  'sourceAgent',
  'generatedAt',
  'steps'
] as const;

export const NEXT_STEP_ITEM_KEYS = [
  'id',
  'title',
  'agent',
  'prompt',
  'send',
  'priority',
  'tags',
  'files',
  'planFile',
  'model',
  'repeatHint'
] as const;