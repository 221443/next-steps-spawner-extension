import type { ExtensionSettings } from '../contracts/settings';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  ingest: {
    mode: 'sidecar-file',
    path: '.next-step-spawner/latest.json'
  },
  launch: {
    adapter: 'clipboardFallback',
    autoMarkLaunched: true,
    enableExperimentalCommand: false,
    experimentalCommandId: ''
  },
  repeatCycle: {
    enabled: true,
    maxIterations: 1
  },
  llm: {
    vendor: 'copilot',
    family: 'gpt-5.4',
    model: 'GPT-5.4'
  },
  debug: {
    enableOutputChannel: true
  }
};