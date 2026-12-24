import type { AlgoVisualizerApi } from '../preload/index';

declare global {
  interface Window {
    readonly algoApi: AlgoVisualizerApi;
  }
}

export {};
