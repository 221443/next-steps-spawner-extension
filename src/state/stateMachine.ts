import type { NextStepStatus } from '../contracts/nextStep';

const ALLOWED_TRANSITIONS: Record<NextStepStatus, NextStepStatus[]> = {
  pending: ['pending', 'launched', 'completed', 'dismissed', 'failed'],
  launched: ['launched', 'completed', 'dismissed', 'failed'],
  completed: ['completed'],
  dismissed: ['dismissed'],
  failed: ['failed', 'pending', 'launched', 'dismissed', 'completed']
};

export function canTransition(fromStatus: NextStepStatus, toStatus: NextStepStatus): boolean {
  return ALLOWED_TRANSITIONS[fromStatus].includes(toStatus);
}