import React, { useEffect, useMemo, useState } from 'react';
import { Check, LayoutTemplate, X } from 'lucide-react';
import {
  ACCENT_PRESETS,
  CVState,
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  TemplateId,
} from '../../types/cv';
import { LiveTemplateThumbnail } from '../preview/LiveTemplateThumbnail';

interface TemplatePickerModalProps {
  isOpen: boolean;
  state: CVState;
  onClose: () => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onChangeAccent: (hex: string) => void;
}

/**
 * FlowCV-style full-featured Template Picker Modal displaying true scaled-down
 * live A4 resume miniatures populated with the user's current CV data.
 */
export const TemplatePickerModal: React.FC<TemplatePickerModalProps> = ({
  isOpen,
  state,
  onClose,
  onSelectTemplate,
  onChangeAccent,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<TemplateCategory>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const categoryCounts = useMemo(() => {
    const counts: Record<TemplateCategory, number> = {
      all: TEMPLATE_CATALOG.length,
      popular: 0,
      simple: 0,
      modern: 0,
      europass: 0,
      photo: 0,
      compact: 0,
    };
    TEMPLATE_CATALOG.forEach((tpl) => {
      tpl.categories.forEach((c) => {
        counts[c] += 1;
      });
    });
    return counts;
  }, []);

  if (!isOpen) return null;

  const visibleTemplates =
    categoryFilter === 'all'
      ? TEMPLATE_CATALOG
      : TEMPLATE_CATALOG.filter((tpl) => tpl.categories.includes(categoryFilter));

  const handlePick = (templateId: TemplateId) => {
    onSelectTemplate(templateId);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-picker-modal-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141B24]/50 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl border border-[#CBD5E1] bg-[#DCE0E5] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Clean Light Header with Deep Slate Blue Identity */}
        <div className="bg-white border-b border-[#E2E8F0] px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4 text-[#25B9C5]" />
            </div>
            <div className="min-w-0">
              <h2
                id="template-picker-modal-title"
                className="font-display text-base sm:text-lg font-bold text-[#1E3A5F] tracking-tight truncate"
              >
                Choose a CV &amp; Europass Template
              </h2>
              <p className="text-xs text-[#64748B] truncate">
                Live miniature previews using your current CV data — click any template to apply instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#64748B] hover:bg-[#F4F6F8] hover:text-[#141B24] transition-colors cursor-pointer shrink-0"
            aria-label="Close Template Gallery"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FlowCV Category Filter Pill Bar + Instant Accent Swatch Strip */}
        <div className="bg-white border-b border-[#CBD5E1] px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="flex items-center gap-1.5 min-w-max sm:min-w-0 sm:flex-wrap">
              {TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-xs'
                        : 'bg-[#F4F6F8] text-[#4A5568] border-[#E2E8F0] hover:border-[#0F5C6E]/60 hover:text-[#1E3A5F] hover:bg-white'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#25B9C5]' : 'text-[#64748B]'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Accent Swatches (updates all miniatures immediately) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-[#64748B] mr-1 whitespace-nowrap">Accent:</span>
            {ACCENT_PRESETS.map((preset) => {
              const active =
                state.settings.accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => onChangeAccent(preset.hex)}
                  title={preset.name}
                  aria-label={`Set accent color to ${preset.name}`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center shrink-0 ${
                    active
                      ? 'border-[#25B9C5] scale-110 shadow-xs'
                      : 'border-white ring-1 ring-[#CBD5E1] hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && <Check className="w-3 h-3 text-white drop-shadow-xs" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Miniature A4 Resume Card Grid (2 cols mobile/tablet, 3 cols desktop) */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-5 sm:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {visibleTemplates.map((tpl) => {
              const active = state.settings.template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handlePick(tpl.id)}
                  aria-pressed={active}
                  className={`group text-left rounded-2xl border p-3 transition-all duration-150 cursor-pointer flex flex-col ${
                    active
                      ? 'border-[#25B9C5] bg-white ring-2 ring-[#25B9C5]/40 shadow-md'
                      : 'border-[#DCE2E8] bg-white hover:border-[#0F5C6E]/70 hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  {/* True Scaled-Down Live A4 Resume Miniature */}
                  <div className="relative w-full">
                    <LiveTemplateThumbnail templateId={tpl.id} state={state} />
                    {active ? (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-[#1E3A5F] px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase text-white shadow-sm">
                        <Check className="w-3 h-3 text-[#25B9C5]" />
                        Active
                      </span>
                    ) : (
                      <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg bg-[#F5A000] px-3 py-1 text-[11px] font-bold text-[#141B24] shadow-sm whitespace-nowrap">
                        Use Template
                      </span>
                    )}
                  </div>

                  {/* FlowCV-style Uppercase Template Title below card */}
                  <div className="mt-3 px-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold tracking-wider uppercase text-[#1E3A5F]">
                        {tpl.uppercaseTitle}
                      </span>
                      <span className="text-[10px] font-medium text-[#0F5C6E] truncate">
                        {tpl.categoryLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1 leading-snug line-clamp-2">
                      {tpl.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="bg-white border-t border-[#E2E8F0] px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <span className="text-xs text-[#64748B]">
            Showing <strong className="text-[#141B24] font-mono-tabular">{visibleTemplates.length}</strong> of{' '}
            <strong className="text-[#141B24] font-mono-tabular">{TEMPLATE_CATALOG.length}</strong> live editable A4 templates
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
