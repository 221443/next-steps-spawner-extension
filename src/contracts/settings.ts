import type { IngestMode, LaunchAdapterId } from './nextStep';

export interface LlmMetadataSettings {
  vendor: string;
  family: string;
  model: string;
}

export interface RepeatCycleSettings {
  enabled: boolean;
  maxIterations: number;
}

export interface LaunchSettings {
  adapter: LaunchAdapterId;
  autoMarkLaunched: boolean;
  enableExperimentalCommand: boolean;
  experimentalCommandId: string;
}

export interface IngestSettings {
  mode: IngestMode;
  path: string;
}

export interface DebugSettings {
  enableOutputChannel: boolean;
}

export interface ExtensionSettings {
  ingest: IngestSettings;
  launch: LaunchSettings;
  repeatCycle: RepeatCycleSettings;
  llm: LlmMetadataSettings;
  debug: DebugSettings;
}