import React, { useState } from 'react';
import { Play } from 'lucide-react';
import type { Result } from '@shared/result';
import type { ExecutionTrace, LanguageCapability, LanguageId } from '@shared/types';

interface CompareViewProps {
  readonly capabilities: readonly LanguageCapability[];
}

const DEFAULT_A = `class Solution:
    def twoSum(self, nums, target):
        for i in range(len(nums)):
            for j in range(i + 1, len(nums)):
                if nums[i] + nums[j] == target:
                    return [i, j]
        return []`;

const DEFAULT_B = `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []`;

export function CompareView({ capabilities }: CompareViewProps): React.JSX.Element {
  const [language, setLanguage] = useState<LanguageId>('python');
  const [testCaseInput, setTestCaseInput] = useState<string>(
    'nums = [2, 11, 15, 7], target = 9',
  );
  const [codeA, setCodeA] = useState<string>(DEFAULT_A);
  const [codeB, setCodeB] = useState<string>(DEFAULT_B);
  const [running, setRunning] = useState<boolean>(false);
  const [resA, setResA] = useState<Result<ExecutionTrace> | null>(null);
  const [resB, setResB] = useState<Result<ExecutionTrace> | null>(null);

  async function handleCompare(): Promise<void> {
    setRunning(true);
    try {
      const [a, b] = await Promise.all([
        window.algoApi.runDryRun({
          language,
          code: codeA,
          testCaseInput,
          constraints: '',
          structureHint: 'auto',
        }),
        window.algoApi.runDryRun({
          language,
          code: codeB,
          testCaseInput,
          constraints: '',
          structureHint: 'auto',
        }),
      ]);
      setResA(a);
      setResB(b);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div style={{ width: 200 }}>
          <label className="field-label" htmlFor="cmp-lang">
            Language
          </label>
          <select
            id="cmp-lang"
            className="select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageId)}
          >
            {capabilities.length > 0 ? (
              capabilities.map((cap) => (
                <option key={cap.id} value={cap.id}>
                  {cap.label}
                </option>
              ))
            ) : (
              <option value="python">Python 3</option>
            )}
          </select>
        </div>

        <div style={{ flex: 1 }}>
          <label className="field-label" htmlFor="cmp-tc">
            Shared Test Case Input
          </label>
          <input
            id="cmp-tc"
            className="input"
            value={testCaseInput}
            onChange={(e) => setTestCaseInput(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={running}
          onClick={() => void handleCompare()}
        >
          <Play size={13} />
          <span>{running ? 'Comparing...' : 'Compare Both'}</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="stage-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row-between">
            <strong>Approach A</strong>
            {resA?.ok && (
              <span className="pill">{resA.value.steps.length} steps</span>
            )}
          </div>
          <textarea
            className="textarea code-editor"
            value={codeA}
            onChange={(e) => setCodeA(e.target.value)}
          />
          {resA !== null && (
            resA.ok ? (
              <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="row">
                  <span className="pill">Return: {resA.value.returnValue}</span>
                  <span className="pill">{resA.value.durationMs}ms</span>
                  {resA.value.complexity && (
                    <span className="pill">
                      {resA.value.complexity.time} / {resA.value.complexity.space}
                    </span>
                  )}
                </div>
                {resA.value.complexity && (
                  <div style={{ color: 'var(--text-muted)' }}>
                    {resA.value.complexity.why}
                  </div>
                )}
              </div>
            ) : (
              <div className="error-banner">{resA.error.message}</div>
            )
          )}
        </div>

        <div className="stage-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row-between">
            <strong>Approach B</strong>
            {resB?.ok && (
              <span className="pill">{resB.value.steps.length} steps</span>
            )}
          </div>
          <textarea
            className="textarea code-editor"
            value={codeB}
            onChange={(e) => setCodeB(e.target.value)}
          />
          {resB !== null && (
            resB.ok ? (
              <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="row">
                  <span className="pill">Return: {resB.value.returnValue}</span>
                  <span className="pill">{resB.value.durationMs}ms</span>
                  {resB.value.complexity && (
                    <span className="pill">
                      {resB.value.complexity.time} / {resB.value.complexity.space}
                    </span>
                  )}
                </div>
                {resB.value.complexity && (
                  <div style={{ color: 'var(--text-muted)' }}>
                    {resB.value.complexity.why}
                  </div>
                )}
              </div>
            ) : (
              <div className="error-banner">{resB.error.message}</div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
