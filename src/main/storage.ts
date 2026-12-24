import { normalizeProblemUrl, PROBLEM_PLATFORMS } from '@shared/problemReference';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { err, makeError, ok, type Result } from '@shared/result';
import type { SavedVisualization, SaveVisualizationInput } from '@shared/types';

export interface VisualizationRepository {
  list(): Promise<Result<readonly SavedVisualization[]>>;
  getById(id: string): Promise<Result<SavedVisualization>>;
  save(input: SaveVisualizationInput): Promise<Result<SavedVisualization>>;
  remove(id: string): Promise<Result<void>>;
}

function isTestCase(raw: unknown): boolean {
  return typeof raw === 'object' && raw !== null &&
    'id' in raw && typeof raw.id === 'string' && 'input' in raw && typeof raw.input === 'string';
}

function isSavedVisualization(raw: unknown): raw is SavedVisualization {
  if (typeof raw !== 'object' || raw === null) return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj['id'] === 'string' &&
    typeof obj['title'] === 'string' &&
    typeof obj['language'] === 'string' &&
    typeof obj['code'] === 'string' &&
    typeof obj['testCaseInput'] === 'string' &&
    typeof obj['problemRef'] === 'string' &&
    typeof obj['constraints'] === 'string' &&
    typeof obj['notes'] === 'string' &&
    (obj['testCases'] === undefined || (Array.isArray(obj['testCases']) && obj['testCases'].every(isTestCase))) &&
    (obj['conditions'] === undefined || (Array.isArray(obj['conditions']) &&
      obj['conditions'].every((condition: unknown): boolean => typeof condition === 'string'))) &&
    typeof obj['createdAt'] === 'string' &&
    typeof obj['updatedAt'] === 'string'
  );
}

