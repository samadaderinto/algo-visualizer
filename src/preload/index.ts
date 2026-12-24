import { contextBridge, ipcRenderer } from 'electron';
import type { Result } from '@shared/result';
import type {
  DryRunRequest,
  ExecutionTrace,
  LanguageCapability,
  SavedVisualization,
  SaveVisualizationInput,
} from '@shared/types';

export interface AlgoVisualizerApi {
  detectLanguages(): Promise<readonly LanguageCapability[]>;
  runDryRun(request: DryRunRequest): Promise<Result<ExecutionTrace>>;
  listVisualizations(): Promise<Result<readonly SavedVisualization[]>>;
  getVisualization(id: string): Promise<Result<SavedVisualization>>;
  saveVisualization(input: SaveVisualizationInput): Promise<Result<SavedVisualization>>;
  deleteVisualization(id: string): Promise<Result<void>>;
  exportFile(defaultName: string, content: string): Promise<Result<string>>;
}

const api: AlgoVisualizerApi = {
  detectLanguages: () => ipcRenderer.invoke('algo:detectLanguages'),
  runDryRun: (request) => ipcRenderer.invoke('algo:runDryRun', request),
  listVisualizations: () => ipcRenderer.invoke('algo:listVisualizations'),
  getVisualization: (id) => ipcRenderer.invoke('algo:getVisualization', id),
  saveVisualization: (input) => ipcRenderer.invoke('algo:saveVisualization', input),
  deleteVisualization: (id) => ipcRenderer.invoke('algo:deleteVisualization', id),
  exportFile: (defaultName, content) =>
    ipcRenderer.invoke('algo:exportFile', { defaultName, content }),
};

contextBridge.exposeInMainWorld('algoApi', api);
