import { ValidationError } from '../util/errors';

const NEXT_STEPS_BLOCK_PATTERN = /```next-steps-json\s*([\s\S]*?)```/i;

export function extractNextStepsJsonBlock(text: string): string {
  const match = NEXT_STEPS_BLOCK_PATTERN.exec(text);
  if (!match) {
    throw new ValidationError('Transcript does not contain a next-steps-json fenced block.');
  }

  const block = match[1]?.trim();
  if (!block) {
    throw new ValidationError('The next-steps-json fenced block is empty.');
  }

  return block;
}

export function parseTranscriptPayload(text: string): unknown {
  const block = extractNextStepsJsonBlock(text);

  try {
    return JSON.parse(block) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown JSON parse failure';
    throw new ValidationError('The next-steps-json fenced block is not valid JSON.', message);
  }
}