'use client';

import React, { useRef, useState } from 'react';
import { Bold, CheckSquare, Code, Eye, Italic, Link2, List, Pencil } from 'lucide-react';
import { sanitizeSafeUrl } from '@/lib/utils';

interface MarkdownViewProps {
  content: string;
  className?: string;
  onToggleCheckbox?: (lineIndex: number, nextChecked: boolean) => void;
}

export function toggleMarkdownCheckboxLine(
  content: string,
  lineIndex: number,
  nextChecked: boolean
): string {
  const lines = content.split(/\r?\n/);
  if (lineIndex < 0 || lineIndex >= lines.length) return content;
  const line = lines[lineIndex];
  if (!/^(\s*)-\s+\[( |x|X)\](\s+.*)?$/.test(line)) return content;
  lines[lineIndex] = line.replace(
    /^(\s*-\s+\[)( |x|X)(\])/,
    `$1${nextChecked ? 'x' : ' '}$3`
  );
  return lines.join('\n');
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={keyIdx++} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={keyIdx++} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={keyIdx++}
          className="rounded bg-slate-800/90 px-1 py-0.5 font-mono text-[11px] text-sky-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (m) {
        const safe = sanitizeSafeUrl(m[2]);
        if (safe) {
          parts.push(
            <a
              key={keyIdx++}
              href={safe}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-sky-200"
              style={{ color: 'var(--cl-accent)' }}
            >
              {m[1]}
            </a>
          );
        } else {
          parts.push(m[1]);
        }
      } else {
        parts.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownView({
  content,
  className = '',
  onToggleCheckbox,
}: MarkdownViewProps) {
  if (!content.trim()) {
    return <p className="text-xs italic text-slate-500">Brak opisu.</p>;
  }

  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blok kodu ```
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      elements.push(
        <pre
          key={`code-${i}`}
          className="overflow-x-auto rounded-lg border border-slate-800 bg-[#070a10] p-3 font-mono text-xs text-sky-200"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${i}`} className="pt-1 text-xs font-bold uppercase tracking-wider text-sky-300">
          {renderInline(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className="pt-1 text-sm font-bold text-white">
          {renderInline(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={`h1-${i}`} className="pt-1 text-base font-bold text-white">
          {renderInline(line.slice(2))}
        </h2>
      );
    } else if (/^-\s+\[( |x|X)\]\s+/.test(line)) {
      const lineIdx = i;
      const checked = /^-\s+\[(x|X)\]/.test(line);
      const label = line.replace(/^-\s+\[( |x|X)\]\s+/, '');
      elements.push(
        <label
          key={`chk-${i}`}
          className={`flex items-start gap-2 text-xs text-slate-200 ${
            onToggleCheckbox ? 'cursor-pointer select-none hover:text-white' : ''
          }`}
        >
          <input
            type="checkbox"
            checked={checked}
            readOnly={!onToggleCheckbox}
            onChange={
              onToggleCheckbox
                ? (e) => onToggleCheckbox(lineIdx, e.target.checked)
                : undefined
            }
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-emerald-400 ${
              onToggleCheckbox ? 'cursor-pointer' : ''
            }`}
          />
          <span className={checked ? 'line-through text-slate-400' : ''}>
            {renderInline(label)}
          </span>
        </label>
      );
    } else if (/^[-*]\s+/.test(line)) {
      elements.push(
        <li key={`li-${i}`} className="ml-4 list-disc text-xs text-slate-200 leading-relaxed">
          {renderInline(line.slice(2))}
        </li>
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="border-l-2 border-sky-500/60 pl-3 text-xs italic text-slate-300"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
    } else if (line.trim() === '') {
      elements.push(<div key={`br-${i}`} className="h-1.5" />);
    } else {
      elements.push(
        <p key={`p-${i}`} className="text-xs text-slate-200 leading-relaxed">
          {renderInline(line)}
        </p>
      );
    }
    i += 1;
  }

  return <div className={`space-y-1.5 ${className}`}>{elements}</div>;
}

interface MarkdownEditorProps {
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  rows = 5,
  maxLength = 2500,
  placeholder = 'Możesz używać Markdown: **pogrubienie**, `kod`, - lista, - [ ] checklista, [link](https://...)',
}: MarkdownEditorProps) {
  const [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertSnippet = (before: string, after = '') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next.slice(0, maxLength));
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700 bg-[#0b0e14]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#111622] px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={preview}
            onClick={() => insertSnippet('**', '**')}
            title="Pogrubienie"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={preview}
            onClick={() => insertSnippet('*', '*')}
            title="Kursywa"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={preview}
            onClick={() => insertSnippet('`', '`')}
            title="Kod w linii"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <Code className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={preview}
            onClick={() => insertSnippet('\n- ')}
            title="Lista punktowana"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={preview}
            onClick={() => insertSnippet('\n- [ ] ')}
            title="Checklista"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <CheckSquare className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={preview}
            onClick={() => insertSnippet('[opis](https://', ')')}
            title="Link"
            className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40"
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreview((prev) => !prev)}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
            preview
              ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
              : 'border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {preview ? <Pencil className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {preview ? 'Edycja' : 'Podgląd'}
        </button>
      </div>

      {preview ? (
        <div className="min-h-[110px] p-3">
          <MarkdownView content={value} />
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={rows}
          maxLength={maxLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-y bg-[#0b0e14] p-3 font-mono text-xs text-white focus:outline-none"
        />
      )}
    </div>
  );
}
