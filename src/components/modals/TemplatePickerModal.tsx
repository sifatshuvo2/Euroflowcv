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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2B207E]/45 backdrop-blur-[4px] p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          {
            '--plate-c1': '#D74043',
            '--plate-c2': '#2B207E',
            '--plate-c3': '#6D428F',
            '--plate-radius': '20px',
          } as React.CSSProperties
        }
        className="modal-rim-plate w-full max-w-5xl my-auto max-h-[92vh]"
      >
        <div className="modal-rim-plate-inner">
        {/* Cohesive Coral-Indigo Header */}
        <div className="bg-gradient-to-r from-[#2B207E] via-[#6D428F] to-[#D74043] border-b border-white/15 px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-white/18 border border-white/30 flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2
                id="template-picker-modal-title"
                className="font-display text-base sm:text-lg font-bold text-white tracking-tight truncate"
              >
                Choose a FlowCV-Style Template
              </h2>
              <p className="text-xs text-white/85 truncate">
                True-to-scale miniature previews populated with your live CV data — click any layout to apply instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Close Template Gallery"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Bar + Instant Accent Swatch Strip */}
        <div className="bg-[#FCFBF5] border-b border-[var(--border-warm)] px-5 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                        : 'text-[#544B7D] hover:text-[#2B207E] hover:bg-white/55 border border-transparent'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#2B207E]' : 'text-[#544B7D]'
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
              <span className="text-[11px] font-bold text-[#544B7D] mr-1 whitespace-nowrap">Accent:</span>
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
                        ? 'border-[#2B207E] scale-110 shadow-[0_0_0_2px_rgba(109,66,143,0.45)]'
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
                className="w-3.5 h-3.5 rounded-[3px] border border-[#2B207E]/25 shrink-0"
                style={{ backgroundColor: state.settings.accentColor }}
              />
              <Pipette className="w-3 h-3 text-[#2B207E] shrink-0" />
              <span>Custom Color</span>
              <span className="font-mono-tabular text-[10px] text-[#544B7D] uppercase">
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
                      className={`w-full overflow-hidden rounded-[2px] border p-0 bg-white cursor-pointer ${
                        active
                          ? 'border-[#6D428F] ring-2 ring-[#6D428F]/45'
                          : 'border-[#2B207E]/18 hover:border-[#6D428F]/65'
                      }`}
                    >
                      <LiveTemplateThumbnail templateId={tpl.id} state={state} flush />
                    </button>
                  </div>
                  <span
                    className={`mt-2 block w-full text-center text-xs font-bold whitespace-nowrap overflow-hidden text-ellipsis ${
                      active ? 'text-[#6D428F]' : 'text-[#2B207E]'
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
        <div className="bg-gradient-to-b from-[#FCFBF5] to-[#F2ECF8] border-t border-[var(--border-warm)] px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <span className="text-xs text-[#544B7D]">
            Showing <strong className="text-[#2B207E] font-mono-tabular">{visibleTemplates.length}</strong> of{' '}
            <strong className="text-[#2B207E] font-mono-tabular">{activeCatalog.length}</strong> live editable A4 templates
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
