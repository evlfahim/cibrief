/**
 * Markdown renderer for a Brief.
 */

import type { Brief } from './types.js';

function code(s: string | undefined): string {
  return s ? `\`${s}\`` : '—';
}

export function renderMarkdown(brief: Brief): string {
  const lines: string[] = [];
  lines.push(`# ${brief.headline}`);
  lines.push('');
  lines.push(`**Status:** ${brief.status.toUpperCase()} · **Kind:** ${brief.kind}`);
  if (brief.context.prNumber) lines.push(`**PR:** #${brief.context.prNumber}`);
  if (brief.context.branch) lines.push(`**Branch:** \`${brief.context.branch}\``);
  if (brief.context.commitSha) lines.push(`**Commit:** \`${brief.context.commitSha.slice(0, 10)}\``);
  lines.push('');
  lines.push('## Likely cause');
  lines.push(brief.likelyCause);
  lines.push('');
  lines.push('## Failing step');
  lines.push(`- **Command:** ${code(brief.step.name)}`);
  if (brief.step.exitCode !== undefined) lines.push(`- **Exit code:** ${brief.step.exitCode}`);
  if (brief.step.errorLines.length) {
    lines.push('- **Errors:**');
    for (const e of brief.step.errorLines) lines.push(`  - \`${e.replace(/`/g, "'")}\``);
  }
  lines.push('');
  lines.push('## Repro');
  lines.push('```');
  lines.push(brief.repro);
  lines.push('```');
  lines.push('');
  lines.push('## Owner');
  lines.push(`${brief.owner.handle} (${brief.owner.source})`);
  lines.push('');
  lines.push('## Next action');
  lines.push(`- **Rerun:** ${code(brief.nextAction.rerun)}`);
  if (brief.nextAction.openFile) lines.push(`- **Open:** ${code(brief.nextAction.openFile)}`);
  if (brief.nextAction.inspectLog) lines.push(`- **Inspect:** ${code(brief.nextAction.inspectLog)}`);
  lines.push('');
  lines.push(`> ${brief.nextAction.summary}`);
  lines.push('');
  if (brief.changedFiles.length) {
    lines.push('## Changed files');
    for (const f of brief.changedFiles.slice(0, 20)) {
      const stats = [f.additions !== undefined ? `+${f.additions}` : '', f.deletions !== undefined ? `-${f.deletions}` : ''].filter(Boolean).join(' ');
      lines.push(`- \`${f.path}\`${stats ? ` (${stats})` : ''}`);
    }
    lines.push('');
  }
  if (brief.step.excerpt) {
    lines.push('## Log excerpt');
    lines.push('```');
    lines.push(brief.step.excerpt);
    lines.push('```');
    lines.push('');
  }
  lines.push(`_Generated ${brief.generatedAt}_`);
  return lines.join('\n');
}
