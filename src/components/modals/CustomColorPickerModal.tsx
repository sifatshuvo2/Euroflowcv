import React, { useEffect, useRef, useState } from 'react';
import { Check, Pipette, X } from 'lucide-react';
import { getReadableTextOnBg } from '../../utils/colorContrast';

interface CustomColorPickerModalProps {
  isOpen: boolean;
  initialHex: string;
  onLivePreview?: (hex: string) => void;
  onApply: (hex: string) => void;
  onCancel: () => void;
}

const QUICK_SWATCHES = [
  '#0F4E77',
  '#1D5F7A',
  '#0D9488',
  '#89A377',
  '#94A3B8',
  '#CBD5E1',
  '#475569',
  '#1C1712',
  '#FBD271',
  '#E7BD8B',
  '#B45309',
  '#3B5998',
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return null;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const norm = normalizeHex(hex) ?? '#0F4E77';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h: h * 360, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (val: number) =>
    Math.round(clamp(val + m, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export const CustomColorPickerModal: React.FC<CustomColorPickerModalProps> = ({
  isOpen,
  initialHex,
  onLivePreview,
  onApply,
  onCancel,
}) => {
  const startHex = normalizeHex(initialHex) ?? '#0F4E77';
  const [hsv, setHsv] = useState<{ h: number; s: number; v: number }>(() => hexToHsv(startHex));
  const [hexInput, setHexInput] = useState<string>(startHex);
  const originalHexRef = useRef<string>(startHex);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const draggingSvRef = useRef(false);
  const draggingHueRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const norm = normalizeHex(initialHex) ?? '#0F4E77';
    originalHexRef.current = norm;
    setHsv(hexToHsv(norm));
    setHexInput(norm);
  }, [isOpen, initialHex]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onLivePreview?.(originalHexRef.current);
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel, onLivePreview]);

  if (!isOpen) return null;

  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const pureHueHex = hsvToHex(hsv.h, 1, 1);

  const commitHsv = (next: { h: number; s: number; v: number }) => {
    setHsv(next);
    const nextHex = hsvToHex(next.h, next.s, next.v);
    setHexInput(nextHex);
    onLivePreview?.(nextHex);
  };

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    commitHsv({ ...hsv, s, v });
  };

  const updateHueFromPointer = (clientY: number) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = clamp((clientY - rect.top) / rect.height, 0, 1);
    commitHsv({ ...hsv, h: ratio * 360 });
  };

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const norm = normalizeHex(val);
    if (norm) {
      setHsv(hexToHsv(norm));
      onLivePreview?.(norm);
    }
  };

  const handlePickSwatch = (hex: string) => {
    const norm = normalizeHex(hex) ?? hex;
    setHsv(hexToHsv(norm));
    setHexInput(norm);
    onLivePreview?.(norm);
  };

  const handleCancelClick = () => {
    onLivePreview?.(originalHexRef.current);
    onCancel();
  };

  const handleOkClick = () => {
    const valid = normalizeHex(hexInput) ?? currentHex;
    onApply(valid);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-color-picker-title"
      onClick={handleCancelClick}
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-[#1C1712]/40 backdrop-blur-[2px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-slide-right w-full max-w-sm rounded-2xl border border-[var(--border-warm)] ef-workspace shadow-[0_20px_50px_rgba(28,23,18,0.22)] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--border-warm)] bg-gradient-to-b from-[#E2EBD1] to-[#F3F5EC] flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg btn-mb-matcha inline-flex items-center justify-center">
              <Pipette className="w-3.5 h-3.5 text-[#1C1712]" />
            </span>
            <h3
              id="custom-color-picker-title"
              className="font-display text-sm font-bold text-[#1C1712]"
            >
              Custom Accent Color
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCancelClick}
            aria-label="Close Color Picker"
            className="btn-mb-slate w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Saturation / Brightness Square + Vertical Hue Bar */}
          <div className="flex gap-3 items-stretch">
            <div
              ref={svRef}
              onPointerDown={(e) => {
                draggingSvRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateSvFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!draggingSvRef.current) return;
                updateSvFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                draggingSvRef.current = false;
              }}
              className="relative flex-1 h-44 rounded-[6px] border border-[#1C1712]/20 cursor-crosshair select-none touch-none overflow-hidden"
              style={{
                backgroundColor: pureHueHex,
                backgroundImage:
                  'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
              }}
              aria-label="Saturation and brightness selector"
            >
              <span
                className="pointer-events-none absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(28,23,18,0.65)] -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${hsv.s * 100}%`,
                  top: `${(1 - hsv.v) * 100}%`,
                  backgroundColor: currentHex,
                }}
              />
            </div>

            <div
              ref={hueRef}
              onPointerDown={(e) => {
                draggingHueRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateHueFromPointer(e.clientY);
              }}
              onPointerMove={(e) => {
                if (!draggingHueRef.current) return;
                updateHueFromPointer(e.clientY);
              }}
              onPointerUp={() => {
                draggingHueRef.current = false;
              }}
              className="relative w-7 h-44 rounded-[6px] border border-[#1C1712]/20 cursor-ns-resize select-none touch-none"
              style={{
                background:
                  'linear-gradient(to bottom, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
              }}
              aria-label="Hue spectrum bar"
            >
              <span
                className="pointer-events-none absolute -left-[2px] -right-[2px] h-2 rounded-[3px] border border-[#1C1712]/70 bg-white shadow-sm -translate-y-1/2"
                style={{ top: `${(hsv.h / 360) * 100}%` }}
              />
            </div>
          </div>

          {/* Preview Swatch + HEX Input */}
          <div className="flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-lg border border-[#1C1712]/20 shrink-0 shadow-xs"
              style={{ backgroundColor: currentHex }}
            />
            <div className="flex-1">
              <label
                htmlFor="custom-accent-hex"
                className="block text-[10px] font-bold uppercase tracking-wider text-[#3A352D] mb-0.5"
              >
                HEX Code
              </label>
              <input
                id="custom-accent-hex"
                type="text"
                value={hexInput}
                onChange={(e) => handleHexChange(e.target.value)}
                maxLength={7}
                spellCheck={false}
                className="w-full h-8 rounded-lg border border-[var(--border-warm)] ef-input px-2.5 font-mono-tabular text-xs font-bold uppercase text-[#1C1712] focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Swatches */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#3A352D] mb-1.5">
              Quick Swatches
            </div>
            <div className="grid grid-cols-6 gap-2">
              {QUICK_SWATCHES.map((hex) => {
                const active = currentHex.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => handlePickSwatch(hex)}
                    title={hex}
                    aria-label={`Select color ${hex}`}
                    className={`h-7 rounded-[6px] border cursor-pointer flex items-center justify-center transition-transform hover:scale-105 ${
                      active
                        ? 'border-[#1C1712] ring-2 ring-[#89A377]/55'
                        : 'border-[#1C1712]/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  >
                    {active && (
                      <Check
                        className="w-3.5 h-3.5 stroke-[2.5]"
                        style={{ color: getReadableTextOnBg(hex) }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer OK / Cancel */}
        <div className="px-4 py-3 border-t border-[var(--border-warm)] bg-[#EEF2E5] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCancelClick}
            className="btn-mb-slate h-9 px-4 rounded-xl text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleOkClick}
            className="btn-mb-sea h-9 px-5 rounded-xl text-xs font-bold cursor-pointer"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
