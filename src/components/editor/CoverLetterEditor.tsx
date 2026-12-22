import React from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { CVState } from '../../types/cv';
import { generateCoverLetterFromCV } from '../../store/cvState';
import { RichTextField } from './RichTextField';

interface CoverLetterEditorProps {
  state: CVState;
  onChange: (updater: (prev: CVState) => CVState) => void;
  onPreviewCoverLetter: () => void;
  onToast: (message: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#C8BFB2] ef-input px-3 py-2 text-sm placeholder:text-[#78716C] focus:border-[#92400E] focus:outline-none focus:ring-2 focus:ring-[#F5A000]/25 transition-colors';

const LABEL_CLASS = 'block text-xs font-semibold ef-ink-slate mb-1';

export const CoverLetterEditor: React.FC<CoverLetterEditorProps> = ({
  state,
  onChange,
  onPreviewCoverLetter,
  onToast,
}) => {
  const { coverLetter } = state;

  const updateLetter = (patch: Partial<CVState['coverLetter']>) => {
    onChange((prev) => ({
      ...prev,
      coverLetter: { ...prev.coverLetter, ...patch },
    }));
  };

  const handleAutoDraft = () => {
    const drafted = generateCoverLetterFromCV(state);
    onChange((prev) => ({ ...prev, coverLetter: drafted }));
    onPreviewCoverLetter();
    onToast('Cover letter drafted from your CV profile.');
  };

  return (
    <div className="h-full overflow-y-auto workspace-scroll p-5 space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-base font-bold ef-ink">
            Matching Modern Cover Letter
          </h2>
          <p className="text-xs ef-ink-muted mt-0.5">
            Automatically styled with your active resume template header, accent color, and typography.
          </p>
        </div>
        <div className="ef-subplate-gray flex items-center gap-2">
          <button
            type="button"
            onClick={onPreviewCoverLetter}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#0A3552] bg-[#0F4E77] px-3 py-2 text-xs font-bold text-white hover:bg-[#0B3D5E] whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            View on A4
          </button>
          <button
            type="button"
            onClick={handleAutoDraft}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-[#372516]/40 bg-[#FBD271] px-3.5 py-2 text-xs font-bold text-[#372516] hover:bg-[#F5C452] whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Draft from CV
          </button>
        </div>
      </div>

      {/* Recipient & Company */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-3 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="text-xs font-bold uppercase tracking-wide ef-ink">
          Recipient &amp; Organization
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLASS}>Recipient Name</label>
            <input
              type="text"
              value={coverLetter.recipientName}
              onChange={(e) => updateLetter({ recipientName: e.target.value })}
              placeholder="e.g. Dr. Helena Richter"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Recipient Title / Department</label>
            <input
              type="text"
              value={coverLetter.recipientTitle}
              onChange={(e) => updateLetter({ recipientTitle: e.target.value })}
              placeholder="e.g. Head of Engineering"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Company / Institution</label>
            <input
              type="text"
              value={coverLetter.companyName}
              onChange={(e) => updateLetter({ companyName: e.target.value })}
              placeholder="e.g. AlpenGrid Systems GmbH"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Date</label>
            <input
              type="text"
              value={coverLetter.date}
              onChange={(e) => updateLetter({ date: e.target.value })}
              placeholder="29 November 2026"
              className={`${INPUT_CLASS} font-mono-tabular`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Company Address</label>
            <input
              type="text"
              value={coverLetter.companyAddress}
              onChange={(e) => updateLetter({ companyAddress: e.target.value })}
              placeholder="Arnulfstrasse 62, 80335 Munich, Germany"
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      {/* Letter Content */}
      <div className="rounded-xl border border-[#C8BFB2] ef-card p-4 space-y-3.5 shadow-[0_2px_6px_rgba(28,25,23,0.06)]">
        <div className="text-xs font-bold uppercase tracking-wide ef-ink">
          Letter Body
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Subject Line</label>
            <input
              type="text"
              value={coverLetter.subject}
              onChange={(e) => updateLetter({ subject: e.target.value })}
              placeholder="Application for Senior Systems Engineer"
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Salutation</label>
            <input
              type="text"
              value={coverLetter.salutation}
              onChange={(e) => updateLetter({ salutation: e.target.value })}
              placeholder="Dear Hiring Committee,"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <RichTextField
          label="Opening Paragraph"
          rows={3}
          value={coverLetter.opening}
          onChange={(val) => updateLetter({ opening: val })}
          placeholder="State the position you are applying for and why your profile fits..."
        />

        <RichTextField
          label="Main Body & Key Achievements"
          rows={6}
          value={coverLetter.body}
          onChange={(val) => updateLetter({ body: val })}
          placeholder="Highlight 2–3 relevant accomplishments, skills, and qualifications..."
        />

        <div>
          <label className={LABEL_CLASS}>Closing Paragraph</label>
          <textarea
            rows={2}
            value={coverLetter.closing}
            onChange={(e) => updateLetter({ closing: e.target.value })}
            placeholder="Thank the reader and express availability for an interview..."
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Sign-Off</label>
          <input
            type="text"
            value={coverLetter.signOff}
            onChange={(e) => updateLetter({ signOff: e.target.value })}
            placeholder="Kind regards,"
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </div>
  );
};
