import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CVState, TemplateId } from '../../types/cv';
import { createSampleState } from '../../store/cvState';
import { CVPreviewRenderer } from './CVPreviewRenderer';

const A4_WIDTH_PX = 794;
const SAMPLE_FALLBACK = createSampleState();

interface LiveTemplateThumbnailProps {
  templateId: TemplateId;
  state: CVState;
}

function hasUsableCVContent(state: CVState): boolean {
  return Boolean(
    state.personal.fullName.trim() ||
      state.personal.jobTitle.trim() ||
      state.summary.trim() ||
      state.experience.length > 0 ||
      state.education.length > 0
  );
}

/**
 * Renders a TRUE scaled-down live A4 resume miniature using CSS transform: scale(...)
 * of the actual CVPreviewRenderer — zero fake wireframes or abstract placeholder boxes.
 * Uses IntersectionObserver lazy-mounting so 20+ live A4 cards scroll smoothly at 60fps.
 */
export const LiveTemplateThumbnail: React.FC<LiveTemplateThumbnailProps> = React.memo(
  ({ templateId, state }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState<number>(0.24);
    const [shouldMount, setShouldMount] = useState<boolean>(false);

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const update = () => {
        const w = el.clientWidth;
        if (w > 0) {
          setScale(w / A4_WIDTH_PX);
        }
      };
      update();

      const resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(el);

      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setShouldMount(true);
            io.disconnect();
          }
        },
        { rootMargin: '320px 0px' }
      );
      io.observe(el);

      return () => {
        resizeObserver.disconnect();
        io.disconnect();
      };
    }, []);

    const previewState = useMemo<CVState>(() => {
      const base = hasUsableCVContent(state) ? state : SAMPLE_FALLBACK;
      return {
        ...base,
        personal: {
          ...base.personal,
          hidePhoto: state.personal.hidePhoto,
          photoZoom: state.personal.photoZoom,
        },
        settings: {
          ...base.settings,
          template: templateId,
          accentColor: state.settings.accentColor,
          colorZones: state.settings.colorZones,
          fontFamily: state.settings.fontFamily,
          showEuropassBadge: state.settings.showEuropassBadge,
          pageBreakBeforeIds: [],
        },
      };
    }, [state, templateId]);

    return (
      <div
        ref={containerRef}
        className="relative w-full aspect-[210/297] overflow-hidden bg-white rounded-lg border border-[#DCE2E8] select-none pointer-events-none"
      >
        {shouldMount ? (
          <div
            style={{
              width: `${A4_WIDTH_PX}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            <CVPreviewRenderer state={previewState} smartTightenLevel={0} />
          </div>
        ) : (
          <div className="w-full h-full bg-[#F8FAFC]" />
        )}
      </div>
    );
  }
);

LiveTemplateThumbnail.displayName = 'LiveTemplateThumbnail';
