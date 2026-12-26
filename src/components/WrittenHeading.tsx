import React from 'react';

interface WrittenHeadingProps {
  id: string;
  text: string;
  as?: 'h2' | 'h3' | 'p';
  className?: string;
  registerChar: (key: string, el: HTMLSpanElement | null) => void;
  style?: React.CSSProperties;
}

// Splits text into word wrappers (no mid-word breaks) and individual character spans
// so the fountain pen can sweep across every character in real reading order.
export const WrittenHeading: React.FC<WrittenHeadingProps> = ({
  id,
  text,
  as = 'h2',
  className = '',
  registerChar,
  style,
}) => {
  const Tag = as;
  const tokens = text.split(/(\s+)/);
  let charIndex = 0;

  return (
    <Tag id={`heading-${id}`} className={className} style={style} aria-label={text}>
      {tokens.map((token, tIdx) => {
        if (/^\s+$/.test(token)) {
          return (
            <span key={`sp-${tIdx}`} aria-hidden="true">
              {token}
            </span>
          );
        }
        return (
          <span key={`wd-${tIdx}`} className="inline-block whitespace-nowrap">
            {Array.from(token).map((ch) => {
              const idx = charIndex++;
              const key = `${id}:${idx}`;
              return (
                <span
                  key={key}
                  ref={(el) => registerChar(key, el)}
                  data-write-char={key}
                  aria-hidden="true"
                  className="inline-block will-change-transform"
                  style={{
                    opacity: 0,
                    transform: 'translateY(3px)',
                    filter: 'blur(1.4px)',
                    transition:
                      'opacity 160ms ease-out, transform 200ms cubic-bezier(0.16,1,0.3,1), filter 160ms ease-out',
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
};
