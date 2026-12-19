import React from 'react';
import katex from 'katex';

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * Renders Vietnamese prose mixed with inline KaTeX ($...$), block KaTeX ($$...$$),
 * bold (**...**), and newlines cleanly without dangerous HTML injection outside KaTeX.
 */
export const RichText: React.FC<RichTextProps> = ({ text, className = '' }) => {
  if (!text) return null;

  const lines = text.split('\n');

  const renderInline = (segment: string, keyPrefix: string) => {
    // Tokenize $$...$$, $...$, **...**, and *...*
    const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*]+?\*\*|\*[^*\n]+?\*)/g;
    const parts = segment.split(regex);

    return parts.map((part, idx) => {
      if (!part) return null;
      const key = `${keyPrefix}-${idx}`;

      if (part.startsWith('$$') && part.endsWith('$$')) {
        const expr = part.slice(2, -2).trim();
        try {
          const html = katex.renderToString(expr, {
            displayMode: true,
            throwOnError: false,
            strict: false,
          });
          return (
            <span
              key={key}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return <code key={key}>{expr}</code>;
        }
      }

      if (part.startsWith('$') && part.endsWith('$')) {
        const expr = part.slice(1, -1).trim();
        try {
          const html = katex.renderToString(expr, {
            displayMode: false,
            throwOnError: false,
            strict: false,
          });
          return (
            <span
              key={key}
              className="inline-block align-baseline"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          return <code key={key}>{expr}</code>;
        }
      }

      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={key} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={key} className="italic">
            {part.slice(1, -1)}
          </em>
        );
      }

      return <React.Fragment key={key}>{part}</React.Fragment>;
    });
  };

  return (
    <span className={className}>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {renderInline(line, `l${i}`)}
          {i < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </span>
  );
};
