import React, { useEffect, useState } from 'react';

interface TypewriterBrandWordmarkProps {
  firstLetter: string;
  firstLetterColor: string;
  middleText: string;
  secondLetter: string;
  secondLetterColor: string;
  endText: string;
}

/**
 * Continuous looping typewriter wordmark for "CareerCanvas"
 * Keeps an invisible full-width spacer in the same CSS grid cell so the header
 * width never jumps while typing and deleting characters.
 */
export const TypewriterBrandWordmark: React.FC<TypewriterBrandWordmarkProps> = ({
  firstLetter,
  firstLetterColor,
  middleText,
  secondLetter,
  secondLetterColor,
  endText,
}) => {
  const fullText = `${firstLetter}${middleText}${secondLetter}${endText}`;
  const secondCIndex = firstLetter.length + middleText.length;

  const [count, setCount] = useState<number>(fullText.length);
  const [phase, setPhase] = useState<'pause-full' | 'deleting' | 'pause-empty' | 'typing'>('pause-full');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setCount(fullText.length);
      return;
    }

    let delay = 120;
    if (phase === 'pause-full') delay = 2200;
    else if (phase === 'deleting') delay = 58;
    else if (phase === 'pause-empty') delay = 420;
    else if (phase === 'typing') delay = 105;

    const timer = window.setTimeout(() => {
      if (phase === 'pause-full') {
        setPhase('deleting');
      } else if (phase === 'deleting') {
        if (count <= 1) {
          setCount(0);
          setPhase('pause-empty');
        } else {
          setCount((c) => c - 1);
        }
      } else if (phase === 'pause-empty') {
        setCount(1);
        setPhase('typing');
      } else {
        if (count >= fullText.length) {
          setPhase('pause-full');
        } else {
          setCount((c) => c + 1);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [count, phase, fullText.length, reducedMotion]);

  const visibleCount = reducedMotion ? fullText.length : count;

  const renderStyledSlice = (length: number) => {
    const chars = fullText.slice(0, length).split('');
    return chars.map((ch, idx) => {
      if (idx < firstLetter.length) {
        return (
          <span key={idx} className="font-extrabold" style={{ color: firstLetterColor }}>
            {ch}
          </span>
        );
      }
      if (idx >= secondCIndex && idx < secondCIndex + secondLetter.length) {
        return (
          <span key={idx} className="font-extrabold" style={{ color: secondLetterColor }}>
            {ch}
          </span>
        );
      }
      return <span key={idx}>{ch}</span>;
    });
  };

  return (
    <span className="inline-grid items-center font-display text-[17px] sm:text-[18px] font-bold tracking-tight text-[#2B207E] leading-none select-none">
      {/* Invisible full wordmark reserves exact fixed width to prevent header jitter */}
      <span aria-hidden="true" className="col-start-1 row-start-1 invisible whitespace-nowrap pr-[4px]">
        <span className="font-extrabold">{firstLetter}</span>
        <span>{middleText}</span>
        <span className="font-extrabold">{secondLetter}</span>
        <span>{endText}</span>
      </span>

      {/* Animated visible slice */}
      <span className="col-start-1 row-start-1 inline-flex items-baseline whitespace-nowrap" aria-label={fullText}>
        {renderStyledSlice(visibleCount)}
        {!reducedMotion && <span aria-hidden="true" className="typewriter-caret" />}
      </span>
    </span>
  );
};
