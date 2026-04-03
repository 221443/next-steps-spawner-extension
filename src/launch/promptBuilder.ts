import type { LlmMetadataSettings } from '../contracts/settings';
import type { RepeatCycleEntry, StoredNextStep } from '../contracts/nextStep';
import { nowIso } from '../util/time';

export function buildLaunchPrompt(step: StoredNextStep, llm: LlmMetadataSettings): string {
  const lines = [
    "Continue from the previous workflow's approved next step.",
    '',
    'Task:',
    step.title,
    '',
    'Execution requirements:',
    step.prompt,
    '',
    'Context:',
    `- Source session: ${step.sourceSessionId}`,
    `- Source agent: ${step.sourceAgent}`,
    `- Selected agent: ${step.agent}`,
    `- Extension LLM metadata: ${llm.vendor} / ${llm.family} / ${llm.model}`
  ];

  if (step.tags.length > 0) {
    lines.push(`- Tags: ${step.tags.join(', ')}`);
  }

  if (step.files.length > 0) {
    lines.push(`- File scope hints: ${step.files.join(', ')}`);
  }

  if (step.planFile) {
    lines.push(`- Plan file: ${step.planFile}`);
  }

  lines.push(
    '',
    'Repository instructions:',
    "- Follow the repository's existing Copilot instructions and workflow conventions.",
    '- Use additive changes where possible.',
    '- Validate the changed scope before marking the step complete.'
  );

  return lines.join('\n');
}

export function buildRepeatCycleEntries(
  step: StoredNextStep,
  llm: LlmMetadataSettings,
  requestedIterations: number
): RepeatCycleEntry[] {
  return Array.from({ length: requestedIterations }, (_, index) => ({
    iteration: step.iterationCount + index + 1,
    timestamp: nowIso(),
    llmVendor: llm.vendor,
    llmFamily: llm.family,
    llmModel: llm.model,
    summary: `Refined prompt metadata for ${step.id} during repeat-cycle iteration ${step.iterationCount + index + 1}.`
  }));
}