export function createFileVisualizationRepository(
  storageDir: string,
): VisualizationRepository {
  async function ensureDir(): Promise<Result<void>> {
    try {
      await fs.mkdir(storageDir, { recursive: true });
      return ok(undefined);
    } catch (e: unknown) {
      const msg: string = e instanceof Error ? e.message : String(e);
      return err(
        makeError('STORAGE_WRITE_ERROR', 'Failed to initialize local storage directory.', msg),
      );
    }
  }

  async function filePathFor(id: string): Promise<string> {
    const hashed: string = path.join(storageDir, '~' + crypto.createHash('sha256').update(id).digest('hex') + '.json');
    // Older releases stored records under a stripped ID. Only reuse that file for its owner.
    const legacy: string = path.join(storageDir, id.replace(/[^a-zA-Z0-9_-]/g, '') + '.json');
    try {
      const record: unknown = JSON.parse(await fs.readFile(legacy, 'utf8'));
      if (isSavedVisualization(record) && record.id === id) return legacy;
    } catch (error: unknown) {
      if (!(error instanceof SyntaxError || (error instanceof Error && 'code' in error && error.code === 'ENOENT'))) throw error;
    }
    return hashed;
  }

  return {
    async list(): Promise<Result<readonly SavedVisualization[]>> {
      const dirReady = await ensureDir();
      if (!dirReady.ok) return dirReady;

      try {
        const entries: string[] = await fs.readdir(storageDir);
        const items: SavedVisualization[] = [];

        for (const file of entries) {
          if (!file.endsWith('.json')) continue;
          try {
            const rawText: string = await fs.readFile(path.join(storageDir, file), 'utf-8');
            const parsed: unknown = JSON.parse(rawText);
            if (isSavedVisualization(parsed)) items.push(parsed);
            else console.warn(`Skipping invalid visualization record "${file}".`);
          } catch (error: unknown) {
            if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
              console.warn(`Could not read visualization record "${file}".`, error);
            }
          }
        }

        items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return ok(items);
      } catch (e: unknown) {
        const msg: string = e instanceof Error ? e.message : String(e);
        return err(
          makeError('STORAGE_READ_ERROR', 'Failed to read saved visualizations.', msg),
        );
      }
    },

    async getById(id: string): Promise<Result<SavedVisualization>> {
      try {
        const target: string = await filePathFor(id);
        const rawText: string = await fs.readFile(target, 'utf-8');
        const parsed: unknown = JSON.parse(rawText);
        if (!isSavedVisualization(parsed)) {
          return err(
            makeError('STORAGE_READ_ERROR', `Saved visualization "${id}" has invalid schema.`),
          );
        }
        return ok(parsed);
      } catch (e: unknown) {
        const msg: string = e instanceof Error ? e.message : String(e);
        return err(
          makeError('NOT_FOUND', `Saved visualization "${id}" could not be loaded.`, msg),
        );
      }
    },

    async save(input: SaveVisualizationInput): Promise<Result<SavedVisualization>> {
      if (input.title.trim().length === 0) {
        return err(makeError('INVALID_INPUT', 'Visualization title cannot be empty.'));
      }

      const platform: string = input.problemPlatform?.trim() ?? '';
      if (platform && !PROBLEM_PLATFORMS.includes(platform)) {
        return err(makeError('INVALID_INPUT', 'Select a question platform from the list.'));
      }
      const rawUrl: string = input.problemUrl?.trim() ?? '';
      const url: string | null = rawUrl ? normalizeProblemUrl(rawUrl) : null;
      if (rawUrl && !url) {
        return err(makeError('INVALID_INPUT', 'Enter a question URL starting with https:// or http://.'));
      }

      const dirReady = await ensureDir();
      if (!dirReady.ok) return dirReady;

      const nowIso: string = new Date().toISOString();
      const id: string =
        input.id !== undefined && input.id.trim().length > 0
          ? input.id.trim()
          : crypto.randomUUID();

      let createdAt: string = nowIso;
      if (input.id !== undefined) {
        const existing = await this.getById(id);
        if (existing.ok) {
          createdAt = existing.value.createdAt;
        }
      }

      const record: SavedVisualization = {
        id,
        title: input.title.trim(),
        problemRef: input.problemRef.trim(),
        ...(platform ? { problemPlatform: platform } : {}),
        ...(url ? { problemUrl: url } : {}),
        language: input.language,
        code: input.code,
        testCaseInput: input.testCaseInput,
        ...(input.testCases !== undefined ? { testCases: input.testCases } : {}),
        ...(input.activeTestCaseId !== undefined
          ? { activeTestCaseId: input.activeTestCaseId }
          : {}),
        constraints: input.constraints,
        ...(input.conditions !== undefined ? { conditions: input.conditions } : {}),
        ...(input.structureHint !== undefined ? { structureHint: input.structureHint } : {}),
        notes: input.notes,
        trace: input.trace,
        createdAt,
        updatedAt: nowIso,
      };

      let temporary: string | undefined;
      try {
        const destination: string = await filePathFor(id);
        temporary = `${destination}.${crypto.randomUUID()}.tmp`;
        await fs.writeFile(temporary, JSON.stringify(record, null, 2), { encoding: 'utf-8', flag: 'wx' });
        await fs.rename(temporary, destination);
        return ok(record);
      } catch (e: unknown) {
        if (temporary) await fs.rm(temporary, { force: true }).catch((cleanupError: unknown): void => {
          console.warn('Could not remove a temporary visualization file.', cleanupError);
        });
        const msg: string = e instanceof Error ? e.message : String(e);
        return err(
          makeError('STORAGE_WRITE_ERROR', 'Failed to save visualization to disk.', msg),
        );
      }
    },

    async remove(id: string): Promise<Result<void>> {
      try {
        await fs.unlink(await filePathFor(id));
        return ok(undefined);
      } catch (e: unknown) {
        const msg: string = e instanceof Error ? e.message : String(e);
        return err(
          makeError('STORAGE_WRITE_ERROR', `Failed to delete visualization "${id}".`, msg),
        );
      }
    },
  };
}
