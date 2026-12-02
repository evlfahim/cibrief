/**
 * CIBrief VS Code extension.
 *
 * Calls the shared @cibrief/core engine and shows the one-page brief in a
 * webview. The `vscode` module is only available inside the extension host,
 * so it is imported dynamically and the pure helpers stay testable in Node.
 */
import { generateBrief, renderHtml } from '@cibrief/core';
import type { CIBriefInput, Brief } from '@cibrief/core';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/** Pure helper: build a brief from raw input (no vscode dependency). */
export function buildBrief(input: CIBriefInput): Brief {
  return generateBrief(input);
}

/** Pure helper: render a brief to self-contained HTML. */
export function renderBriefHtml(brief: Brief): string {
  return renderHtml(brief);
}

function readWorkspaceLog(workspaceRoot: string | undefined): string | undefined {
  if (!workspaceRoot) return undefined;
  for (const p of ['.ci/logs/latest.log', '.ci/latest.log', 'ci.log']) {
    const full = join(workspaceRoot, p);
    if (existsSync(full)) return readFileSync(full, 'utf8');
  }
  return undefined;
}

function readPackageScripts(workspaceRoot: string | undefined): Record<string, string> | undefined {
  if (!workspaceRoot) return undefined;
  const p = join(workspaceRoot, 'package.json');
  if (!existsSync(p)) return undefined;
  try {
    const pkg = JSON.parse(readFileSync(p, 'utf8'));
    return pkg.scripts;
  } catch {
    return undefined;
  }
}

function readCodeowners(workspaceRoot: string | undefined): string | undefined {
  if (!workspaceRoot) return undefined;
  for (const p of ['.github/CODEOWNERS', 'CODEOWNERS']) {
    const full = join(workspaceRoot, p);
    if (existsSync(full)) return readFileSync(full, 'utf8');
  }
  return undefined;
}

export async function activate(context?: { subscriptions?: { push(d: unknown): void } }): Promise<void> {
  let vscode: any;
  try {
    vscode = await import('vscode');
  } catch {
    // Running outside the extension host (e.g. in unit tests).
    console.log('cibrief vscode: vscode module unavailable, activate() is a no-op');
    return;
  }

  const disposable = vscode.commands.registerCommand('cibrief.showBrief', async () => {
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri?.fsPath;

    let log = readWorkspaceLog(workspaceRoot);
    if (!log) {
      const picked = await vscode.window.showInputBox({
        prompt: 'Path to CI log file (or leave empty to paste)',
        placeHolder: '.ci/logs/latest.log',
      });
      if (!picked) return;
      const full = workspaceRoot ? join(workspaceRoot, picked) : picked;
      if (existsSync(full)) log = readFileSync(full, 'utf8');
      else {
        const pasted = await vscode.window.showInputBox({ prompt: 'Paste the CI log text', placeHolder: 'log contents...' });
        if (!pasted) return;
        log = pasted;
      }
    }

    if (!log) return;
    const input: CIBriefInput = {
      log,
      scripts: readPackageScripts(workspaceRoot),
      codeowners: readCodeowners(workspaceRoot),
      repoRoot: workspaceRoot,
      env: { ...process.env } as Record<string, string>,
    };

    const brief = buildBrief(input);
    const html = renderBriefHtml(brief);

    const panel = vscode.window.createWebviewPanel('cibriefBrief', 'CIBrief', vscode.ViewColumn.One, { enableScripts: false });
    panel.webview.html = html;
  });

  context?.subscriptions?.push(disposable);
}

export function deactivate(): void {
  // Nothing to clean up; disposables are registered on the extension context.
}
