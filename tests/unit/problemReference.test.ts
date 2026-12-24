import { describe, expect, it } from 'vitest';
import { normalizeProblemUrl } from '@shared/problemReference';

describe('Question links', (): void => {
  it('accepts normal web URLs and rejects URLs that cannot be opened as question links', (): void => {
    expect(normalizeProblemUrl(' https://atcoder.jp/contests/abc001/tasks/abc001_1 ')).toBe('https://atcoder.jp/contests/abc001/tasks/abc001_1');
    expect(normalizeProblemUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeProblemUrl('https://user:pass@example.org')).toBeNull();
    expect(normalizeProblemUrl('missing.example')).toBeNull();
  });
});
