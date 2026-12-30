import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Locator } from '@playwright/test';
import { _electron as electron } from 'playwright';

test('Electron app renders Home presets, runs Python dry-run, and saves locally', async () => {
  const storageDir = await fs.mkdtemp(path.join(os.tmpdir(), 'algo-vis-e2e-'));
  const app = await electron.launch({
    args: [path.resolve(process.cwd(), 'dist-electron/main/index.cjs')],
    env: {
      ...process.env,
      ALGO_VIS_STORAGE_DIR: storageDir,
      ALGO_VIS_USER_DATA_DIR: path.join(storageDir, 'userdata'),
    },
  });

  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole('heading', { name: 'Two Sum (Hash Map)' }),
    ).toBeVisible();
    await expect(page.getByTestId('code-trace-viewer')).toBeVisible();
    await expect(page.getByTestId('step-counter')).toContainText('Step 1 /');

    const speed = page.getByRole('slider', { name: 'Playback speed' });
    await expect(speed).toHaveAttribute('aria-valuetext', '1×');
    const track = await speed.boundingBox();
    if (!track) throw new Error('Speed track is missing.');
    await page.mouse.move(track.x + 8 + (track.width - 16) * 0.2, track.y + track.height / 2);
    await page.mouse.down();
    await page.mouse.move(track.x + track.width - 3, track.y + track.height / 2, { steps: 12 });
    await page.mouse.up();
    expect(Number(await speed.inputValue())).toBeGreaterThan(1);
    await speed.press('End');
    await expect(speed).toHaveAttribute('aria-valuetext', '4×');
    expect(await speed.boundingBox()).toEqual(track);
    await speed.press('Home');
    await expect(speed).toHaveAttribute('aria-valuetext', '0.25×');
    expect(await speed.boundingBox()).toEqual(track);
    await speed.press('End');

    const last: Locator = page.getByRole('button', { name: 'Jump to last step', exact: true });
    const finalIndex: number = Number(await page.getByLabel('Step scrubber').getAttribute('max'));
    expect(finalIndex).toBeGreaterThan(0);
    await last.click();
    await expect(page.getByTestId('step-counter')).toHaveText(`Step ${finalIndex + 1} / ${finalIndex + 1}`);
    await expect(last).toBeDisabled();
    await expect(page.getByLabel('Step forward')).toBeDisabled();
    await page.getByLabel('Reset playback').click();
    await expect(last).toBeEnabled();
    await expect(page.getByTestId('step-counter')).toContainText('Step 1 /');

    // Step forward on Home preset
    await page.getByLabel('Step forward').click();
    await expect(page.getByTestId('step-counter')).toContainText('Step 2 /');

    const comparison = page.getByRole('region', { name: 'Before and after' });
    const timeline = page.getByRole('navigation', { name: 'Operation timeline' });
    const storeOperation = timeline.getByRole('button', { name: 'Store 2 → 0' });
    await storeOperation.click();
    await expect(storeOperation).toHaveAttribute('aria-current', 'step');
    await expect(comparison.getByRole('row', { name: /Seen map/ })).toContainText('{"2":0}');
    await page.getByRole('button', { name: /Breadth-First Search/ }).click();
    await timeline.getByRole('button', { name: 'Discover and enqueue 1, 2' }).click();
    await expect(comparison.getByRole('row', { name: 'Queue ["0"] ["1","2"]', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Sliding Window \(Maximum Sum\)/ }).click();
    await timeline.getByRole('button', { name: 'Slide to indices 1–3' }).click();
    await expect(comparison.getByRole('row', { name: 'Window values [2,1,5] [1,5,1]', exact: true })).toBeVisible();
    await page.getByLabel('Step backward').click();
    await expect(comparison.getByRole('row', { name: 'Window values [2,1] [2,1,5]', exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Jump Game \(Greedy\)/ }).click();
    await expect(page.getByRole('heading', { name: 'Jump Game (Greedy)' })).toBeVisible();
    await timeline.getByRole('button', { name: 'Extend reach to 4' }).click();
    await expect(comparison.getByRole('row', { name: 'farthest 2 4' })).toBeVisible();
    await page.getByLabel('Step forward').click();
    await expect(timeline.getByRole('button', { name: 'Return true' })).toHaveAttribute('aria-current', 'step');
    await expect(comparison).toContainText('The last index is reachable');
    // Switch to Create / Dry-Run
    await page.getByTestId('create-dry-run-btn').click();
    const code = page.getByLabel('LeetCode Solution Code (Class or Function)');
    const testCase = page.getByRole('textbox', { name: 'Test case 1' });
    await expect(code).toHaveValue('');
    await expect(testCase).toHaveValue('');
    await expect(page.getByLabel('Problem', { exact: true })).toHaveValue('');
    await page.getByLabel('Topic / Structure').selectOption('greedy');
    await code.fill('def measure(values, label):\n    return len(values) + len(label)');
    await page.getByLabel('Generated argument name').fill('values');
    await page.getByLabel('Add generated argument').selectOption('random_array');
    await page.getByLabel('Generated argument name').fill('label');
    await page.getByLabel('Add generated argument').selectOption('text');
    await expect(testCase).toHaveValue(/^values = \[.*\], label = "[a-c]{8}"$/);
    await page.getByTestId('run-dry-run-btn').click();

    await expect(page.getByText('return: 15')).toBeVisible({ timeout: 10000 });
    await expect(speed).toHaveAttribute('aria-valuetext', '4×');
    const editor = page.getByTestId('code-trace-editor');
    await expect(editor).toBeVisible();
    await expect(page.getByTestId('code-trace-viewer')).toHaveCount(0);
    await expect(editor.locator('[data-active="true"]')).toHaveCount(1);
    await editor.getByRole('button', { name: 'Toggle breakpoint at line 2' }).click();
    await expect(editor.getByRole('button', { name: 'Toggle breakpoint at line 2' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('Reset playback').click();
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(editor.locator('[data-active="true"]')).toHaveAttribute('aria-label', 'Toggle breakpoint at line 2');
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Next operation' }).click();
    await expect(page.getByRole('button', { name: 'Previous operation' })).toBeEnabled();
    await page.getByRole('button', { name: 'Previous operation' }).click();

    await code.fill('def measure(values, label):\n    return 41');
    await expect(page.getByText('return: 15')).toHaveCount(0);
    await page.getByTestId('run-dry-run-btn').click();
    await expect(page.getByText('return: 41')).toBeVisible();

    await page.getByRole('button', { name: 'Run All', exact: true }).click();
    await expect(page.getByText(/✓ 41 \(/)).toBeVisible();
    await page.getByLabel('Topic / Structure').selectOption('auto');
    await expect(page.getByText(/✓ 41 \(/)).toHaveCount(0);
    await page.getByLabel('Topic / Structure').selectOption('greedy');

    const previousInput = await testCase.inputValue();
    await testCase.fill('values = [1], values = [2]');
    await page.getByTestId('run-dry-run-btn').click();
    await expect(page.getByText(/Duplicate argument "values"/)).toBeVisible();
    await testCase.fill(previousInput);
    await page.getByTestId('run-dry-run-btn').click();
    await expect(page.getByText('return: 41')).toBeVisible();

    // Save visualization locally
    const title = page.getByLabel('Title', { exact: true });
    await expect(title).toHaveValue('');
    await title.fill('Measure Values');
    const questionUrl = 'https://codeforces.com/problemset/problem/4/A';
    await page.getByLabel('Platform', { exact: true }).selectOption('Codeforces');
    await page.getByLabel('Question URL').fill(questionUrl);
    await page.getByTestId('save-visualization-btn').click();
    await expect(page.getByText('Saved (1)')).toBeVisible();
    await page.getByTestId('create-dry-run-btn').click();
    await expect(page.getByLabel('Question URL')).toHaveValue('');
    await page.getByRole('button', { name: /Measure Values Codeforces/ }).click();
    await expect(page.getByLabel('Platform', { exact: true })).toHaveValue('Codeforces');
    await expect(page.getByLabel('Question URL')).toHaveValue(questionUrl);
    await expect(page.getByLabel('Topic / Structure')).toHaveValue('greedy');
    await expect(page.getByRole('link', { name: 'Open question' })).toHaveAttribute('href', questionUrl);
    const recordFile = (await fs.readdir(storageDir)).find((file) => file.endsWith('.json'));
    if (!recordFile) throw new Error('Saved visualization file is missing.');
    const recordPath = path.join(storageDir, recordFile);
    const record = JSON.parse(await fs.readFile(recordPath, 'utf8'));
    await fs.writeFile(recordPath, JSON.stringify({ ...record, activeTestCaseId: 'removed-case' }));
    await page.reload();
    await page.getByRole('button', { name: /Measure Values Codeforces/ }).click();
    await page.getByLabel('Generated argument name').fill('extra');
    await page.getByLabel('Add generated argument').selectOption('text');
    await expect(testCase).toHaveValue(/extra = /);
  } finally {
    await app.close();
    await fs.rm(storageDir, { recursive: true, force: true });
  }
});

test('geometry presets and custom traces share plot, code and timeline playback', async () => {
  const dir: string = await fs.mkdtemp(path.join(os.tmpdir(),'algo-plot-'));
  const app = await electron.launch({
    args: [path.resolve(process.cwd(),'dist-electron/main/index.cjs')],
    env: {...process.env,ALGO_VIS_STORAGE_DIR:dir,ALGO_VIS_USER_DATA_DIR:path.join(dir,'userdata')},
  });
  try {
    const page = await app.firstWindow();
    await page.getByRole('button',{name:/K Closest Points/}).click();
    const plot: Locator = page.getByRole('region',{name:'2D Plot'});
    await expect(plot.locator('.geo-dot')).toHaveCount(8);
    await page.getByRole('button',{name:'Set cutoff to 2.00',exact:true}).last().click();
    await expect(plot.locator('.geo-cutoff')).toBeVisible();
    await expect(page.getByTestId('active-code-line')).toHaveText('line 10');
    await expect(page.getByRole('region',{name:'Before and after'})).toContainText('radius');
    await plot.getByLabel('Zoom in plot').click();
    await expect(plot.locator('svg[role="img"]')).toHaveAttribute('data-zoom','1.25');
    const canvas: Locator = plot.locator('svg[role="img"]');
    const firstDot: Locator = plot.locator('.geo-dot').first();
    const beforePan: number = Number(await firstDot.getAttribute('cx'));
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Plot missing');
    await page.mouse.move(box.x + 50, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + 90, box.y + 55, {steps:4});
    await page.mouse.up();
    await expect.poll(async (): Promise<number> => Number(await firstDot.getAttribute('cx'))).toBeGreaterThan(beforePan);
    await plot.getByLabel('Fit plot').click();
    await expect(canvas).toHaveAttribute('data-zoom','1');
    await page.getByRole('button',{name:/Convex Hull/}).click();
    await page.getByRole('button',{name:'Close polygon'}).click();
    await expect(plot.locator('polygon')).toBeVisible();
    await page.getByLabel('Step backward').click();
    await expect(plot.locator('polygon')).toHaveCount(0);
    await page.getByTestId('create-dry-run-btn').click();
    await page.getByLabel('Topic / Structure').selectOption('geometry');
    await page.getByLabel('LeetCode Solution Code (Class or Function)').fill('def walk(coords, other):\n    for p in coords:\n        x, y = p\n    return x + y');
    await page.getByRole('textbox',{name:'Test case 1'}).fill('coords = [[0,0],[2,-1]], other = [[2,2],[1,0],[0,1]]');
    await page.getByTestId('run-dry-run-btn').click();
    await expect(plot.locator('.geo-dot')).toHaveCount(2);
    await plot.getByLabel('Coordinate variable').selectOption('other');
    await plot.getByLabel('Connect points').selectOption('polygon');
    await expect(plot.locator('polygon')).toBeVisible();
    await expect(plot.locator('.geo-dot')).toHaveCount(3);
    await page.getByRole('navigation',{name:'Operation timeline'}).getByRole('button').last().click();
    await expect(page.getByLabel('Step forward')).toBeDisabled();
  } finally {
    await app.close();
    await fs.rm(dir,{recursive:true,force:true});
  }
});
