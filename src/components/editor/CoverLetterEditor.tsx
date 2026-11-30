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
  'w-full rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-sm text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none focus:ring-2 focus:ring-[#25B9C5]/20 transition-colors';

const LABEL_CLASS = 'block text-xs font-medium text-[#4A5568] mb-1';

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
          <h2 className="font-display text-base font-bold text-[#141B24]">
            Matching European Cover Letter
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Automatically styled with your active CV template header, accent color, and typography.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPreviewCoverLetter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#25B9C5]/50 bg-[#E6F7F8] px-3 py-2 text-xs font-semibold text-[#0E7C86] hover:bg-[#25B9C5]/20 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            View on A4
          </button>
          <button
            type="button"
            onClick={handleAutoDraft}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-semibold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Draft from CV
          </button>
        </div>
      </div>

      {/* Recipient & Company */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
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
              placeholder="e.g. AlpenGrid Mobility GmbH"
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
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3.5">
        <div className="text-xs font-bold uppercase tracking-wide text-[#141B24]">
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
          placeholder="Highlight 2–3 relevant accomplishments, skills, and European qualifications..."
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
