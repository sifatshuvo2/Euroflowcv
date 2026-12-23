import React, { useRef, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  CreditCard,
  FileScan,
  FileText,
  FileUp,
  LayoutTemplate,
  Loader2,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import {
  OCRExtractedData,
  TEMPLATE_CATALOG,
  TemplateId,
} from '../../types/cv';
import {
  SAMPLE_NID_CARD_TEXT,
  SAMPLE_PASSPORT_MRZ_TEXT,
  parseIdentityDocumentText,
} from '../../utils/ocrParser';
import {
  ParsedCVImportResult,
  SAMPLE_IMPORT_CV_TEXT,
  parseRawCVText,
  parseUploadedCVFile,
} from '../../utils/cvFileParser';

export type ScannerSubOption = 'nid' | 'passport' | 'pdf-doc';

interface DocumentScannerModalProps {
  isOpen: boolean;
  currentTemplate: TemplateId;
  onClose: () => void;
  onApply: (data: OCRExtractedData) => void;
  onApplyImportedCV: (
    parsed: ParsedCVImportResult,
    targetTemplate: TemplateId,
    strategy: 'replace' | 'merge'
  ) => void;
}

type FieldKey =
  | 'fullName'
  | 'dateOfBirth'
  | 'nationality'
  | 'gender'
  | 'address'
  | 'city'
  | 'country'
  | 'documentNumber';

const FIELD_META: Array<{ key: FieldKey; label: string; type?: string; placeholder: string }> = [
  { key: 'fullName', label: 'Full Name', placeholder: 'e.g. Shikkat Hossain Shuvo' },
  { key: 'dateOfBirth', label: 'Date of Birth', type: 'date', placeholder: 'YYYY-MM-DD' },
  { key: 'nationality', label: 'Nationality', placeholder: 'e.g. German' },
  { key: 'gender', label: 'Gender (Optional)', placeholder: 'Female / Male' },
  { key: 'address', label: 'Street Address', placeholder: 'Street & house number' },
  { key: 'city', label: 'City / Postcode', placeholder: 'e.g. Munich' },
  { key: 'country', label: 'Country', placeholder: 'e.g. Germany' },
  { key: 'documentNumber', label: 'Passport / NID Number', placeholder: 'Document ID number' },
];

export const DocumentScannerModal: React.FC<DocumentScannerModalProps> = ({
  isOpen,
  currentTemplate,
  onClose,
  onApply,
  onApplyImportedCV,
}) => {
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const cvFileInputRef = useRef<HTMLInputElement>(null);

  // 3 Sub-Options: NID | Passport | PDF / DOC
  const [subOption, setSubOption] = useState<ScannerSubOption>('nid');

  // --- NID & Passport OCR State (existing flows preserved) ---
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('');
  const [scanError, setScanError] = useState('');
  const [rawText, setRawText] = useState('');
  const [detectedMethod, setDetectedMethod] = useState('');
  const [documentType, setDocumentType] = useState<'Passport' | 'NID'>('NID');

  const [fields, setFields] = useState<Record<FieldKey, string>>({
    fullName: '',
    dateOfBirth: '',
    nationality: '',
    gender: '',
    address: '',
    city: '',
    country: '',
    documentNumber: '',
  });

  const [selectedFields, setSelectedFields] = useState<Record<FieldKey, boolean>>({
    fullName: true,
    dateOfBirth: true,
    nationality: true,
    gender: false,
    address: true,
    city: true,
    country: true,
    documentNumber: true,
  });

  const [showDocNumOnCV, setShowDocNumOnCV] = useState(false);
  const [showGenderOnCV, setShowGenderOnCV] = useState(false);
  const [hasParsedResult, setHasParsedResult] = useState(false);

  // --- PDF / DOC CV Import State ---
  const [isParsingCVFile, setIsParsingCVFile] = useState(false);
  const [cvFileError, setCvFileError] = useState('');
  const [cvFileName, setCvFileName] = useState('');
  const [cvRawText, setCvRawText] = useState('');
  const [parsedCV, setParsedCV] = useState<ParsedCVImportResult | null>(null);
  const [targetTemplate, setTargetTemplate] = useState<TemplateId>(currentTemplate);
  const [importStrategy, setImportStrategy] = useState<'replace' | 'merge'>('replace');

  if (!isOpen) return null;

  const handleSelectSubOption = (opt: ScannerSubOption) => {
    setSubOption(opt);
    setScanError('');
    setCvFileError('');
    if (opt === 'nid') setDocumentType('NID');
    if (opt === 'passport') setDocumentType('Passport');
    if (opt === 'pdf-doc') setTargetTemplate(currentTemplate);
  };

  const hydrateFromParsedText = (text: string) => {
    const result = parseIdentityDocumentText(text);
    setRawText(text);
    const isMRZ =
      result.sourceMethod === 'MRZ' || result.sourceMethod === 'MRZ + Text Fields';
    const resolvedDocType =
      subOption === 'nid' && !isMRZ
        ? 'NID'
        : subOption === 'passport'
        ? 'Passport'
        : result.documentType;
    setDocumentType(resolvedDocType);
    setDetectedMethod(`${resolvedDocType} · ${result.sourceMethod}`);
    const nextFields: Record<FieldKey, string> = {
      fullName: result.extracted.fullName ?? '',
      dateOfBirth: result.extracted.dateOfBirth ?? '',
      nationality: result.extracted.nationality ?? '',
      gender: result.extracted.gender ?? '',
      address: result.extracted.address ?? '',
      city: result.extracted.city ?? '',
      country: result.extracted.country ?? '',
      documentNumber: result.extracted.documentNumber ?? '',
    };
    setFields(nextFields);
    setSelectedFields({
      fullName: Boolean(nextFields.fullName),
      dateOfBirth: Boolean(nextFields.dateOfBirth),
      nationality: Boolean(nextFields.nationality),
      gender: Boolean(nextFields.gender),
      address: Boolean(nextFields.address),
      city: Boolean(nextFields.city),
      country: Boolean(nextFields.country),
      documentNumber: Boolean(nextFields.documentNumber),
    });
    setHasParsedResult(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setScanError('');

    if (!file.type.startsWith('image/')) {
      setScanError('Please upload a clear JPG, PNG, or WEBP image.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreviewUrl(previewUrl);
    setIsScanning(true);
    setScanProgress(8);
    setScanStatus('Initializing client-side OCR engine...');

    try {
      const Tesseract = await import('tesseract.js');
      const result = await Tesseract.recognize(file, 'eng', {
        logger: (m) => {
          if (m.status) {
            setScanStatus(
              m.status === 'recognizing text'
                ? subOption === 'passport'
                  ? 'Reading Passport MRZ & bio fields...'
                  : 'Reading National ID (NID) card fields...'
                : m.status
            );
          }
          if (typeof m.progress === 'number') {
            setScanProgress(Math.max(12, Math.round(m.progress * 100)));
          }
        },
      });
      const text = result.data.text || '';
      if (!text.trim()) {
        setScanError(
          'No legible text detected. Try a brighter, flat photo or paste text manually below.'
        );
      } else {
        hydrateFromParsedText(text);
      }
    } catch {
      setScanError(
        'Offline or OCR worker unavailable. You can still paste or edit document text manually below.'
      );
    } finally {
      setIsScanning(false);
      setScanProgress(100);
      setScanStatus('');
    }
  };

  const handleCVFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setCvFileError('');
    setCvFileName(file.name);
    setIsParsingCVFile(true);

    try {
      const parsed = await parseUploadedCVFile(file);
      setCvRawText(parsed.rawText);
      setParsedCV(parsed);
    } catch (err) {
      setCvFileError(
        err instanceof Error
          ? err.message
          : 'Unable to parse this file. You can paste your CV text manually below.'
      );
    } finally {
      setIsParsingCVFile(false);
    }
  };

  const handleParseManualCVText = (text: string) => {
    setCvFileError('');
    setCvRawText(text);
    const parsed = parseRawCVText(text, 'TXT');
    setParsedCV(parsed);
  };

  const toggleSelect = (key: FieldKey) => {
    setSelectedFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApplySelectedOCR = () => {
    const payload: OCRExtractedData = {
      documentType,
      showDocumentNumberOnCV: showDocNumOnCV,
      showGenderOnCV,
    };

    (Object.keys(fields) as FieldKey[]).forEach((k) => {
      if (selectedFields[k] && fields[k].trim()) {
        payload[k] = fields[k].trim();
      }
    });

    onApply(payload);
    onClose();
  };

  const handleConfirmCVImport = () => {
    if (!parsedCV) return;
    onApplyImportedCV(parsedCV, targetTemplate, importStrategy);
    onClose();
  };

  const selectedCount = (Object.keys(fields) as FieldKey[]).filter(
    (k) => selectedFields[k] && fields[k].trim()
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-scanner-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1E3A5F]/45 backdrop-blur-[1px] p-3 sm:p-5"
    >
      <div
        style={
          {
            '--plate-c1': '#1D5F7A',
            '--plate-c2': '#2B207E',
            '--plate-c3': '#D74043',
            '--plate-radius': '20px',
          } as React.CSSProperties
        }
        className="modal-rim-plate w-full max-w-3xl max-h-[92vh]"
      >
        <div className="modal-rim-plate-inner">
        {/* Cohesive Modal Header */}
        <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between gap-4 bg-gradient-to-r from-[#1D5F7A] via-[#283B7C] to-[#2B207E] text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-white/18 border border-white/30 flex items-center justify-center text-white shrink-0">
              <FileScan className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="ocr-scanner-title"
                className="font-display text-base font-bold text-white"
              >
                Scan NID / Passport &amp; Import CV
              </h2>
              <p className="text-xs text-white/85">
                Choose NID card OCR, Passport MRZ reader, or upload a saved PDF / DOC CV to render into your template.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Sub-Option Selector Bar: NID | Passport | PDF / DOC */}
        <div className="px-5 py-3 bg-[#E2E6EC] border-b border-[#CBD5E1]">
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectSubOption('nid')}
              aria-pressed={subOption === 'nid'}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                subOption === 'nid'
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] shadow-sm'
                  : 'bg-white text-[#1E3A5F] border-[#CBD5E1] hover:border-[#0F5C6E]'
              }`}
            >
              <CreditCard
                className={`w-4 h-4 shrink-0 ${
                  subOption === 'nid' ? 'text-[#25B9C5]' : 'text-[#0F5C6E]'
                }`}
              />
              <span>1. NID</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSubOption('passport')}
              aria-pressed={subOption === 'passport'}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                subOption === 'passport'
                  ? 'bg-[#0F5C6E] text-white border-[#0F5C6E] shadow-sm'
                  : 'bg-white text-[#0F5C6E] border-[#CBD5E1] hover:border-[#0F5C6E]'
              }`}
            >
              <BookOpen
                className={`w-4 h-4 shrink-0 ${
                  subOption === 'passport' ? 'text-[#F5A000]' : 'text-[#0F5C6E]'
                }`}
              />
              <span>2. Passport</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSubOption('pdf-doc')}
              aria-pressed={subOption === 'pdf-doc'}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                subOption === 'pdf-doc'
                  ? 'bg-[#F5A000] text-[#141B24] border-[#DC8F00] shadow-sm'
                  : 'bg-white text-[#7A4F00] border-[#CBD5E1] hover:border-[#F5A000]'
              }`}
            >
              <FileUp className="w-4 h-4 shrink-0" />
              <span>3. PDF / DOC</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body (Gray Canvas Framing White Structured Cards) */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-5 space-y-5 bg-[#DCE0E5]">
          {/* ===============================================================
              SUB-OPTIONS 1 & 2: NID & PASSPORT OCR FLOWS (PRESERVED INTACT)
              =============================================================== */}
          {(subOption === 'nid' || subOption === 'passport') && (
            <>
              {/* Privacy Assurance Callout (Light Olive) */}
              <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB] px-4 py-3 flex items-start gap-2.5 text-xs text-[#2B4C3F]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>100% Browser-Local Privacy:</strong>{' '}
                  {subOption === 'nid'
                    ? 'National ID (NID) card images are scanned directly in your browser using client-side OCR and never uploaded.'
                    : 'Passport bio-pages and ICAO MRZ lines are decoded locally in your browser and never uploaded.'}{' '}
                  Your ID/Passport number stays hidden from your CV unless you explicitly enable it below.
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Dropzone / Image Upload */}
                <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
                      {subOption === 'nid'
                        ? '1. Upload National ID (NID) Card Photo'
                        : '1. Upload Passport Bio-Page Photo'}
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      {subOption === 'nid'
                        ? 'Accepts JPG, PNG, or WEBP photos of your NID front/back with clear text.'
                        : 'Accepts JPG, PNG, or WEBP photos with visible 2-line ICAO MRZ strip at the bottom.'}
                    </p>
                  </div>

                  <input
                    ref={imageFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={isScanning}
                    onClick={() => imageFileInputRef.current?.click()}
                    className="w-full rounded-lg border border-dashed border-[#25B9C5] bg-[#E6F7F8]/55 hover:bg-[#E6F7F8] px-4 py-5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isScanning ? (
                      <Loader2 className="w-6 h-6 text-[#0F5C6E] animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6 text-[#0F5C6E]" />
                    )}
                    <span className="text-xs font-semibold text-[#141B24]">
                      {isScanning
                        ? scanStatus || 'Scanning document...'
                        : subOption === 'nid'
                        ? 'Choose NID Card Image'
                        : 'Choose Passport Image'}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      JPG, PNG, or WEBP · Processed locally
                    </span>
                  </button>

                  {isScanning && (
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-[#E2E6EC] overflow-hidden border border-[#CBD5E1]">
                        <div
                          className="h-full bg-[#25B9C5] transition-all duration-150"
                          style={{ width: `${scanProgress}%` }}
                        />
                      </div>
                      <div className="text-right font-mono-tabular text-[11px] text-[#0F5C6E]">
                        {scanProgress}%
                      </div>
                    </div>
                  )}

                  {imagePreviewUrl && !isScanning && (
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded identity document preview"
                      className="w-full max-h-32 object-contain rounded-lg border border-[#CBD5E1] bg-[#F4F6F8]"
                    />
                  )}

                  {scanError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {scanError}
                    </p>
                  )}
                </div>

                {/* Manual Paste / Sample Parser */}
                <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 flex flex-col space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
                    {subOption === 'nid'
                      ? '2. Or Paste / Test NID Card Text'
                      : '2. Or Paste / Test Passport MRZ'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {subOption === 'nid' ? (
                      <button
                        type="button"
                        onClick={() => hydrateFromParsedText(SAMPLE_NID_CARD_TEXT)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4DAA8] bg-[#E8EBCB] px-2.5 py-1.5 text-[11px] font-semibold text-[#2B4C3F] hover:bg-[#dfe4bc] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        Load Sample NID Card
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => hydrateFromParsedText(SAMPLE_PASSPORT_MRZ_TEXT)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4DAA8] bg-[#E8EBCB] px-2.5 py-1.5 text-[11px] font-semibold text-[#2B4C3F] hover:bg-[#dfe4bc] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        Load Sample Passport MRZ
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={5}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder={
                      subOption === 'nid'
                        ? 'Paste NID card text:\nName: ...\nDate of Birth: ...\nAddress: ...\nID No: ...'
                        : 'Paste 2-line Passport MRZ (P<DEU...) or bio-page text here...'
                    }
                    className="flex-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 font-mono-tabular text-[11px] text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!rawText.trim()}
                    onClick={() => hydrateFromParsedText(rawText)}
                    className="w-full rounded-lg border border-[#25B9C5] bg-[#E6F7F8] py-1.5 text-xs font-semibold text-[#0F5C6E] hover:bg-[#25B9C5]/20 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    Parse Text into Fields
                  </button>
                </div>
              </div>

              {/* Verification & Field Mapping Card */}
              <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#E2E8F0] pb-2.5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#1E3A5F]">
                      Verification &amp; Field Mapping
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Review extracted values, correct any characters, and select fields to transfer to your CV.
                    </p>
                  </div>
                  {hasParsedResult && (
                    <span className="font-mono-tabular text-[11px] font-semibold text-[#2B4C3F] bg-[#E8EBCB] border border-[#D4DAA8] px-2.5 py-1 rounded-md">
                      Detected: {detectedMethod}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FIELD_META.map((meta) => {
                    const checked = selectedFields[meta.key];
                    return (
                      <div
                        key={meta.key}
                        className={`rounded-lg border p-2.5 transition-colors ${
                          checked && fields[meta.key]
                            ? 'border-[#25B9C5]/60 bg-[#E6F7F8]/30'
                            : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <button
                            type="button"
                            onClick={() => toggleSelect(meta.key)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141B24] cursor-pointer"
                          >
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#0F5C6E]" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-[#94A3B8]" />
                            )}
                            {meta.label}
                          </button>
                          {meta.key === 'documentNumber' && (
                            <div className="relative inline-flex items-center">
                              <select
                                value={documentType}
                                onChange={(e) =>
                                  setDocumentType(e.target.value as 'Passport' | 'NID')
                                }
                                className="appearance-none text-[11px] font-medium text-[#2B207E] bg-[#FCFBF5] border border-[var(--border-warm)] rounded pl-1.5 pr-6 py-0.5 cursor-pointer"
                              >
                                <option value="NID">NID</option>
                                <option value="Passport">Passport</option>
                              </select>
                              <span
                                aria-hidden="true"
                                className="pointer-events-none chevron-pill absolute right-0.5 h-4 w-4 rounded-[4px] inline-flex items-center justify-center"
                              >
                                <ChevronDown className="w-2.5 h-2.5 text-[#2B207E]" />
                              </span>
                            </div>
                          )}
                        </div>
                        <input
                          type={meta.type || 'text'}
                          value={fields[meta.key]}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFields((prev) => ({ ...prev, [meta.key]: val }));
                            if (val.trim() && !selectedFields[meta.key]) {
                              setSelectedFields((prev) => ({ ...prev, [meta.key]: true }));
                            }
                          }}
                          placeholder={meta.placeholder}
                          className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Privacy Checkboxes */}
                <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 text-xs text-[#141B24] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showDocNumOnCV}
                      onChange={(e) => setShowDocNumOnCV(e.target.checked)}
                      className="accent-[#25B9C5]"
                    />
                    Show ID / Passport No. on CV (hidden by default for privacy)
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-[#4A5568] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGenderOnCV}
                      onChange={(e) => setShowGenderOnCV(e.target.checked)}
                      className="accent-[#25B9C5]"
                    />
                    Show Gender on CV
                  </label>
                </div>
              </div>
            </>
          )}

          {/* ===============================================================
              SUB-OPTION 3: PDF / DOC CV FILE IMPORT & INSTANT TEMPLATE RENDER
              =============================================================== */}
          {subOption === 'pdf-doc' && (
            <>
              <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB] px-4 py-3 flex items-start gap-2.5 text-xs text-[#2B4C3F]">
                <FileText className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Import Existing CV (.pdf, .doc, .docx, .txt, .json):</strong> Upload a
                  previously saved resume to extract Name, Contact, Summary, Experience, Education,
                  Skills, and Languages locally — then immediately render it inside your chosen
                  template.
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload PDF / DOC / DOCX / JSON */}
                <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
                      1. Upload Saved CV File
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Supports <strong>.pdf</strong>, <strong>.docx</strong>, <strong>.doc</strong>,{' '}
                      <strong>.txt</strong>, and CareerCanvas <strong>.json</strong> backups.
                    </p>
                  </div>

                  <input
                    ref={cvFileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,.json,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/json,text/plain"
                    onChange={handleCVFileUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={isParsingCVFile}
                    onClick={() => cvFileInputRef.current?.click()}
                    className="w-full rounded-lg border-2 border-dashed border-[#F5A000] bg-[#FFF8E6]/70 hover:bg-[#FFF5DC] px-4 py-6 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isParsingCVFile ? (
                      <Loader2 className="w-6 h-6 text-[#0F5C6E] animate-spin" />
                    ) : (
                      <FileUp className="w-6 h-6 text-[#D98B00]" />
                    )}
                    <span className="text-xs font-bold text-[#1E3A5F]">
                      {isParsingCVFile
                        ? 'Extracting CV sections...'
                        : cvFileName
                        ? `Uploaded: ${cvFileName}`
                        : 'Choose PDF, DOC, DOCX, TXT, or JSON'}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      Parsed 100% locally in your browser
                    </span>
                  </button>

                  {cvFileError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {cvFileError}
                    </p>
                  )}
                </div>

                {/* Paste / Edit Extracted Text Fallback */}
                <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 flex flex-col space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">
                      2. Extracted Text / Paste Fallback
                    </span>
                    <button
                      type="button"
                      onClick={() => handleParseManualCVText(SAMPLE_IMPORT_CV_TEXT)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4DAA8] bg-[#E8EBCB] px-2 py-1 text-[11px] font-semibold text-[#2B4C3F] hover:bg-[#dfe4bc] cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      Test Sample CV
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={cvRawText}
                    onChange={(e) => setCvRawText(e.target.value)}
                    placeholder="Upload a PDF/DOCX file on the left, or paste your existing resume text here to map sections automatically..."
                    className="flex-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 font-mono-tabular text-[11px] text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!cvRawText.trim()}
                    onClick={() => handleParseManualCVText(cvRawText)}
                    className="w-full rounded-lg border border-[#25B9C5] bg-[#E6F7F8] py-1.5 text-xs font-semibold text-[#0F5C6E] hover:bg-[#25B9C5]/20 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    Parse &amp; Map CV Sections
                  </button>
                </div>
              </div>

              {/* Mapped Preview & Target Template Selector */}
              {parsedCV && (
                <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#E2E8F0] pb-2.5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#1E3A5F]">
                        Mapped CV Preview ({parsedCV.sourceFormat})
                      </h3>
                      <p className="text-[11px] text-[#64748B]">
                        Confirm your extracted details and pick the template to render immediately.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular font-semibold">
                      <span className="rounded-md bg-[#E6F7F8] border border-[#25B9C5]/40 px-2 py-0.5 text-[#0F5C6E]">
                        {parsedCV.experience.length} Exp
                      </span>
                      <span className="rounded-md bg-[#E6F7F8] border border-[#25B9C5]/40 px-2 py-0.5 text-[#0F5C6E]">
                        {parsedCV.education.length} Edu
                      </span>
                      <span className="rounded-md bg-[#E8EBCB] border border-[#D4DAA8] px-2 py-0.5 text-[#2B4C3F]">
                        {parsedCV.skills.length} Skills
                      </span>
                      <span className="rounded-md bg-[#E8EBCB] border border-[#D4DAA8] px-2 py-0.5 text-[#2B4C3F]">
                        {parsedCV.foreignLanguages.length + (parsedCV.motherTongues ? 1 : 0)} Lang
                      </span>
                    </div>
                  </div>

                  {/* Quick Editable Core Contact Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={parsedCV.fullName}
                        onChange={(e) =>
                          setParsedCV((prev) =>
                            prev ? { ...prev, fullName: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                        Target Job Title
                      </label>
                      <input
                        type="text"
                        value={parsedCV.jobTitle}
                        onChange={(e) =>
                          setParsedCV((prev) =>
                            prev ? { ...prev, jobTitle: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={parsedCV.email}
                        onChange={(e) =>
                          setParsedCV((prev) =>
                            prev ? { ...prev, email: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={parsedCV.phone}
                        onChange={(e) =>
                          setParsedCV((prev) =>
                            prev ? { ...prev, phone: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                      />
                    </div>
                  </div>

                  {parsedCV.summary && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#4A5568] mb-1">
                        Extracted Summary
                      </label>
                      <textarea
                        rows={2}
                        value={parsedCV.summary}
                        onChange={(e) =>
                          setParsedCV((prev) =>
                            prev ? { ...prev, summary: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Select Template to Render Immediately + Replace/Merge Strategy */}
                  <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="import-template-select"
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1E3A5F] mb-1"
                      >
                        <LayoutTemplate className="w-3.5 h-3.5 text-[#0F5C6E]" />
                        Render Immediately in Template
                      </label>
                      <div className="relative flex items-center">
                        <select
                          id="import-template-select"
                          value={targetTemplate}
                          onChange={(e) => setTargetTemplate(e.target.value as TemplateId)}
                          className="w-full appearance-none rounded-lg border border-[#CBD5E1] bg-white pl-2.5 pr-9 py-2 text-xs font-semibold text-[#1E3A5F] cursor-pointer focus:border-[#25B9C5] focus:outline-none"
                        >
                          {TEMPLATE_CATALOG.map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>
                              {tpl.uppercaseTitle} — {tpl.categoryLabel}
                            </option>
                          ))}
                        </select>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none chevron-pill absolute right-1.5 h-6 w-6 rounded-md inline-flex items-center justify-center"
                        >
                          <ChevronDown className="w-3.5 h-3.5 text-[#2B207E]" />
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
                        Import Mode
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setImportStrategy('replace')}
                          className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                            importStrategy === 'replace'
                              ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                              : 'bg-[#F4F6F8] text-[#4A5568] border-[#CBD5E1]'
                          }`}
                        >
                          Replace Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportStrategy('merge')}
                          className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                            importStrategy === 'merge'
                              ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                              : 'bg-[#F4F6F8] text-[#4A5568] border-[#CBD5E1]'
                          }`}
                        >
                          Merge Safely
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#CBD5E1] bg-white flex items-center justify-between gap-3 flex-wrap">
          {subOption === 'pdf-doc' ? (
            <>
              <span className="text-xs text-[#64748B] font-mono-tabular">
                {parsedCV
                  ? `Ready to render in ${
                      TEMPLATE_CATALOG.find((t) => t.id === targetTemplate)?.shortName ?? 'template'
                    }`
                  : 'Upload or paste a CV to preview mapped sections'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#4A5568] hover:bg-[#E2E6EC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!parsedCV}
                  onClick={handleConfirmCVImport}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-bold text-[#141B24] hover:bg-[#DC8F00] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Apply &amp; Render in Template
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="text-xs text-[#64748B] font-mono-tabular">
                {selectedCount} {selectedCount === 1 ? 'field' : 'fields'} ready to map
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#4A5568] hover:bg-[#E2E6EC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selectedCount === 0}
                  onClick={handleApplySelectedOCR}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-4 py-2 text-xs font-bold text-[#141B24] hover:bg-[#DC8F00] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Fill Selected CV Fields
                </button>
              </div>
            </>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
