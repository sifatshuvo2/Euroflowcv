import React, { useEffect, useMemo, useState } from 'react';
import { Check, LayoutTemplate, Pipette, X } from 'lucide-react';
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
import { CustomColorPickerModal } from './CustomColorPickerModal';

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
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2B3221]/45 backdrop-blur-[4px] p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-slide-right w-full max-w-5xl rounded-[20px] border border-[var(--border-warm)] ef-workspace shadow-[0_24px_60px_rgba(28,23,18,0.2)] overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Light-Olive Frosted Header */}
        <div className="bg-gradient-to-b from-[#DFE8CE] to-[#EDF2E3] border-b border-[var(--border-warm)] px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl btn-mb-sea flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4 text-[#FBD271]" />
            </div>
            <div className="min-w-0">
              <h2
                id="template-picker-modal-title"
                className="font-display text-base sm:text-lg font-bold text-[#1C1712] tracking-tight truncate"
              >
                Choose a FlowCV-Style Template
              </h2>
              <p className="text-xs text-[#3A352D] truncate">
                True-to-scale miniature previews populated with your live CV data — click any layout to apply instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-mb-slate rounded-xl p-2 cursor-pointer shrink-0"
            aria-label="Close Template Gallery"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Bar + Instant Accent Swatch Strip */}
        <div className="bg-[#EBF0E0] border-b border-[var(--border-warm)] px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="ef-subplate-gray rounded-[14px] p-1 flex items-center gap-1 min-w-max sm:min-w-0 sm:flex-wrap">
              {TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'btn-mb-lemon'
                        : 'text-[#3A352D] hover:text-[#1C1712] hover:bg-white/55 border border-transparent'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#1C1712]' : 'text-[#3A352D]'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Accent Swatches + Custom Color button directly below */}
          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[#3A352D] mr-1 whitespace-nowrap">Accent:</span>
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
                        ? 'border-[#1C1712] scale-110 shadow-[0_0_0_2px_rgba(124,152,102,0.45)]'
                        : 'border-white/90 shadow-xs hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" style={{ color: checkColor }} />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setIsColorPickerOpen(true)}
              className="btn-mb-slate h-7 inline-flex items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold cursor-pointer self-start sm:self-end"
            >
              <span
                className="w-3.5 h-3.5 rounded-[3px] border border-[#1C1712]/25 shrink-0"
                style={{ backgroundColor: state.settings.accentColor }}
              />
              <Pipette className="w-3 h-3 text-[#1C1712] shrink-0" />
              <span>Custom Color</span>
              <span className="font-mono-tabular text-[10px] text-[#3A352D] uppercase">
                {state.settings.accentColor}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Miniature A4 Resume Card Grid */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-5 sm:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {visibleTemplates.map((tpl) => {
              const active = state.settings.template === tpl.id;
              return (
                <div key={tpl.id} className="flex flex-col min-w-0">
                  <div className="a4-stack-card">
                    <button
                      type="button"
                      onClick={() => handlePick(tpl.id)}
                      aria-pressed={active}
                      aria-label={tpl.shortName}
                      className={`w-full overflow-hidden rounded-[3px] border p-0 bg-white cursor-pointer ${
                        active
                          ? 'border-[#5F794B] ring-2 ring-[#7C9866]/50'
                          : 'border-[#1C1712]/18 hover:border-[#1D5F7A]/65'
                      }`}
                    >
                      <LiveTemplateThumbnail templateId={tpl.id} state={state} flush />
                    </button>
                  </div>
                  <span
                    className={`mt-2 block w-full text-center text-xs font-bold whitespace-nowrap overflow-hidden text-ellipsis ${
                      active ? 'text-[#2D4D24]' : 'text-[#1C1712]'
                    }`}
                  >
                    {tpl.shortName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="bg-gradient-to-b from-[#EDF2E3] to-[#E2EBD1] border-t border-[var(--border-warm)] px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <span className="text-xs text-[#3A352D]">
            Showing <strong className="text-[#1C1712] font-mono-tabular">{visibleTemplates.length}</strong> of{' '}
            <strong className="text-[#1C1712] font-mono-tabular">{activeCatalog.length}</strong> live editable A4 templates
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-mb-lemon rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>

      <CustomColorPickerModal
        isOpen={isColorPickerOpen}
        initialHex={state.settings.accentColor}
        onLivePreview={onChangeAccent}
        onApply={(hex) => {
          onChangeAccent(hex);
          setIsColorPickerOpen(false);
        }}
        onCancel={() => setIsColorPickerOpen(false)}
      />
    </div>
  );
};
