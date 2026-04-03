import * as vscode from 'vscode';
import type { ExtensionSettings } from '../contracts/settings';
import { DEFAULT_SETTINGS } from './defaults';

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function clampInteger(value: unknown, fallback: number, minimum: number, maximum: number): number {
  if (!Number.isInteger(value)) {
    return fallback;
  }

  return Math.min(maximum, Math.max(minimum, value as number));
}

export function normalizeSettings(raw: Record<string, unknown>): ExtensionSettings {
  return {
    ingest: {
      mode: raw['ingest.mode'] === 'transcript-json-block' ? 'transcript-json-block' : DEFAULT_SETTINGS.ingest.mode,
      path: asString(raw['ingest.path'], DEFAULT_SETTINGS.ingest.path)
    },
    launch: {
      adapter:
        raw['launch.adapter'] === 'promptFile' || raw['launch.adapter'] === 'experimentalCommand'
          ? raw['launch.adapter']
          : DEFAULT_SETTINGS.launch.adapter,
      autoMarkLaunched: asBoolean(raw['launch.autoMarkLaunched'], DEFAULT_SETTINGS.launch.autoMarkLaunched),
      enableExperimentalCommand: asBoolean(
        raw['launch.enableExperimentalCommand'],
        DEFAULT_SETTINGS.launch.enableExperimentalCommand
      ),
      experimentalCommandId: asString(
        raw['launch.experimentalCommandId'],
        DEFAULT_SETTINGS.launch.experimentalCommandId
      )
    },
    repeatCycle: {
      enabled: asBoolean(raw['repeatCycle.enabled'], DEFAULT_SETTINGS.repeatCycle.enabled),
      maxIterations: clampInteger(
        raw['repeatCycle.maxIterations'],
        DEFAULT_SETTINGS.repeatCycle.maxIterations,
        0,
        10
      )
    },
    llm: {
      vendor: asString(raw['llm.vendor'], DEFAULT_SETTINGS.llm.vendor),
      family: asString(raw['llm.family'], DEFAULT_SETTINGS.llm.family),
      model: asString(raw['llm.model'], DEFAULT_SETTINGS.llm.model)
    },
    debug: {
      enableOutputChannel: asBoolean(raw['debug.enableOutputChannel'], DEFAULT_SETTINGS.debug.enableOutputChannel)
    }
  };
}

export function readSettings(workspaceFolder?: vscode.WorkspaceFolder): ExtensionSettings {
  const config = vscode.workspace.getConfiguration('nextStepSpawner', workspaceFolder?.uri);
  return normalizeSettings({
    'ingest.mode': config.get('ingest.mode'),
    'ingest.path': config.get('ingest.path'),
    'launch.adapter': config.get('launch.adapter'),
    'launch.autoMarkLaunched': config.get('launch.autoMarkLaunched'),
    'launch.enableExperimentalCommand': config.get('launch.enableExperimentalCommand'),
    'launch.experimentalCommandId': config.get('launch.experimentalCommandId'),
    'repeatCycle.enabled': config.get('repeatCycle.enabled'),
    'repeatCycle.maxIterations': config.get('repeatCycle.maxIterations'),
    'llm.vendor': config.get('llm.vendor'),
    'llm.family': config.get('llm.family'),
    'llm.model': config.get('llm.model'),
    'debug.enableOutputChannel': config.get('debug.enableOutputChannel')
  });
}