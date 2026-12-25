import type { TraceStep, VisualStructure } from './types';

function fields(structure: VisualStructure): Map<string, string> {
  const values: Map<string, string> = new Map();
  if (structure.kind === 'array') {
      for (const [name, index] of Object.entries(structure.pointers)) {
        const target = structure.items[index];
        values.set('pointer ' + name, 'index ' + index + (target === undefined ? ' (outside array)' : ' (' + JSON.stringify(target) + ')'));
      }
  }
  switch (structure.kind) {
    case 'array':
    case 'heap':
      structure.items.forEach((value, index): void => { values.set('[' + index + ']', JSON.stringify(value)); });
      break;
    case 'matrix':
      structure.rows.forEach((row, i): void => row.forEach((value, j): void => {
        values.set('[' + i + ', ' + j + ']', JSON.stringify(value));
      }));
      break;
    case 'map':
      for (const [key, value] of structure.entries) values.set(key, value);
      break;
    default:
      for (const node of structure.nodes) {
        const label = String(node.value ?? node.label);
        values.set(`node ${node.id}`, node.state === 'default' ? label : `${label} [${node.state}]`);
      }
      if (structure.kind === 'linked_list') values.set('cycle target', String(structure.cycleToIndex));
      else {
        for (const edge of structure.edges) {
          const desc = edge.weight !== undefined ? `w=${edge.weight}` : edge.state;
          if (edge.weight !== undefined || edge.state !== 'default') {
            values.set(`${edge.from} → ${edge.to}`, desc);
          }
        }
      }
  }
  return values;
}

export function structureChanges(previous: TraceStep | undefined, current: VisualStructure): string[] {
  const before: VisualStructure | undefined = previous?.structures.find((item): boolean => item.name === current.name && item.kind === current.kind);
  if (!before) return previous ? ['Created ' + current.name] : [];
  const oldValues = fields(before);
  const newValues = fields(current);
  const changes: string[] = [];
  for (const key of new Set([...oldValues.keys(), ...newValues.keys()])) {
    if (oldValues.get(key) !== newValues.get(key)) changes.push(key + ': ' + (oldValues.get(key) ?? 'absent') + ' → ' + (newValues.get(key) ?? 'absent'));
  }
  return changes;
}

export function adjacentOperation(steps: readonly TraceStep[], index: number, direction: -1 | 1): number {
  for (let i: number = index + direction; i >= 0 && i < steps.length; i += direction) {
    const step: TraceStep = steps[i]!;
    const previous: TraceStep | undefined = steps[i - 1];
    if (!previous || i === steps.length - 1 || step.event === 'preset' || step.event === 'return' || step.event === 'call' ||
      Object.keys(step.locals).length !== Object.keys(previous.locals).length ||
      Object.entries(step.locals).some(([name, value]): boolean => previous.locals[name] !== value) ||
      step.stdout !== previous.stdout || step.structures.length !== previous.structures.length ||
      step.structures.some((item): boolean => structureChanges(previous, item).length > 0)) return i;
  }
  return index;
}
