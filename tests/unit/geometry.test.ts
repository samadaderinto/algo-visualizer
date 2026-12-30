import { expect, it } from 'vitest';
import { cameraTransition, defaultSeries, extent, geometryFrame, initialCamera } from '@shared/geometry';
import { geometryPreset } from '@shared/geometryPresets';
import type { AlgorithmPreset, TraceStep } from '@shared/types';

it('detects numeric pairs without guessing at graph edges or intervals', (): void => {
  const step: TraceStep = geometryPreset('closest').trace.steps[0]!;
  const frame = geometryFrame({...step, locals:{ edges:'[[1,2]]', pts:'[[-1.5,0],[2,3]]', ragged:'[[0],[2,3]]', broken:'[[0,', invalid:'[["1",3]]' }});
  expect([...frame.sets.keys()]).toEqual(['edges','pts']);
  expect(defaultSeries([...frame.sets.keys()],false)).toBe('pts');
  expect(defaultSeries(['edges','intervals'],false)).toBe('');
  expect(defaultSeries(['samples'],true)).toBe('samples');
  expect(extent([frame],'pts')).toBe(3);
});

it('preserves the coordinate under the zoom anchor after a pan', (): void => {
  const moved = cameraTransition(initialCamera,{type:'pan',dx:12,dy:-20});
  const next = cameraTransition(moved,{type:'zoom',factor:2,anchor:[100,70]});
  expect((100-next.x)/next.zoom).toBe(100-moved.x);
  expect((70-next.y)/next.zoom).toBe(70-moved.y);
  expect(cameraTransition(next,{type:'fit'})).toEqual(initialCamera);
});

it('tracks the cutoff and builds the boundary without interior points', (): void => {
  const closest: AlgorithmPreset = geometryPreset('closest');
  expect(JSON.parse(closest.trace.returnValue)).toEqual([[1,-1],[-1,1],[2,0]]);
  expect(geometryFrame(closest.trace.steps.at(-1)!).radius).toBe(2);
  const hull: AlgorithmPreset = geometryPreset('hull');
  expect(JSON.parse(hull.trace.returnValue)).toEqual([[-4,2],[-2,-3],[4,-2],[3,4]]);
  for (const preset of [closest,hull]) {
    for (const step of preset.trace.steps) expect(preset.codeSnippet.split('\n')[step.line-1]?.trim()).toBeTruthy();
  }
});
