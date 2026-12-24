import type { ExecutionTrace } from './types';

/**
 * Formats an ExecutionTrace (with code and test case) as a clean, GitHub-ready
 * Markdown walkthrough for study notes.
 */
export function formatTraceAsMarkdown(params: {
  readonly title: string;
  readonly problemRef: string;
  readonly problemPlatform?: string;
  readonly problemUrl?: string;
  readonly language: string;
  readonly code: string;
  readonly testCaseInput: string;
  readonly notes?: string;
  readonly trace: ExecutionTrace | null;
}): string {
  const lines: string[] = [
    `# ${params.title}${params.problemRef ? ` (${params.problemRef})` : ''}`,
    '',
    `- **Language**: \`${params.language}\``,
    `- **Test Case**: \`${params.testCaseInput || 'none'}\``,
  ];

  if (params.problemPlatform) lines.push(`- **Platform**: ${params.problemPlatform}`);
  if (params.problemUrl) lines.push(`- **Question**: <${params.problemUrl}>`);

  if (params.trace?.complexity !== undefined) {
    lines.push(
      `- **Time Complexity**: \`${params.trace.complexity.time}\``,
      `- **Space Complexity**: \`${params.trace.complexity.space}\``,
      `- **Why**: ${params.trace.complexity.why}`,
    );
  }

  if (params.notes !== undefined && params.notes.trim().length > 0) {
    lines.push('', '## Notes & Intuition', '', params.notes.trim());
  }

  lines.push('', '## Code', '', `\`\`\`${params.language}`, params.code, '```', '');

  if (params.trace !== null) {
    lines.push(
      `## Execution Trace (${params.trace.steps.length} steps, return: \`${params.trace.returnValue}\`)`,
      '',
    );
    for (const step of params.trace.steps) {
      lines.push(`${step.stepIndex + 1}. **Line ${step.line}** — ${step.note}`);
    }
  }

  return lines.join('\n');
}
