import React from 'react';

interface EuropassHeaderBadgeProps {
  accentColor: string;
  inverted?: boolean;
  compact?: boolean;
}

/**
 * Clean Europass-inspired standard header emblem with a 12-star ring and
 * crisp "europass · Curriculum Vitae" typographic mark.
 */
export const EuropassHeaderBadge: React.FC<EuropassHeaderBadgeProps> = ({
  accentColor,
  inverted = false,
  compact = false,
}) => {
  const stars = Array.from({ length: 12 }, (_, idx) => {
    const angle = (idx * 30 - 90) * (Math.PI / 180);
    const cx = 16 + Math.cos(angle) * 11;
    const cy = 16 + Math.sin(angle) * 11;
    return { cx, cy };
  });

  const starColor = inverted ? '#FCD34D' : accentColor;
  const textColor = inverted ? '#FFFFFF' : accentColor;
  const subColor = inverted ? 'rgba(255,255,255,0.82)' : '#4A5568';

  return (
    <div
      className={`flex items-center justify-between ${
        compact ? 'pb-1.5 mb-2' : 'pb-2 mb-3'
      } border-b`}
      style={{
        borderColor: inverted ? 'rgba(255,255,255,0.22)' : 'rgba(20, 27, 36, 0.12)',
      }}
    >
      <div className="flex items-center gap-2">
        <svg
          width={compact ? 22 : 26}
          height={compact ? 22 : 26}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle
            cx="16"
            cy="16"
            r="15"
            fill={inverted ? 'rgba(255,255,255,0.12)' : `${accentColor}12`}
          />
          {stars.map((s, i) => (
            <circle key={i} cx={s.cx} cy={s.cy} r="1.35" fill={starColor} />
          ))}
        </svg>
        <div className="flex items-baseline gap-2">
          <span
            className="font-display font-bold tracking-tight"
            style={{
              color: textColor,
              fontSize: compact ? '11.5px' : '13px',
            }}
          >
            europass
          </span>
          <span
            style={{
              color: subColor,
              fontSize: compact ? '9.5px' : '10.5px',
            }}
            className="font-medium"
          >
            Curriculum Vitae
          </span>
        </div>
      </div>
      <span
        className="font-mono-tabular"
        style={{
          color: subColor,
          fontSize: '9px',
        }}
      >
        EU Standard Format
      </span>
    </div>
  );
};
