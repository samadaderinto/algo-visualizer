export const PROBLEM_PLATFORMS: readonly string[] = [
  'LeetCode', 'HackerRank', 'Codeforces', 'AtCoder', 'CodeChef', 'CSES', 'Kattis',
  'HackerEarth', 'GeeksforGeeks', 'SPOJ', 'Other',
];

export function normalizeProblemUrl(value: string): string | null {
  const trimmed: string = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url: URL = new URL(trimmed);
    return url.hostname && !url.username && !url.password ? url.href : null;
  } catch (error: unknown) {
    if (error instanceof TypeError) return null;
    throw error;
  }
}
