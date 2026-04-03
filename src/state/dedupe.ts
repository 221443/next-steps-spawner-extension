import { createHash } from 'node:crypto';
import type { NextStepPayload, NextStepPayloadStep, StoredNextStep } from '../contracts/nextStep';

export function computeContentHash(payload: NextStepPayload, step: NextStepPayloadStep): string {
  const hash = createHash('sha256');
  hash.update(JSON.stringify({
    version: payload.version,
    sourceSessionId: payload.sourceSessionId,
    sourceAgent: payload.sourceAgent,
    generatedAt: payload.generatedAt,
    step
  }));
  return hash.digest('hex');
}

export function hasMeaningfulChange(existing: StoredNextStep, incomingHash: string): boolean {
  return existing.contentHash !== incomingHash;
}