/**
 * Self-contained HTML renderer for a Brief (inline CSS, no external assets).
 */

import type { Brief } from './types.js';

function esc(s: string | undefined | null): string {
  if (s === undefined || s === null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STATUS_COLOR: Record<string, string> = {
  failed: '#dc2626',
  passed: '#16a34a',
  unknown: '#6b7280',
};

export function renderHtml(brief: Brief): string {
  const statusColor = STATUS_COLOR[brief.status] ?? STATUS_COLOR.unknown;
  const ctx = brief.context;
  const ctxBits: string[] = [];
  if (ctx.prNumber) ctxBits.push(`PR #${esc(String(ctx.prNumber))}`);
  if (ctx.branch) ctxBits.push(`branch <code>${esc(ctx.branch)}</code>`);
  if (ctx.commitSha) ctxBits.push(`commit <code>${esc(ctx.commitSha.slice(0, 10))}</code>`);

  const errors = brief.step.errorLines
    .map((e) => `<li><code>${esc(e)}</code></li>`)
    .join('\n');

  const files = brief.changedFiles
    .slice(0, 20)
    .map((f) => {
      const stats = [f.additions !== undefined ? `+${f.additions}` : '', f.deletions !== undefined ? `-${f.deletions}` : ''].filter(Boolean).join(' ');
      return `<li><code>${esc(f.path)}</code>${stats ? ` <span class="stats">${esc(stats)}</span>` : ''}</li>`;
    })
    .join('\n');

  const nextItems = [
    brief.nextAction.rerun ? `<li><span class="label">Rerun</span><code>${esc(brief.nextAction.rerun)}</code></li>` : '',
    brief.nextAction.openFile ? `<li><span class="label">Open</span><code>${esc(brief.nextAction.openFile)}</code></li>` : '',
    brief.nextAction.inspectLog ? `<li><span class="label">Inspect</span><code>${esc(brief.nextAction.inspectLog)}</code></li>` : '',
  ].filter(Boolean).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(brief.headline)}</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 880px; margin: 0 auto; padding: 32px 20px 64px; line-height: 1.55; color: #1f2937; background: #f9fafb; }
  @media (prefers-color-scheme: dark) { body { background: #0f172a; color: #e5e7eb; } .card { background: #1e293b !important; border-color: #334155 !important; } code { background: #0f172a !important; } pre { background: #0f172a !important; } }
  h1 { font-size: 1.6rem; margin: 0 0 8px; }
  h2 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280; margin: 28px 0 8px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
  .badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; color: #fff; background: ${statusColor}; margin-right: 6px; }
  .kind { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; background: #e5e7eb; color: #374151; }
  .ctx { color: #6b7280; font-size: 0.85rem; margin: 8px 0 0; }
  .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px 18px; margin: 12px 0; }
  code { background: #f3f4f6; padding: 1px 6px; border-radius: 5px; font-size: 0.88em; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  pre { background: #111827; color: #e5e7eb; padding: 14px; border-radius: 10px; overflow-x: auto; font-size: 0.8rem; line-height: 1.45; }
  ul { padding-left: 20px; }
  li { margin: 4px 0; }
  .label { display: inline-block; min-width: 64px; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7280; }
  .stats { color: #6b7280; font-size: 0.8rem; }
  .summary { background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 12px 14px; margin-top: 16px; }
  @media (prefers-color-scheme: dark) { .summary { background: #422006; border-color: #78350f; color: #fde68a; } }
  .footer { margin-top: 32px; color: #9ca3af; font-size: 0.75rem; text-align: center; }
</style>
</head>
<body>
  <h1>${esc(brief.headline)}</h1>
  <div><span class="badge">${esc(brief.status.toUpperCase())}</span><span class="kind">${esc(brief.kind)}</span></div>
  ${ctxBits.length ? `<div class="ctx">${ctxBits.join(' · ')}</div>` : ''}

  <h2>Likely cause</h2>
  <div class="card">${esc(brief.likelyCause)}</div>

  <h2>Failing step</h2>
  <div class="card">
    <div><strong>Command:</strong> <code>${esc(brief.step.name)}</code></div>
    ${brief.step.exitCode !== undefined ? `<div><strong>Exit code:</strong> ${esc(String(brief.step.exitCode))}</div>` : ''}
    ${errors ? `<ul>${errors}</ul>` : ''}
  </div>

  <h2>Repro</h2>
  <pre>${esc(brief.repro)}</pre>

  <h2>Owner</h2>
  <div class="card"><strong>${esc(brief.owner.handle)}</strong> <span class="stats">(${esc(brief.owner.source)})</span></div>

  <h2>Next action</h2>
  <div class="card">
    <ul>${nextItems}</ul>
    <div class="summary">${esc(brief.nextAction.summary)}</div>
  </div>

  ${files ? `<h2>Changed files</h2><div class="card"><ul>${files}</ul></div>` : ''}

  ${brief.step.excerpt ? `<h2>Log excerpt</h2><pre>${esc(brief.step.excerpt)}</pre>` : ''}

  <div class="footer">Generated ${esc(brief.generatedAt)} · CIBrief</div>
</body>
</html>
`;
}
