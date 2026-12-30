import React, { useEffect, useReducer, useRef, useState } from 'react';
import { Minus, Plus, Maximize2 } from 'lucide-react';
import { cameraTransition, extent, initialCamera, type GeometryFrame, type Point, type Series, type Shape } from '@shared/geometry';

interface Props {
  frames: readonly GeometryFrame[];
  index: number;
  name: string;
  names: readonly string[];
  select: (name: string) => void;
  hull: boolean;
}

function cursor(svg: SVGSVGElement, e: MouseEvent | React.PointerEvent<SVGSVGElement>): Point {
  const matrix: DOMMatrix | null = svg.getScreenCTM();
  if (!matrix) return [300,180];
  const local: DOMPoint = new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
  return [local.x, local.y];
}

function display(value: number): string {
  return String(Number(value.toPrecision(4)));
}

export function GeometryPlot({frames,index,name,names,select,hull}: Props): React.JSX.Element {
  const [camera,move] = useReducer(cameraTransition, initialCamera);
  const [shape,setShape] = useState<Shape>(name === 'polygon' ? 'polygon' : name === 'path' ? 'path' : 'points');
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{id:number; from:Point} | null>(null);
  const [hover,setHover] = useState<Point | null>(null);
  const limit: number = React.useMemo((): number => extent(frames,name),[frames,name]);
  const frame: GeometryFrame = frames[index]!;
  const previous: GeometryFrame | undefined = frames[index-1];
  const points: Series = frame.sets.get(name) ?? [];
  const active: Point | undefined = frame.active ?? points[frame.index ?? -1];
  const scale: number = 145 * camera.zoom / limit;
  const x = (v: number): number => camera.x + v * scale;
  const y = (v: number): number => camera.y - v * scale;
  const coords = (p: Point): string => x(p[0]) + ',' + y(p[1]);
  const path = (ps: Series): string => ps.map(coords).join(' ');
  const center: Point = frame.center;
  const distance = (p: Point): string => display(Math.hypot(p[0]-center[0],p[1]-center[1]));
  const step: number = 2 ** Math.ceil(Math.log2(40 / scale));
  const ticks = (offset: number, sign: number): number[] => Array.from({length:18},(_,i): number =>
    (Math.floor(-sign*offset/(step*scale))+sign*i)*step);
  useEffect((): (() => void) | undefined => {
    const node: SVGSVGElement | null = svg.current;
    if (!node) return;
    const wheel = (e: WheelEvent): void => {
      e.preventDefault();
      move({type:'zoom',factor:Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.002)),anchor:cursor(node,e)});
    };
    node.addEventListener('wheel',wheel,{passive:false});
    return (): void => node.removeEventListener('wheel',wheel);
  },[name]);
  const best: Series = frame.sets.get('best') ?? [];
  const chain: Series = frame.sets.get('chain') ?? [];
  const boundary: Series = frame.sets.get('hull') ?? [];
  const last: Point | undefined = chain.at(-1);
  const start: Point = hull && last ? last : center;
  const source: Series = previous?.sets.get(name) ?? [];
  const selected: Set<string> = new Set(best.map(String));
  return <section className="stage-card geo" aria-label="2D Plot">
    <div className="geo-tools">
      <strong>2D Plot</strong>
      <select className="select" aria-label="Coordinate variable" value={name} onChange={(e): void => select(e.target.value)}>
        <option value="">Off</option>
        {names.map((key: string): React.JSX.Element => <option key={key} value={key}>{key}</option>)}
      </select>
      {name && <>
        <select className="select" aria-label="Connect points" value={shape} onChange={(e): void => setShape(e.target.value as Shape)}>
          <option value="points">Points</option><option value="path">Lines</option>
          <option value="circles">Circles</option>
          <option value="polygon">Polygon</option><option value="rays">Distances</option>
        </select>
        <button className="btn" aria-label="Zoom out plot" onClick={(): void => move({type:'zoom',factor:0.8,anchor:[300,180]})}><Minus size={14}/></button>
        <button className="btn" aria-label="Zoom in plot" onClick={(): void => move({type:'zoom',factor:1.25,anchor:[300,180]})}><Plus size={14}/></button>
        <button className="btn" aria-label="Fit plot" onClick={(): void => move({type:'fit'})}><Maximize2 size={14}/></button>
      </>}
    </div>
    {name && <>
      <svg ref={svg} viewBox="0 0 600 360" role="img" aria-label={name + ' Cartesian plot'} data-zoom={camera.zoom}
        onPointerDown={(e): void => {
          if (drag.current || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {id:e.pointerId,from:cursor(e.currentTarget,e)};
        }}
        onLostPointerCapture={(e): void => { if (drag.current?.id === e.pointerId) drag.current = null; }}
        onPointerLeave={(): void => setHover(null)}
        onPointerMove={(e): void => {
          const pos: Point = cursor(e.currentTarget,e);
          if (drag.current?.id === e.pointerId) {
            move({type:'pan',dx:pos[0]-drag.current.from[0],dy:pos[1]-drag.current.from[1]});
            drag.current.from=pos;
          } else setHover([(pos[0]-camera.x)/scale,(camera.y-pos[1])/scale]);
        }}>
        <g className="geo-grid">
          {ticks(camera.x,1).map((v: number): React.JSX.Element => <g key={'x'+v}>
            <line x1={x(v)} x2={x(v)} y2="360" stroke={v ? 'var(--border)' : 'var(--text-muted)'}/>
            {x(v) >= 0 && x(v) + 10 + display(v).length * 9 < 600 &&
              <text x={x(v)+4} y={Math.min(351,Math.max(16,camera.y+17))}>{display(v)}</text>}
          </g>)}
          {ticks(camera.y,-1).map((v: number): React.JSX.Element => <g key={'y'+v}>
            <line y1={y(v)} y2={y(v)} x2="600" stroke={v ? 'var(--border)' : 'var(--text-muted)'}/>
            {v!==0 && y(v)>18 && y(v)<360 && <text x={Math.min(590-display(v).length*9,Math.max(5,camera.x+5))} y={y(v)-4}>{display(v)}</text>}
          </g>)}
        </g>
        <text x="579" y="343">x</text>
        <text x="10" y="18">y</text>
        <g stroke="var(--text-muted)"  fill="none" strokeWidth="2" strokeDasharray="5 5" opacity=".55">
          {previous?.radius !== undefined && <circle cx={x(previous.center[0])} cy={y(previous.center[1])} r={previous.radius*scale}/>}
          {previous?.sets.has('chain') && <polyline points={path(previous.sets.get('chain')!)}/>}
          {(shape==='path' || shape==='polygon') && <polyline points={path(source)}/>}
        </g>
        <g stroke="var(--text)" strokeWidth="2.3" fill="none" strokeLinejoin="round">
          {frame.radius !== undefined && <circle className="geo-cutoff" cx={x(center[0])} cy={y(center[1])} r={frame.radius*scale}/>}
          {shape==='path' && <polyline className="geo-edge" points={path(points)}/>}
          {shape==='polygon' && <polygon className="geo-area" points={path(points)}/>}
          {shape==='circles' && points.map((p: Point,i: number): React.JSX.Element =>
            <circle key={i} className="geo-cutoff" cx={x(center[0])} cy={y(center[1])}
              r={scale*Math.hypot(p[0]-center[0],p[1]-center[1])}><title>r = {distance(p)}</title></circle>)}
          {shape==='rays' && points.map((p: Point,i: number): React.JSX.Element => <g key={i}>
            <line x1={x(center[0])} y1={y(center[1])} x2={x(p[0])} y2={y(p[1])}/>
            <text stroke="none" x={x((center[0]+p[0])/2)+5} y={y((center[1]+p[1])/2)-5}>{distance(p)}</text>
          </g>)}
          {chain.length>0 && <polyline className="geo-edge" key={path(chain)} points={path(chain)}/>}
          {boundary.length>0 && (chain.length ? <polyline points={path(boundary)}/> : <polygon className="geo-area" points={path(boundary)}/>)}
          {active && (!hull || last) && <line className="geo-edge" key={String(active)} x1={x(start[0])} y1={y(start[1])} x2={x(active[0])} y2={y(active[1])}/>}
        </g>
        {points.map((p: Point,i: number): React.JSX.Element => <circle className="geo-dot" key={i} cx={x(p[0])} cy={y(p[1])} r="5"
          fill={selected.has(String(p)) ? 'var(--text)' : 'var(--surface)'} stroke="var(--text)" strokeWidth="2">
          <title>{name}[{i}] ({p.join(', ')}) · d = {distance(p)}</title></circle>)}
        {active && <circle className="geo-active" cx={x(active[0])} cy={y(active[1])} r="10" fill="none" stroke="var(--text)" strokeWidth="3"/>}
      </svg>
      <div className="geo-status">
        {best.length>0 && <span>● Kept · ○ Candidate</span>}
        {previous && (previous.radius !== undefined || previous.sets.has('chain')) && <span>┄ Previous</span>}
        <span>{points.length ? points.length + ' points' : 'No points at this step'} · {Math.round(camera.zoom*100)}%</span>
        {active && <span>({active.join(', ')}){!hull && ' · d = '+distance(active)}</span>}
        {frame.radius !== undefined && <span>r = {display(frame.radius)}</span>}
        <span>{hover ? 'x '+display(hover[0])+'   y '+display(hover[1]) : 'Drag to pan · Scroll to zoom'}</span>
      </div>
    </>}
  </section>;
}
