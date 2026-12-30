import type { TraceStep } from './types';

export type Point = readonly [number, number];
export type Series = readonly Point[];
export type Shape = 'points' | 'path' | 'polygon' | 'rays' | 'circles';
export interface GeometryFrame {
  readonly sets: ReadonlyMap<string, Series>;
  readonly active: Point | undefined;
  readonly center: Point;
  readonly radius: number | undefined;
  readonly index: number | undefined;
}

function point(value: unknown): value is Point {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
}

export function geometryFrame(step: TraceStep): GeometryFrame {
  const sets: Map<string, Series> = new Map();
  const singles: Map<string, Point> = new Map();
  for (const structure of step.structures) {
    if (structure.kind === 'matrix' && structure.rows.length && structure.rows.every(point)) {
      sets.set(structure.name, structure.rows);
    }
  }
  for (const [name, raw] of Object.entries(step.locals)) {
    if (sets.has(name) || !raw.startsWith('[')) continue;
    let value: unknown;
    try { value = JSON.parse(raw); } catch { continue; } // Some runners truncate display strings.
    if (point(value)) singles.set(name, value);
    else if (Array.isArray(value) && value.length && value.every(point)) sets.set(name, value);
  }
  const { x, y, i, radius, r } = step.locals;
  const xy: Point = [Number(x), Number(y)];
  if (!sets.size && singles.size && [...singles.keys()].some((key: string): boolean => /^(point|center|current|p[0-9]*)$/i.test(key))) {
    sets.set('points', [...singles.values()]);
  } else if (!sets.size && point(xy)) sets.set('points',[xy]);
  const size: number = Number(radius ?? r);
  return {
    sets, center: singles.get('center') ?? [0, 0],
    active: singles.get('current') ?? singles.get('point') ?? singles.get('p') ?? (point(xy) ? xy : undefined),
    index: Number.isInteger(Number(i)) ? Number(i) : undefined,
    radius: Number.isFinite(size) && size >= 0 && (radius !== undefined || singles.has('center')) ? size : undefined,
  };
}

export function defaultSeries(names: readonly string[], geometry: boolean): string {
  return names.find((name: string): boolean => /^(points?|pts|coords|coordinates|vertices|locations)$/i.test(name))
    ?? names.find((name: string): boolean => /^(hull|polygon|path)$/i.test(name))
    ?? (geometry ? names[0] : undefined) ?? '';
}

export function extent(frames: readonly GeometryFrame[], name: string): number {
  let limit: number = 0;
  for (const frame of frames) {
    for (const [x,y] of frame.sets.get(name) ?? []) limit = Math.max(limit, Math.abs(x), Math.abs(y));
    for (const p of [frame.center, frame.active]) {
      if (p) limit = Math.max(limit, Math.abs(p[0]), Math.abs(p[1]));
    }
    if (frame.radius !== undefined) limit = Math.max(limit, Math.max(...frame.center.map(Math.abs)) + frame.radius);
  }
  return limit || 1;
}

export type Camera = { readonly x: number; readonly y: number; readonly zoom: number };
export type Motion = { type: 'fit' } | { type: 'pan'; dx: number; dy: number } |
  { type: 'zoom'; factor: number; anchor: Point };
export const initialCamera: Camera = { x: 300, y: 180, zoom: 1 };
export function cameraTransition(camera: Camera, motion: Motion): Camera {
  switch (motion.type) {
    case 'fit': return initialCamera;
    case 'pan': return { ...camera, x: camera.x + motion.dx, y: camera.y + motion.dy };
    case 'zoom': {
      const zoom: number = Math.min(64, Math.max(0.125, camera.zoom * motion.factor));
      const [x,y]: Point = motion.anchor;
      return { zoom, x: x + (camera.x - x) * zoom / camera.zoom, y: y + (camera.y - y) * zoom / camera.zoom };
    }
  }
}
