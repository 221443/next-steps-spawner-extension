export type IngestMode = 'sidecar-file' | 'transcript-json-block';
export type LaunchAdapterId = 'clipboardFallback' | 'promptFile' | 'experimentalCommand';
export type NextStepStatus = 'pending' | 'launched' | 'completed' | 'dismissed' | 'failed';

export interface NextStepPayloadStep {
  id: string;
  title: string;
  agent: string;
  prompt: string;
  send: boolean;
  priority: number;
  tags: string[];
  files: string[];
  planFile?: string;
  model?: string;
  repeatHint?: string;
}

export interface NextStepPayload {
  version: number;
  sourceSessionId: string;
  sourceAgent: string;
  generatedAt: string;
  steps: NextStepPayloadStep[];
}

export interface RepeatCycleEntry {
  iteration: number;
  timestamp: string;
  llmVendor: string;
  llmFamily: string;
  llmModel: string;
  summary: string;
}

export interface StoredNextStep extends NextStepPayloadStep {
  key: string;
  version: number;
  sourceSessionId: string;
  sourceAgent: string;
  generatedAt: string;
  sourceMode: IngestMode;
  sourcePath: string;
  status: NextStepStatus;
  launchCount: number;
  iterationCount: number;
  createdAt: string;
  updatedAt: string;
  lastLaunchedAt?: string;
  lastLaunchPrompt?: string;
  lastError?: string;
  repeatHistory: RepeatCycleEntry[];
  contentHash: string;
}

export interface IngestMetadata {
  sourceMode: IngestMode;
  sourcePath: string;
}

export interface StoreSummary {
  pending: number;
  launched: number;
  completed: number;
  dismissed: number;
  failed: number;
  total: number;
}