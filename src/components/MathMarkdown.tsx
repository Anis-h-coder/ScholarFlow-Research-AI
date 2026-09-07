import React, { useMemo } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { ErrorBoundary } from './ErrorBoundary';

interface MathMarkdownProps {
  content: string;
  className?: string;
}

/**
 * Normalizes academic markdown content:
 * - Fixes single-line or glued markdown tables (splits rows glued with "| |")
 * - Ensures markdown tables have blank line padding so parsers recognize them
 * - Ensures major numbered sections (e.g. "3. Title") render as headings instead of flat lists
 * - Normalizes LaTeX expressions to standard $ / $$ syntax supported by remark-math & rehype-katex:
 *   - Converts \[ ... \] to $$ ... $$ (display math)
 *   - Converts \( ... \) to $ ... $ (inline math)
 *   - Ensures $$ block equations have surrounding line breaks for KaTeX display math
 */
function normalizeContent(text: string): string {
  if (!text || typeof text !== 'string') return '';

  let res = String(text);

  // 1. Remove administrative memo header lines if present (e.g. **To:**, **From:**, etc.)
  res = res.replace(/^(\s*\*\*(?:To|From|Date|Subject):?\*\*:?[^\n]*\n*)+/gim, '');
  res = res.replace(/\*\*(?:To|From|Date|Subject):?\*\*:?[^\n]*\n?/gim, '');
  res = res.replace(/^[ \t]*---[ \t]*\n+/gm, '');

  // 2. Fix glued table rows where multiple rows are compressed onto a single line
  const lines = res.split('\n');
  const processedLines: string[] = [];

  for (let line of lines) {
    if (line.includes('|') && (line.includes('---') || /\|\s*\|\s*/.test(line))) {
      const fixedLine = line.replace(/\|\s*\|\s*(?=[:\-]{2,}|[A-Za-z0-9_*#`$\(\[])/g, '|\n| ');
      processedLines.push(fixedLine);
    } else {
      processedLines.push(line);
    }
  }
  res = processedLines.join('\n');

  // Ensure tables have an empty line before and after
  res = res.replace(/([^\n])\n(\|[^\n]+\|\n\|[\s:\-\|]+\|)/g, '$1\n\n$2');

  // 3. Ensure numbered sections render as structured headings if they are plain lines
  res = res.replace(/^(\d+\.\s+[A-Z][^\n]+)$/gm, '### $1');

  // 4. LaTeX conversions
  // Convert \[ ... \] to $$ ... $$
  res = res.replace(/\\\[([\s\S]*?)\\\]/g, (_match, p1) => {
    return `\n\n$$\n${p1.trim()}\n$$\n\n`;
  });

  // Convert \( ... \) to $ ... $
  res = res.replace(/\\\(([\s\S]*?)\\\)/g, (_match, p1) => {
    return `$${p1.trim()}$`;
  });

  // Ensure $$ ... $$ display equations are placed on their own block lines
  res = res.replace(/\$\$([\s\S]*?)\$\$/g, (_match, p1) => {
    return `\n\n$$\n${p1.trim()}\n$$\n\n`;
  });

  return res;
}

export const MathMarkdown: React.FC<MathMarkdownProps> = ({
  content,
  className = 'markdown-body',
}) => {
  const processedContent = useMemo(() => normalizeContent(content), [content]);

  if (!processedContent) {
    return null;
  }

  const fallbackView = (
    <div className={`${className} whitespace-pre-wrap text-slate-800`}>
      {processedContent}
    </div>
  );

  return (
    <ErrorBoundary fallback={fallbackView}>
      <div className={className}>
        <Markdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeKatex, { output: 'html', throwOnError: false, strict: false }]]}
          components={{
            table: ({ node, ...props }) => (
              <div className="overflow-x-auto my-3 rounded-lg border border-slate-200 shadow-2xs">
                <table className="min-w-full text-xs border-collapse" {...props} />
              </div>
            ),
            thead: ({ node, ...props }) => (
              <thead className="bg-slate-100/90 border-b border-slate-200" {...props} />
            ),
            th: ({ node, ...props }) => (
              <th
                className="px-3.5 py-2.5 text-left text-[11px] font-bold text-slate-800 uppercase tracking-wider border-r last:border-r-0 border-slate-200 whitespace-nowrap"
                {...props}
              />
            ),
            td: ({ node, ...props }) => (
              <td
                className="px-3.5 py-2 text-xs text-slate-700 border-b last:border-b-0 border-r last:border-r-0 border-slate-200 align-top"
                {...props}
              />
            ),
            tr: ({ node, ...props }) => (
              <tr className="even:bg-slate-50/60 hover:bg-slate-50 transition-colors" {...props} />
            ),
          }}
        >
          {processedContent}
        </Markdown>
      </div>
    </ErrorBoundary>
  );
};

export default MathMarkdown;

