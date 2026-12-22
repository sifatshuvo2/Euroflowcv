import React from 'react';

/**
 * Renders any plain text while highlighting `[type here]` / `[type here: ...]`
 * bracket placeholders in a subtle, light, readable badge style so users notice
 * user-specific fields (dates, company names, work years) immediately.
 */
export function renderTextWithTypeHere(text: string): React.ReactNode {
  if (!text) return null;
  if (!/\[type here(?::[^\]]*)?\]/i.test(text)) return text;

  const parts = text.split(/(\[type here(?::[^\]]*)?\])/gi);
  return parts.map((part, idx) => {
    if (/^\[type here(?::[^\]]*)?\]$/i.test(part)) {
      return (
        <span
          key={idx}
          className="inline-block rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-1 py-0 text-[#94A3B8] font-normal italic"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Safely renders inline lightweight markdown (**bold** and *italic*) plus
 * subtle light `[type here]` bracket highlights into React nodes
 * without ever using dangerouslySetInnerHTML.
 */
export function renderFormattedInline(text: string): React.ReactNode[] {
  if (!text) return [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[type here(?::[^\]]*)?\])/gi;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (/^\[type here(?::[^\]]*)?\]$/i.test(part)) {
      return (
        <span
          key={idx}
          className="inline-block rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-1 text-[#94A3B8] font-normal italic"
        >
          {part}
        </span>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#141B24]">
          {renderTextWithTypeHere(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {renderTextWithTypeHere(part.slice(1, -1))}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Parses a text block supporting both prose paragraphs and markdown bullet lines (- / * / •)
 * along with **bold**, *italic*, and light `[type here]` bracket highlights.
 */
export function renderFormattedBlock(
  text: string,
  options?: { treatAllLinesAsBullets?: boolean; className?: string }
): React.ReactNode {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  if (options?.treatAllLinesAsBullets) {
    return (
      <ul className={`list-disc pl-4 space-y-0.5 text-[#334155] leading-snug ${options.className || ''}`}>
        {lines.map((line, idx) => {
          const clean = line.replace(/^([-•*]|\d+\.)\s+/, '');
          return <li key={idx}>{renderFormattedInline(clean)}</li>;
        })}
      </ul>
    );
  }

  // Group contiguous bullet lines into <ul> blocks and non-bullet lines into <p>
  const blocks: Array<{ type: 'paragraph' | 'list'; items: string[] }> = [];

  for (const line of lines) {
    const isBullet = /^([-•*]|\d+\.)\s+/.test(line);
    if (isBullet) {
      const clean = line.replace(/^([-•*]|\d+\.)\s+/, '');
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'list') {
        last.items.push(clean);
      } else {
        blocks.push({ type: 'list', items: [clean] });
      }
    } else {
      blocks.push({ type: 'paragraph', items: [line] });
    }
  }

  return (
    <div className={`space-y-1.5 ${options?.className || ''}`}>
      {blocks.map((block, bIdx) =>
        block.type === 'list' ? (
          <ul key={bIdx} className="list-disc pl-4 space-y-0.5 text-[#2D3748] leading-snug">
            {block.items.map((item, iIdx) => (
              <li key={iIdx}>{renderFormattedInline(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={bIdx} className="text-[#2D3748] leading-relaxed">
            {renderFormattedInline(block.items[0])}
          </p>
        )
      )}
    </div>
  );
}
