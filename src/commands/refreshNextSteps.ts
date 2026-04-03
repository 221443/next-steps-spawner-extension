import { IngestController } from '../ingest/ingestController';

export function createRefreshNextStepsCommand(controller: IngestController): () => Promise<void> {
  return async () => {
    await controller.refresh(true);
  };
}