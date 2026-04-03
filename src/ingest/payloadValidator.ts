import { NEXT_STEP_ITEM_KEYS, NEXT_STEP_SCHEMA_VERSION, NEXT_STEP_TOP_LEVEL_KEYS, MAX_PROMPT_LENGTH, MAX_STEPS } from '../contracts/schema';
import type { NextStepPayload, NextStepPayloadStep } from '../contracts/nextStep';
import { ValidationError } from '../util/errors';

function assertRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(`${label} must be an object.`);
  }

  return value as Record<string, unknown>;
}

function assertAllowedKeys(record: Record<string, unknown>, allowedKeys: readonly string[], label: string): void {
  for (const key of Object.keys(record)) {
    if (!allowedKeys.includes(key)) {
      throw new ValidationError(`${label} contains unsupported property: ${key}`);
    }
  }
}

function assertNonBlankString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${label} must be a non-empty string.`);
  }

  return value.trim();
}

function asOptionalString(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return assertNonBlankString(value, label);
}

function asStringArray(value: unknown, label: string): string[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new ValidationError(`${label} must be an array of strings.`);
  }

  return value.map((entry, index) => assertNonBlankString(entry, `${label}[${index}]`));
}

function asBoolean(value: unknown, label: string, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== 'boolean') {
    throw new ValidationError(`${label} must be a boolean.`);
  }

  return value;
}

function asInteger(value: unknown, label: string, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }

  if (!Number.isInteger(value)) {
    throw new ValidationError(`${label} must be an integer.`);
  }

  return value as number;
}

function validateGeneratedAt(value: unknown): string {
  const generatedAt = assertNonBlankString(value, 'generatedAt');
  if (Number.isNaN(Date.parse(generatedAt))) {
    throw new ValidationError('generatedAt must be a valid ISO timestamp.');
  }

  return generatedAt;
}

function validateStep(stepValue: unknown, index: number): NextStepPayloadStep {
  const step = assertRecord(stepValue, `steps[${index}]`);
  assertAllowedKeys(step, NEXT_STEP_ITEM_KEYS, `steps[${index}]`);

  const prompt = assertNonBlankString(step.prompt, `steps[${index}].prompt`);
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new ValidationError(`steps[${index}].prompt exceeds the ${MAX_PROMPT_LENGTH} character limit.`);
  }

  return {
    id: assertNonBlankString(step.id, `steps[${index}].id`),
    title: assertNonBlankString(step.title, `steps[${index}].title`),
    agent: assertNonBlankString(step.agent, `steps[${index}].agent`),
    prompt,
    send: asBoolean(step.send, `steps[${index}].send`, true),
    priority: asInteger(step.priority, `steps[${index}].priority`, index + 1),
    tags: asStringArray(step.tags, `steps[${index}].tags`),
    files: asStringArray(step.files, `steps[${index}].files`),
    planFile: asOptionalString(step.planFile, `steps[${index}].planFile`),
    model: asOptionalString(step.model, `steps[${index}].model`),
    repeatHint: asOptionalString(step.repeatHint, `steps[${index}].repeatHint`)
  };
}

export function validatePayload(payloadValue: unknown): NextStepPayload {
  const payload = assertRecord(payloadValue, 'payload');
  assertAllowedKeys(payload, NEXT_STEP_TOP_LEVEL_KEYS, 'payload');

  if (payload.version !== NEXT_STEP_SCHEMA_VERSION) {
    throw new ValidationError(`Unsupported schema version: ${String(payload.version)}`);
  }

  if (!Array.isArray(payload.steps) || payload.steps.length === 0) {
    throw new ValidationError('steps must be a non-empty array.');
  }

  if (payload.steps.length > MAX_STEPS) {
    throw new ValidationError(`steps exceeds the ${MAX_STEPS} item limit.`);
  }

  const steps = payload.steps.map((step, index) => validateStep(step, index));
  const duplicates = new Set<string>();
  const seen = new Set<string>();

  for (const step of steps) {
    if (seen.has(step.id)) {
      duplicates.add(step.id);
    }
    seen.add(step.id);
  }

  if (duplicates.size > 0) {
    throw new ValidationError(`Duplicate step ids are not allowed: ${[...duplicates].join(', ')}`);
  }

  return {
    version: NEXT_STEP_SCHEMA_VERSION,
    sourceSessionId: assertNonBlankString(payload.sourceSessionId, 'sourceSessionId'),
    sourceAgent: assertNonBlankString(payload.sourceAgent, 'sourceAgent'),
    generatedAt: validateGeneratedAt(payload.generatedAt),
    steps
  };
}