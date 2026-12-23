import React, { useRef, useState } from 'react';
import { Bold, Eye, Italic, List, Pencil } from 'lucide-react';
import { renderFormattedBlock } from '../../utils/markdown';

interface RichTextFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  rows?: number;
  bulletMode?: boolean;
  helperRight?: React.ReactNode;
}

/**
 * Lightweight WYSIWYG / Markdown editor supporting Bold (**text**), Italic (*text*),
 * Bullet Lists (- item), keyboard shortcuts (Ctrl/Cmd+B, Ctrl/Cmd+I), and inline preview.
 */
export const RichTextField: React.FC<RichTextFieldProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  bulletMode = false,
  helperRight,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [previewMode, setPreviewMode] = useState(false);

  const wrapSelection = (wrapper: '**' | '*') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    const placeholderText = wrapper === '**' ? 'bold text' : 'italic text';
    const content = selected || placeholderText;
    const next =
      value.slice(0, start) + wrapper + content + wrapper + value.slice(end);
    onChange(next);

    window.requestAnimationFrame(() => {
      el.focus();
      const selectStart = start + wrapper.length;
      const selectEnd = selectStart + content.length;
      el.setSelectionRange(selectStart, selectEnd);
    });
  };

  const toggleBulletList = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    // Expand to full lines covered by selection
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const nextNewline = value.indexOf('\n', end);
    const lineEnd = nextNewline === -1 ? value.length : nextNewline;

    const block = value.slice(lineStart, lineEnd);
    const lines = block ? block.split('\n') : [''];
    const allBulleted = lines.every((l) => l.trim().startsWith('- '));

    const transformed = lines
      .map((l) => {
        if (allBulleted) {
          return l.replace(/^\s*-\s+/, '');
        }
        if (!l.trim()) return '- ';
        return l.trim().startsWith('- ') ? l : `- ${l.trim()}`;
      })
      .join('\n');

    const next = value.slice(0, lineStart) + transformed + value.slice(lineEnd);
    onChange(next);

    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(lineStart, lineStart + transformed.length);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrapSelection('**');
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrapSelection('*');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label htmlFor={id} className="block text-xs font-semibold ef-ink-slate">
          {label}
        </label>
        {helperRight}
      </div>

      <div className="rounded-xl border border-[#DCD3E8] ef-input overflow-hidden focus-within:border-[#92400E] focus-within:ring-2 focus-within:ring-[#F5A000]/25 transition-colors">
        {/* Compact WYSIWYG Formatting Toolbar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#D6CEC2] ef-subtle px-2 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={previewMode}
              onClick={() => wrapSelection('**')}
              className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#D6CEC2] ef-card px-2 py-1 text-xs font-semibold ef-ink hover:border-[#92400E] disabled:opacity-40 cursor-pointer"
              title="Bold (Ctrl/Cmd + B)"
            >
              <Bold className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bold</span>
            </button>
            <button
              type="button"
              disabled={previewMode}
              onClick={() => wrapSelection('*')}
              className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#D6CEC2] ef-card px-2 py-1 text-xs font-semibold ef-ink hover:border-[#92400E] disabled:opacity-40 cursor-pointer"
              title="Italic (Ctrl/Cmd + I)"
            >
              <Italic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Italic</span>
            </button>
            <button
              type="button"
              disabled={previewMode}
              onClick={toggleBulletList}
              className="btn-tactile inline-flex items-center gap-1 rounded-md border-[#D6CEC2] ef-card px-2 py-1 text-xs font-semibold ef-ink hover:border-[#92400E] disabled:opacity-40 cursor-pointer"
              title="Toggle Bullet List"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bullets</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className={`btn-tactile inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer ${
              previewMode
                ? 'border-[#92400E] bg-[#FEF3C7] text-[#1C1917]'
                : 'border-[#D6CEC2] ef-card ef-ink-muted hover:ef-ink'
            }`}
          >
            {previewMode ? (
              <>
                <Pencil className="w-3 h-3" />
                Edit
              </>
            ) : (
              <>
                <Eye className="w-3 h-3" />
                Formatted
              </>
            )}
          </button>
        </div>

        {previewMode ? (
          <div className="min-h-[96px] p-3 text-sm ef-ink ef-input">
            {value.trim() ? (
              renderFormattedBlock(value, { treatAllLinesAsBullets: bulletMode })
            ) : (
              <p className="text-xs ef-ink-muted">Nothing written yet.</p>
            )}
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            id={id}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full px-3 py-2.5 text-sm ef-input placeholder:text-[#78716C] focus:outline-none leading-relaxed resize-y border-0"
          />
        )}
      </div>
    </div>
  );
};
