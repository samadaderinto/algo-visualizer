import { dialog, ipcMain } from 'electron';
import fs from 'node:fs/promises';
import { err, makeError, ok, type Result } from '@shared/result';
import type {
  DryRunRequest,
  ExecutionTrace,
  LanguageCapability,
  SavedVisualization,
  SaveVisualizationInput,
} from '@shared/types';
import { detectAllCapabilities, executeDryRun } from './runners/registry';
import type { VisualizationRepository } from './storage';

export function registerIpcHandlers(repo: VisualizationRepository): void {
  ipcMain.handle(
    'algo:detectLanguages',
    async (): Promise<readonly LanguageCapability[]> => {
      return detectAllCapabilities();
    },
  );

  ipcMain.handle(
    'algo:runDryRun',
    async (_event, request: DryRunRequest): Promise<Result<ExecutionTrace>> => {
      try {
        return await executeDryRun(request);
      } catch (e: unknown) {
        const msg: string = e instanceof Error ? e.message : String(e);
        return err(makeError('IPC_ERROR', 'Dry-run execution failed unexpectedly.', msg));
      }
    },
  );

  ipcMain.handle(
    'algo:listVisualizations',
    async (): Promise<Result<readonly SavedVisualization[]>> => {
      return repo.list();
    },
  );

  ipcMain.handle(
    'algo:getVisualization',
    async (_event, id: string): Promise<Result<SavedVisualization>> => {
      return repo.getById(id);
    },
  );

  ipcMain.handle(
    'algo:saveVisualization',
    async (_event, input: SaveVisualizationInput): Promise<Result<SavedVisualization>> => {
      return repo.save(input);
    },
  );

  ipcMain.handle(
    'algo:deleteVisualization',
    async (_event, id: string): Promise<Result<void>> => {
      return repo.remove(id);
    },
  );

  ipcMain.handle(
    'algo:exportFile',
    async (
      _event,
      params: { readonly defaultName: string; readonly content: string },
    ): Promise<Result<string>> => {
      try {
        const res = await dialog.showSaveDialog({
          defaultPath: params.defaultName,
        });
        if (res.canceled || res.filePath === undefined) {
          return err(makeError('INVALID_INPUT', 'Export canceled.'));
        }
        await fs.writeFile(res.filePath, params.content, 'utf-8');
        return ok(res.filePath);
      } catch (e: unknown) {
        const msg: string = e instanceof Error ? e.message : String(e);
        return err(makeError('STORAGE_WRITE_ERROR', 'Failed to export file.', msg));
      }
    },
  );
}
