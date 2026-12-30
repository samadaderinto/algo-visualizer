import type { AlgorithmPreset, TraceStep } from './types';
import type { Point, Series } from './geometry';

const input: Series = [[-4,2],[3,4],[1,-1],[0,3],[2,0],[-2,-3],[4,-2],[-1,1]];
const distance: (p: Point) => number = ([x,y]: Point): number => Math.hypot(x,y);
const nearestCode: string = `def closest(points, k):
    from math import hypot
    best = []
    for p in points:
        d = hypot(*p)
        best.append(p)
        best.sort(key=lambda q: hypot(*q))
        if len(best) > k:
            best.pop()
        radius = hypot(*best[-1]) if len(best) == k else None
    return best`;
const hullCode: string = `def convex_hull(points):
    def cross(a,b,c):
        return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    points = sorted(set(map(tuple, points)))
    if len(points) < 2: return points
    hull = []
    for order in (points, points[::-1]):
        chain = []
        for p in order:
            while len(chain) >= 2 and cross(chain[-2], chain[-1], p) <= 0:
                chain.pop()
            chain.append(p)
        hull.extend(chain[:-1])
    return hull`;

export function geometryPreset(kind: 'closest' | 'hull'): AlgorithmPreset {
  const closest: boolean = kind === 'closest';
  const steps: TraceStep[] = [];
  const points: Point[] = [...input];
  const locals: Record<string, unknown> = { points };
  const record = (line: number, note: string): void => {
    steps.push({
      line, stepIndex: steps.length, event: 'preset', functionName: closest ? 'closest' : 'convex_hull',
      locals: Object.fromEntries(Object.entries(locals).map(([key,value]): [string,string] => [key,JSON.stringify(value)])),
      structures: [], stdout: '', note,
    });
  };
  const result: Point[] = [];
  if (closest) {
    const k: number = 3;
    locals.k = k;
    locals.best = result;
    record(3,'Start with three open places');
    for (const p of points) {
      locals.p = p;
      record(4,'Inspect (' + p + ')');
      locals.d = distance(p);
      record(5,'Measure ' + distance(p).toFixed(2) + ' from origin');
      result.push(p);
      record(6,'Add candidate (' + p + ')');
      result.sort((a: Point,b: Point): number => distance(a)-distance(b));
      record(7,'Rank by distance');
      record(8,'Check capacity');
      if (result.length > k) record(9,'Discard (' + result.pop() + ')');
      locals.radius = result.length === k ? distance(result[k-1]!) : null;
      record(10,locals.radius === null ? 'Waiting for k points' : 'Set cutoff to ' + Number(locals.radius).toFixed(2));
    }
    delete locals.p;
    record(11,'Return three nearest points');
  } else {
    points.sort(([x,y]: Point,[u,v]: Point): number => x-u || y-v);
    record(4,'Sort from left to right');
    locals.hull = result;
    record(6,'Start boundary');
    for (const order of [points,[...points].reverse()]) {
      const chain: Point[] = [];
      locals.chain = chain;
      record(8,order === points ? 'Start lower chain' : 'Start upper chain');
      for (const p of order) {
        locals.p = p;
        record(9,'Inspect (' + p + ')');
        while (chain.length >= 2) {
          const [a,b]: Point = chain[chain.length-2]!;
          const [x,y]: Point = chain[chain.length-1]!;
          const turn: number = (x-a)*(p[1]-b)-(y-b)*(p[0]-a);
          record(10,turn > 0 ? 'Left turn' : 'Non-left turn');
          if (turn > 0) break;
          record(11,'Remove (' + chain.pop() + ')');
        }
        chain.push(p);
        record(12,'Connect (' + p + ')');
      }
      result.push(...chain.slice(0,-1));
      record(13,'Save chain without duplicate endpoint');
    }
    delete locals.chain;
    delete locals.p;
    record(14,'Close polygon');
  }
  return {
    category:'geometry', id: 'preset-' + kind,
    title: closest ? 'K Closest Points to Origin' : 'Convex Hull',
    summary: closest ? 'Keep the three closest points as the distance cutoff shrinks.' : 'Build a boundary by removing non-left turns.',
    complexity: closest ? {time:'O(n k log k)',space:'O(k)',why:'Sort at most k + 1 candidates per point.'}
      : {time:'O(n log n)',space:'O(n)',why:'Sort once, then each sweep pushes and pops each point at most once.'},
    defaultInput:'points = ' + JSON.stringify(input) + (closest ? ', k = 3' : ''),
    codeSnippet:closest ? nearestCode : hullCode,
    trace:{language:'preset',entryPoint:steps[0]!.functionName,steps,returnValue:JSON.stringify(result),stdout:'',durationMs:0,truncated:false},
  };
}
