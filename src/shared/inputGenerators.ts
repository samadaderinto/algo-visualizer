import { err, makeError, ok, type Result } from './result';
import { parseTestCaseInput, type ParsedTestInputs } from './structureInference';

export type InputGeneratorId =
  | 'random_array'
  | 'sorted_array'
  | 'binary_tree'
  | 'graph_dag'
  | 'points'
  | 'matrix_grid'
  | 'integer'
  | 'text'
  | 'boolean';

export interface InputGeneratorSpec {
  readonly id: InputGeneratorId;
  readonly label: string;
}

export const INPUT_GENERATORS: readonly InputGeneratorSpec[] = [
  { id: 'random_array', label: 'Random Array' },
  { id: 'sorted_array', label: 'Sorted Array' },
  { id: 'binary_tree', label: 'Binary Tree' },
  { id: 'graph_dag', label: 'Graph (Adjacency)' },
  { id: 'points', label: '2D Points (x, y)' },
  { id: 'matrix_grid', label: '2D Matrix Grid' },
  { id: 'integer', label: 'Integer' },
  { id: 'text', label: 'String' },
  { id: 'boolean', label: 'Boolean' },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateTestCaseInput(id: InputGeneratorId): string {
  switch (id) {
    case 'random_array': {
      const values: number[] = Array.from({ length: 7 }, (): number => randInt(-25, 25));
      return JSON.stringify(values);
    }
    case 'sorted_array': {
      const values: number[] = Array.from({ length: 8 }, (): number => randInt(-50, 50)).sort((a: number, b: number): number => a - b);
      return JSON.stringify(values);
    }
    case 'binary_tree': {
      const vals: (number | null)[] = [
        randInt(1, 9),
        randInt(1, 9),
        randInt(10, 25),
        null,
        null,
        randInt(10, 25),
        randInt(10, 25),
      ];
      return JSON.stringify(vals);
    }
    case 'graph_dag': {
      return JSON.stringify([[1, 2], [3, 4], [4], [5], [5], []]);
    }
    case 'points':
      return JSON.stringify(Array.from({ length: 8 }, (): number[] => [randInt(-9,9),randInt(-9,9)]));
    case 'matrix_grid': {
      const rows: number[][] = Array.from({ length: 3 }, (): number[] =>
        Array.from({ length: 4 }, (): number => randInt(0, 1)),
      );
      return JSON.stringify(rows);
    }
    case 'integer':
      return String(randInt(-25, 25));
    case 'text':
      return JSON.stringify(Array.from({ length: 8 }, (): string => String.fromCharCode(randInt(97, 99))).join(''));
    case 'boolean':
      return randInt(0, 1) === 0 ? 'false' : 'true';
  }
}


export function appendGeneratedArgument(
  input: string,
  id: InputGeneratorId,
  argumentName: string,
): Result<string> {
  const existing: string = input.trim();
  const name: string = argumentName.trim();
  if (name && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    return err(makeError('INVALID_INPUT', 'Enter a valid argument name or leave it blank for a positional argument.'));
  }
  const parsed: Result<ParsedTestInputs> = parseTestCaseInput(existing);
  if (!parsed.ok) return parsed;
  if (existing && (parsed.value.kind === 'named') !== Boolean(name)) {
    return err(makeError('INVALID_INPUT', 'Use names for every argument or leave them all positional.'));
  }
  if (parsed.value.kind === 'named' && Object.prototype.hasOwnProperty.call(parsed.value.args, name)) {
    return err(makeError('INVALID_INPUT', `An argument named "${name}" already exists.`));
  }
  const value: string = generateTestCaseInput(id);
  const argument: string = name ? `${name} = ${value}` : value;
  return ok(existing ? `${existing}, ${argument}` : argument);
}
