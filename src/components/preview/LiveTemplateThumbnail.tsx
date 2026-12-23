import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CVState, TemplateId } from '../../types/cv';
import { DEFAULT_PROFILE_PHOTO_URL, createSampleState } from '../../store/cvState';
import { CVPreviewRenderer } from './CVPreviewRenderer';

interface LiveTemplateThumbnailProps {
  templateId: TemplateId;
  state: CVState;
  flush?: boolean;
}

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

/**
 * Replaces raw `[type here: ...]` prompt tokens ONLY inside miniature gallery previews
 * so mini A4 cards look crisp, dense, and publication-ready without mutating the user's draft.
 */
function sanitizePreviewText(raw: string, fallback = ''): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (/^\[type here:[^\]]*\]$/i.test(trimmed)) {
    return fallback;
  }

  return trimmed.replace(/\[type here:\s*([^\]]+)\]/gi, (_match, label: string) => {
    const key = label.toLowerCase();
    if (key.includes('start year') || key.includes('start date')) return '2020';
    if (key.includes('graduation') || key.includes('end year') || key.includes('end date')) {
      return '2019';
    }
    if (key.includes('metric') || key.includes('achievement')) {
      return '35% faster client delivery';
    }
    if (key.includes('linkedin') || key.includes('portfolio')) {
      return 'linkedin.com/in/shikkat-shuvo';
    }
    if (key.includes('institution')) return 'University of Dhaka';
    if (key.includes('company')) return 'SANAF CREATIVE';
    return fallback;
  });
}

function isStateMostlyEmpty(state: CVState): boolean {
  const nameClean = sanitizePreviewText(state.personal.fullName, '');
  const roleClean = sanitizePreviewText(state.personal.jobTitle, '');
  const expClean = state.experience.some(
    (e) =>
      Boolean(sanitizePreviewText(e.jobTitle, '')) ||
      Boolean(sanitizePreviewText(e.employer, ''))
  );
  return !nameClean && !roleClean && !expClean;
}

