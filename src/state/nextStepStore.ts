import type {
  IngestMetadata,
  NextStepPayload,
  NextStepStatus,
  RepeatCycleEntry,
  StoredNextStep,
  StoreSummary
} from '../contracts/nextStep';
import { computeContentHash, hasMeaningfulChange } from './dedupe';
import { canTransition } from './stateMachine';
import { ValidationError } from '../util/errors';
import { nowIso } from '../util/time';

const STORAGE_KEY = 'nextStepSpawner.records';

export interface MementoLike {
  get<T>(key: string, defaultValue: T): T;
  update(key: string, value: unknown): Thenable<void> | Promise<void>;
}

export interface IngestResult {
  upserted: number;
  unchanged: number;
  total: number;
}

type ChangeListener = () => void;

const STATUS_ORDER: NextStepStatus[] = ['pending', 'failed', 'launched', 'completed', 'dismissed'];

function compareSteps(left: StoredNextStep, right: StoredNextStep): number {
  const leftStatus = STATUS_ORDER.indexOf(left.status);
  const rightStatus = STATUS_ORDER.indexOf(right.status);

  if (leftStatus !== rightStatus) {
    return leftStatus - rightStatus;
  }

  if (left.priority !== right.priority) {
    return left.priority - right.priority;
  }

  return left.title.localeCompare(right.title);
}

export class NextStepStore {
  private records: StoredNextStep[];

  private readonly listeners = new Set<ChangeListener>();

  public constructor(private readonly memento: MementoLike) {
    this.records = [...memento.get<StoredNextStep[]>(STORAGE_KEY, [])].sort(compareSteps);
  }

  public onDidChange(listener: ChangeListener): { dispose(): void } {
    this.listeners.add(listener);
    return {
      dispose: () => {
        this.listeners.delete(listener);
      }
    };
  }

  public list(options?: { includeDismissed?: boolean }): StoredNextStep[] {
    const includeDismissed = options?.includeDismissed ?? false;
    return this.records
      .filter((record) => includeDismissed || record.status !== 'dismissed')
      .slice()
      .sort(compareSteps);
  }

  public getById(id: string): StoredNextStep | undefined {
    return this.records.find((record) => record.id === id);
  }

  public summary(): StoreSummary {
    return this.records.reduce<StoreSummary>(
      (summary, record) => {
        summary[record.status] += 1;
        summary.total += 1;
        return summary;
      },
      {
        pending: 0,
        launched: 0,
        completed: 0,
        dismissed: 0,
        failed: 0,
        total: 0
      }
    );
  }

  public async ingest(payload: NextStepPayload, metadata: IngestMetadata): Promise<IngestResult> {
    const byId = new Map(this.records.map((record) => [record.id, record]));
    let upserted = 0;
    let unchanged = 0;

    for (const step of payload.steps) {
      const incomingHash = computeContentHash(payload, step);
      const existing = byId.get(step.id);

      if (!existing) {
        const timestamp = nowIso();
        byId.set(step.id, {
          ...step,
          key: step.id,
          version: payload.version,
          sourceSessionId: payload.sourceSessionId,
          sourceAgent: payload.sourceAgent,
          generatedAt: payload.generatedAt,
          sourceMode: metadata.sourceMode,
          sourcePath: metadata.sourcePath,
          status: 'pending',
          launchCount: 0,
          iterationCount: 0,
          createdAt: timestamp,
          updatedAt: timestamp,
          repeatHistory: [],
          contentHash: incomingHash
        });
        upserted += 1;
        continue;
      }

      if (!hasMeaningfulChange(existing, incomingHash)) {
        unchanged += 1;
        continue;
      }

      byId.set(step.id, {
        ...existing,
        ...step,
        version: payload.version,
        sourceSessionId: payload.sourceSessionId,
        sourceAgent: payload.sourceAgent,
        generatedAt: payload.generatedAt,
        sourceMode: metadata.sourceMode,
        sourcePath: metadata.sourcePath,
        updatedAt: nowIso(),
        contentHash: incomingHash,
        status: existing.status === 'failed' ? 'pending' : existing.status,
        lastError: existing.status === 'failed' ? undefined : existing.lastError
      });
      upserted += 1;
    }

    this.records = [...byId.values()].sort(compareSteps);
    await this.persist();
    this.emitDidChange();

    return {
      upserted,
      unchanged,
      total: this.records.length
    };
  }

  public async updateStatus(
    id: string,
    status: NextStepStatus,
    options?: { error?: string; launchPrompt?: string; incrementLaunch?: boolean }
  ): Promise<StoredNextStep> {
    const record = this.getById(id);
    if (!record) {
      throw new ValidationError(`Unknown next step: ${id}`);
    }

    if (!canTransition(record.status, status)) {
      throw new ValidationError(`Invalid state transition from ${record.status} to ${status}`);
    }

    const updatedRecord: StoredNextStep = {
      ...record,
      status,
      updatedAt: nowIso(),
      lastError: options?.error,
      lastLaunchPrompt: options?.launchPrompt ?? record.lastLaunchPrompt,
      launchCount: options?.incrementLaunch ? record.launchCount + 1 : record.launchCount,
      lastLaunchedAt: options?.incrementLaunch ? nowIso() : record.lastLaunchedAt
    };

    this.records = this.records.map((candidate) => (candidate.id === id ? updatedRecord : candidate)).sort(compareSteps);
    await this.persist();
    this.emitDidChange();
    return updatedRecord;
  }

  public async appendRepeatHistory(id: string, entries: RepeatCycleEntry[]): Promise<StoredNextStep> {
    const record = this.getById(id);
    if (!record) {
      throw new ValidationError(`Unknown next step: ${id}`);
    }

    const updatedRecord: StoredNextStep = {
      ...record,
      iterationCount: record.iterationCount + entries.length,
      repeatHistory: [...record.repeatHistory, ...entries],
      updatedAt: nowIso()
    };

    this.records = this.records.map((candidate) => (candidate.id === id ? updatedRecord : candidate)).sort(compareSteps);
    await this.persist();
    this.emitDidChange();
    return updatedRecord;
  }

  public async clearCompleted(): Promise<number> {
    const before = this.records.length;
    this.records = this.records.filter((record) => record.status !== 'completed');
    const removed = before - this.records.length;

    if (removed > 0) {
      await this.persist();
      this.emitDidChange();
    }

    return removed;
  }

  private async persist(): Promise<void> {
    await this.memento.update(STORAGE_KEY, this.records);
  }

  private emitDidChange(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}