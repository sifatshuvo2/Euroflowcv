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
import { getReadableTextOnBg } from '../../utils/colorContrast';

interface TemplatePickerModalProps {
  isOpen: boolean;
  state: CVState;
  onClose: () => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onChangeAccent: (hex: string) => void;
  hiddenTemplateIds?: TemplateId[];
}

/**
 * Full-featured Template Picker Modal displaying FlowCV-style
 * visual A4 resume miniatures populated with the user's current CV data.
 */
export const TemplatePickerModal: React.FC<TemplatePickerModalProps> = ({
  isOpen,
  state,
  onClose,
  onSelectTemplate,
  onChangeAccent,
  hiddenTemplateIds = [],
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

  const activeCatalog = useMemo(() => {
    const hiddenSet = new Set(hiddenTemplateIds);
    const filtered = TEMPLATE_CATALOG.filter((tpl) => !hiddenSet.has(tpl.id));
    return filtered.length > 0 ? filtered : TEMPLATE_CATALOG;
  }, [hiddenTemplateIds]);

  const categoryCounts = useMemo(() => {
    const counts: Record<TemplateCategory, number> = {
      all: activeCatalog.length,
      simple: 0,
      pro: 0,
      latest: 0,
      popular: 0,
      photo: 0,
      compact: 0,
    };
    activeCatalog.forEach((tpl) => {
      tpl.categories.forEach((c) => {
        if (counts[c] !== undefined) {
          counts[c] += 1;
        }
      });
    });
    return counts;
  }, [activeCatalog]);

  if (!isOpen) return null;

  const visibleTemplates =
    categoryFilter === 'all'
      ? activeCatalog
      : activeCatalog.filter((tpl) => tpl.categories.includes(categoryFilter));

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#372516]/50 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl border border-[var(--border-warm)] ef-workspace shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Clean Light Header */}
        <div className="ef-card border-b border-[var(--border-warm)] px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F4E77] border border-[#0A3856] text-white flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4 text-[#FBD271]" />
            </div>
            <div className="min-w-0">
              <h2
                id="template-picker-modal-title"
                className="font-display text-base sm:text-lg font-bold text-[#372516] tracking-tight truncate"
              >
                Choose a Modern Resume Template
              </h2>
              <p className="text-xs text-[#6B5544] truncate">
                Live miniature previews using your current CV data — click any layout to apply instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-xl p-2 border-[var(--border-warm)] ef-subtle text-[#372516] hover:bg-[#EDE6DA] cursor-pointer shrink-0"
            aria-label="Close Template Gallery"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Bar + Instant Accent Swatch Strip */}
        <div className="ef-card border-b border-[var(--border-warm)] px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="ef-subplate-gray rounded-xl p-1 flex items-center gap-1.5 min-w-max sm:min-w-0 sm:flex-wrap">
              {TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-[10px] border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FBD271] text-[#372516] border-[#C99B3B]/80'
                        : 'bg-[#FAF8F5] text-[#6B5544] border-[#E0D5C5] hover:text-[#372516] hover:bg-white'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#372516]' : 'text-[#6B5544]'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Accent Swatches */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-[#372516] mr-1 whitespace-nowrap">Accent:</span>
            {ACCENT_PRESETS.map((preset) => {
              const active =
                state.settings.accentColor.toLowerCase() === preset.hex.toLowerCase();
              const checkColor = getReadableTextOnBg(preset.hex);
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => onChangeAccent(preset.hex)}
                  title={preset.name}
                  aria-label={`Set accent color to ${preset.name}`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center shrink-0 ${
                    active
                      ? 'border-[#372516] scale-110 shadow-xs'
                      : 'border-white ring-1 ring-[#D8C7B2] hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" style={{ color: checkColor }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Miniature A4 Resume Card Grid */}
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
                      ? 'ef-subplate-lemon border-[#C99B3B] ring-2 ring-[#0F4E77]/35 shadow-md'
                      : 'ef-card border-[#D8C7B2] hover:border-[#0F4E77] hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  <div className="relative w-full">
                    <LiveTemplateThumbnail templateId={tpl.id} state={state} />
                    {active ? (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-[#FBD271] border border-[#C99B3B] px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase text-[#372516] shadow-sm">
                        <Check className="w-3 h-3 text-[#372516]" />
                        Active
                      </span>
                    ) : (
                      <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg bg-[#0F4E77] border border-[#0A3856] px-3 py-1 text-[11px] font-bold text-white shadow-sm whitespace-nowrap">
                        Use Template
                      </span>
                    )}
                  </div>

                  <div className="mt-3 px-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold tracking-wider uppercase text-[#372516]">
                        {tpl.uppercaseTitle}
                      </span>
                      <span className="text-[10px] font-bold text-[#0F4E77] truncate">
                        {tpl.categoryLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B5544] mt-1 leading-snug line-clamp-2">
                      {tpl.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="ef-card border-t border-[var(--border-warm)] px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <span className="text-xs text-[#6B5544]">
            Showing <strong className="text-[#372516] font-mono-tabular">{visibleTemplates.length}</strong> of{' '}
            <strong className="text-[#372516] font-mono-tabular">{activeCatalog.length}</strong> live editable A4 templates
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-xl border-[#C99B3B] bg-[#FBD271] px-4 py-2 text-xs font-bold text-[#372516] hover:bg-[#F5C553] cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