function buildThumbnailState(state: CVState, templateId: TemplateId): CVState {
  const sample = createSampleState();
  const source = isStateMostlyEmpty(state) ? sample : state;

  const experience =
    source.experience.length > 0
      ? source.experience.map((item, idx) => ({
          ...item,
          jobTitle: sanitizePreviewText(
            item.jobTitle,
            idx === 0 ? 'Proprietor / CEO' : 'Executive Director'
          ),
          employer: sanitizePreviewText(
            item.employer,
            idx === 0 ? 'SANAF CREATIVE' : 'GALAXY TRAVEL CONSULTANCY'
          ),
          city: sanitizePreviewText(item.city, idx === 0 ? 'Dhaka' : 'Niketon, Gulshan-1, Dhaka'),
          country: sanitizePreviewText(item.country, 'Bangladesh'),
          startDate: sanitizePreviewText(item.startDate, idx === 0 ? '2020' : '2018'),
          endDate: sanitizePreviewText(item.endDate, item.isPresent ? '' : '2021'),
          highlights: sanitizePreviewText(
            item.highlights,
            idx === 0
              ? '- Directed digital branding, web application development, and client delivery with 35% faster turnaround.\n- Designed responsive web tools and brand identity systems focused on clarity and speed.'
              : '- Led agency operations, travel consultancy workflows, and stakeholder partnerships across international markets.'
          ),
        }))
      : sample.experience.map((item, idx) => ({
          ...item,
          startDate: idx === 0 ? '2020' : '2018',
          highlights: sanitizePreviewText(item.highlights),
        }));

  const education =
    source.education.length > 0
      ? source.education.map((item) => ({
          ...item,
          degree: sanitizePreviewText(item.degree, 'Bachelor of Business Administration'),
          institution: sanitizePreviewText(item.institution, 'University of Dhaka'),
          location: sanitizePreviewText(item.location, 'Dhaka, Bangladesh'),
          startDate: sanitizePreviewText(item.startDate, '2015'),
          endDate: sanitizePreviewText(item.endDate, '2019'),
          highlights: sanitizePreviewText(item.highlights, ''),
        }))
      : sample.education.map((item) => ({
          ...item,
          institution: 'University of Dhaka',
          startDate: '2015',
          endDate: '2019',
        }));

  const skills =
    source.skills.some((s) => Boolean(sanitizePreviewText(s.name, '')))
      ? source.skills
          .map((s) => ({
            ...s,
            name: sanitizePreviewText(s.name, ''),
          }))
          .filter((s) => Boolean(s.name))
      : sample.skills;

  const motherTongues = sanitizePreviewText(source.languages.motherTongues, 'Bengali');
  const foreignLanguages =
    source.languages.foreignLanguages.length > 0
      ? source.languages.foreignLanguages
      : sample.languages.foreignLanguages;

  return {
    ...source,
    personal: {
      ...source.personal,
      photoDataUrl:
        source.personal.photoDataUrl ||
        (source.personal.photoRemoved ? '' : DEFAULT_PROFILE_PHOTO_URL),
      fullName: sanitizePreviewText(source.personal.fullName, 'SHIKKAT HOSSAIN SHUVO'),
      jobTitle: sanitizePreviewText(
        source.personal.jobTitle,
        'Proprietor / CEO — Operations & Management'
      ),
      email: sanitizePreviewText(source.personal.email, 'sshikkat@gmail.com'),
      phone: sanitizePreviewText(source.personal.phone, '+880 1988090202'),
      address: sanitizePreviewText(source.personal.address, 'H-10, Road-10, Niketon, Gulshan-1'),
      city: sanitizePreviewText(source.personal.city, 'Dhaka-1212'),
      country: sanitizePreviewText(source.personal.country, 'Bangladesh'),
      nationality: sanitizePreviewText(source.personal.nationality, 'Bangladeshi'),
      linkedin: sanitizePreviewText(source.personal.linkedin, 'linkedin.com/in/shikkat-shuvo'),
    },
    summary: sanitizePreviewText(
      source.summary,
      'Accomplished Proprietor & Operations Manager driving reliable business growth, digital workflow excellence, and high-performance team leadership.'
    ),
    experience,
    education,
    skills,
    languages: {
      motherTongues,
      foreignLanguages,
    },
    projects:
      source.projects.length > 0
        ? source.projects.map((p) => ({
            ...p,
            name: sanitizePreviewText(p.name, 'CareerCanvas — Modern Resume & CV Studio'),
            description: sanitizePreviewText(p.description, ''),
          }))
        : sample.projects,
    settings: {
      ...state.settings,
      template: templateId,
      fontSize: 'compact',
      showHeaderBanner: false,
      pageBreakBeforeIds: [],
    },
  };
}

/**
 * True-to-scale miniature A4 resume thumbnail.
 * Renders the actual 794×1123px A4 CVPreviewRenderer and scales it cleanly
 * to the card width via CSS transform so every layout, sidebar, column,
 * and micro-typographic detail fits proportionally without zoomed-in blocks or clipping.
 */
export const LiveTemplateThumbnail: React.FC<LiveTemplateThumbnailProps> = React.memo(
  ({ templateId, state, flush = false }) => {
    const frameRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState<number>(0.29);

    const previewState = useMemo(
      () => buildThumbnailState(state, templateId),
      [state, templateId]
    );

    const measure = () => {
      const node = frameRef.current;
      if (!node) return;
      const w = node.getBoundingClientRect().width;
      if (w > 20) {
        setScale(w / A4_WIDTH_PX);
      }
    };

    useLayoutEffect(() => {
      measure();
    }, []);

    useEffect(() => {
      const node = frameRef.current;
      if (!node || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const w = entry.contentRect.width;
        if (w > 20) {
          setScale(w / A4_WIDTH_PX);
        }
      });
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    return (
      <div
        ref={frameRef}
        className={`relative w-full aspect-[210/297] overflow-hidden bg-white select-none pointer-events-none ${
          flush
            ? ''
            : 'rounded-[2px] border border-[#2B207E]/18 shadow-[0_2px_8px_rgba(43,32,126,0.1)]'
        }`}
      >
        <div
          style={{
            width: `${A4_WIDTH_PX}px`,
            height: `${A4_HEIGHT_PX}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="absolute top-0 left-0 bg-white overflow-hidden"
        >
          <CVPreviewRenderer state={previewState} thumbnailMode />
        </div>
      </div>
    );
  }
);

LiveTemplateThumbnail.displayName = 'LiveTemplateThumbnail';
