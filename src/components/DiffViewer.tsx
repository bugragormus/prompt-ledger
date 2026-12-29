import { diffLines } from 'diff';
import { useMemo } from 'react';
import { usePreferences } from '../i18n/context';

interface DiffViewerProps {
  oldText: string;
  newText: string;
  mode: 'unified' | 'side-by-side';
}

export function DiffViewer({ oldText, newText, mode }: DiffViewerProps) {
  const { t } = usePreferences();

  const changes = useMemo(() => diffLines(oldText, newText), [oldText, newText]);
  const isIdentical = oldText === newText;

  if (isIdentical) {
    return (
      <div
        className="rounded-md border px-4 py-8 text-center text-sm"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        {t.card.noDiff}
      </div>
    );
  }

  if (mode === 'side-by-side') {
    const leftLines: Array<{ text: string; type: 'removed' | 'same' | 'empty' }> = [];
    const rightLines: Array<{ text: string; type: 'added' | 'same' | 'empty' }> = [];

    for (const part of changes) {
      const split = part.value.replace(/\n$/, '').split('\n');
      if (part.removed) {
        split.forEach((line) => leftLines.push({ text: line, type: 'removed' }));
      } else if (part.added) {
        split.forEach((line) => rightLines.push({ text: line, type: 'added' }));
      } else {
        while (leftLines.length < rightLines.length) leftLines.push({ text: '', type: 'empty' });
        while (rightLines.length < leftLines.length) rightLines.push({ text: '', type: 'empty' });
        split.forEach((line) => {
          leftLines.push({ text: line, type: 'same' });
          rightLines.push({ text: line, type: 'same' });
        });
      }
    }
    while (leftLines.length < rightLines.length) leftLines.push({ text: '', type: 'empty' });
    while (rightLines.length < leftLines.length) rightLines.push({ text: '', type: 'empty' });

    return (
      <div className="grid grid-cols-1 gap-3 overflow-x-auto md:grid-cols-2">
        <div
          className="font-mono-tech overflow-hidden rounded-md border text-[13px] leading-6"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
        >
          {leftLines.map((line, i) => (
            <div
              key={i}
              className="flex min-h-[24px] gap-3 px-3 whitespace-pre-wrap"
              style={
                line.type === 'removed'
                  ? { backgroundColor: 'var(--diff-del-bg)', color: 'var(--diff-del-fg)' }
                  : line.type === 'empty'
                    ? { backgroundColor: 'var(--bg-subtle)' }
                    : { color: 'var(--text-primary)' }
              }
            >
              <span className="w-5 shrink-0 select-none opacity-60">{line.type === 'removed' ? '−' : ''}</span>
              <span className="break-words">{line.text}</span>
            </div>
          ))}
        </div>
        <div
          className="font-mono-tech overflow-hidden rounded-md border text-[13px] leading-6"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
        >
          {rightLines.map((line, i) => (
            <div
              key={i}
              className="flex min-h-[24px] gap-3 px-3 whitespace-pre-wrap"
              style={
                line.type === 'added'
                  ? { backgroundColor: 'var(--diff-add-bg)', color: 'var(--diff-add-fg)' }
                  : line.type === 'empty'
                    ? { backgroundColor: 'var(--bg-subtle)' }
                    : { color: 'var(--text-primary)' }
              }
            >
              <span className="w-5 shrink-0 select-none opacity-60">{line.type === 'added' ? '+' : ''}</span>
              <span className="break-words">{line.text}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="font-mono-tech overflow-x-auto rounded-md border text-[13px] leading-6"
      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
    >
      {changes.map((part, partIdx) => {
        const lines = part.value.replace(/\n$/, '').split('\n');
        return lines.map((line, lineIdx) => (
          <div
            key={`${partIdx}-${lineIdx}`}
            className="flex gap-3 px-3 whitespace-pre-wrap"
            style={
              part.added
                ? { backgroundColor: 'var(--diff-add-bg)', color: 'var(--diff-add-fg)' }
                : part.removed
                  ? { backgroundColor: 'var(--diff-del-bg)', color: 'var(--diff-del-fg)' }
                  : { color: 'var(--text-primary)' }
            }
          >
            <span className="w-4 shrink-0 select-none opacity-70">
              {part.added ? '+' : part.removed ? '−' : ' '}
            </span>
            <span className="break-words">{line}</span>
          </div>
        ));
      })}
    </div>
  );
}
