import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  FileCode2,
  FileScan,
  FileText,
  FileType,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { TEMPLATE_CATALOG, TemplateId } from '../../types/cv';
import { ParsedCVImportResult, parseUploadedCVFile } from '../../utils/cvFileParser';

export type UploadFileKind = 'pdf' | 'doc' | 'text-json' | 'image';

interface UploadFileTypeOption {
  id: UploadFileKind;
  title: string;
  subtitle: string;
  accept: string;
  extensionsLabel: string;
  accentBg: string;
  accentBorder: string;
  icon: React.ReactNode;
}

const FILE_TYPE_OPTIONS: UploadFileTypeOption[] = [
  {
    id: 'pdf',
    title: 'PDF File',
    subtitle: 'Import an existing CV or resume saved as PDF',
    accept: '.pdf,application/pdf',
    extensionsLabel: '.pdf',
    accentBg: 'bg-[#FFF5DC]',
    accentBorder: 'border-[#F2C96B]',
    icon: <FileText className="w-5 h-5 text-[#B45309]" />,
  },
  {
    id: 'doc',
    title: 'DOC File',
    subtitle: 'Import a Microsoft Word resume or document',
    accept:
      '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extensionsLabel: '.doc, .docx',
    accentBg: 'bg-[#E8F4FD]',
    accentBorder: 'border-[#93C5FD]',
    icon: <FileType className="w-5 h-5 text-[#1E3A5F]" />,
  },
  {
    id: 'text-json',
    title: 'Text / JSON File',
    subtitle: 'Restore a CareerCanvas JSON backup or plain text CV',
    accept: '.txt,.md,.json,text/plain,application/json',
    extensionsLabel: '.txt, .md, .json',
    accentBg: 'bg-[#E6F7F8]',
    accentBorder: 'border-[#8ADCE3]',
    icon: <FileCode2 className="w-5 h-5 text-[#0F5C6E]" />,
  },
  {
    id: 'image',
    title: 'Image File',
    subtitle: 'Upload a profile photo or document image',
    accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
    extensionsLabel: '.jpg, .png, .webp',
    accentBg: 'bg-[#E8EBCB]',
    accentBorder: 'border-[#C6D1A0]',
    icon: <ImageIcon className="w-5 h-5 text-[#2B4C3F]" />,
  },
];

interface UploadFlowModalProps {
  isOpen: boolean;
  currentTemplate: TemplateId;
  onClose: () => void;
  onApplyImportedCV: (
    parsed: ParsedCVImportResult,
    targetTemplate: TemplateId,
    strategy: 'replace' | 'merge'
  ) => void;
  onApplyProfilePhoto: (dataUrl: string) => void;
  onOpenScanner: () => void;
}

export const UploadFlowModal: React.FC<UploadFlowModalProps> = ({
  isOpen,
  currentTemplate,
  onClose,
  onApplyImportedCV,
  onApplyProfilePhoto,
  onOpenScanner,
}) => {
  const [selectedKind, setSelectedKind] = useState<UploadFileKind | null>(null);
  const [isSourceDrawerOpen, setIsSourceDrawerOpen] = useState(false);
  const [drivePermissionStep, setDrivePermissionStep] = useState(false);
  const [lastChosenSource, setLastChosenSource] = useState<'device' | 'drive' | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedCVImportResult | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  const [targetTemplate, setTargetTemplate] = useState<TemplateId>(currentTemplate);
  const [importStrategy, setImportStrategy] = useState<'replace' | 'merge'>('replace');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const activeOption =
    FILE_TYPE_OPTIONS.find((item) => item.id === selectedKind) ?? null;

  const resetAllAndClose = () => {
    setSelectedKind(null);
    setIsSourceDrawerOpen(false);
    setDrivePermissionStep(false);
    setLastChosenSource(null);
    setIsParsing(false);
    setErrorMessage(null);
    setSelectedFileName(null);
    setParsedResult(null);
    setUploadedImageUrl(null);
    onClose();
  };

  const handleChooseFileType = (kind: UploadFileKind) => {
    setSelectedKind(kind);
    setTargetTemplate(currentTemplate);
    setIsSourceDrawerOpen(false);
    setDrivePermissionStep(false);
    setErrorMessage(null);
    setSelectedFileName(null);
    setParsedResult(null);
    setUploadedImageUrl(null);
  };

  const triggerNativeFilePicker = (source: 'device' | 'drive') => {
    setLastChosenSource(source);
    setDrivePermissionStep(false);
    setIsSourceDrawerOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedKind) return;

    setErrorMessage(null);
    setSelectedFileName(file.name);
    setParsedResult(null);
    setUploadedImageUrl(null);

    if (selectedKind === 'image') {
      setIsParsing(true);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadedImageUrl(reader.result);
        } else {
          setErrorMessage('Could not read the selected image file.');
        }
        setIsParsing(false);
      };
      reader.onerror = () => {
        setErrorMessage('Could not read the selected image file.');
        setIsParsing(false);
      };
      reader.readAsDataURL(file);
      return;
    }

    setIsParsing(true);
    try {
      const result = await parseUploadedCVFile(file);
      setParsedResult(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to parse this file. Please try another PDF, DOC, DOCX, TXT, or JSON file.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleApplyParsed = () => {
    if (!parsedResult) return;
    onApplyImportedCV(parsedResult, targetTemplate, importStrategy);
    resetAllAndClose();
  };

  const handleApplyPhoto = () => {
    if (!uploadedImageUrl) return;
    onApplyProfilePhoto(uploadedImageUrl);
    resetAllAndClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50">
      {/* Hidden native input used by both "From Device" and "From Drive" after permission */}
      <input
        ref={fileInputRef}
        type="file"
        accept={activeOption?.accept ?? '.pdf,.doc,.docx,.txt,.json,image/*'}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* =================================================================
          STEP 1: FILE-TYPE DRAWER (OPENS IMMEDIATELY ON "UPLOAD" CLICK)
          ================================================================= */}
      {!selectedKind && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40 backdrop-blur-[2px]"
          onClick={resetAllAndClose}
        >
          <div
            style={
              {
                '--plate-c1': '#4B3B78',
                '--plate-c2': '#D74043',
                '--plate-c3': '#2B207E',
              } as React.CSSProperties
            }
            className="drawer-rim-plate w-full max-w-md h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-rim-plate-inner">
            {/* Cohesive Slate-Plum Drawer Header */}
            <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between gap-3 bg-gradient-to-r from-[#2B207E] via-[#4B3B78] to-[#6D428F]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-white/18 border border-white/30 flex items-center justify-center shrink-0">
                  <Upload className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="upload-drawer-title"
                    className="font-display text-base font-bold text-white truncate"
                  >
                    Upload File
                  </h2>
                  <p className="text-xs text-white/85 truncate">
                    Select a file type to import into CareerCanvas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetAllAndClose}
                className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                aria-label="Close upload drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* File-Type Options List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F4F6F8]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] px-0.5">
                Choose File Format
              </div>

              {FILE_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleChooseFileType(opt.id)}
                  className="w-full text-left rounded-2xl border border-[#CBD5E1] bg-white p-4 hover:border-[#25B9C5] hover:shadow-[0_6px_18px_rgba(30,58,95,0.08)] transition-all flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl border ${opt.accentBg} ${opt.accentBorder} flex items-center justify-center shrink-0`}
                    >
                      {opt.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#1E3A5F] group-hover:text-[#0F5C6E]">
                          {opt.title}
                        </span>
                        <span className="rounded-md bg-[#F1F5F9] border border-[#E2E8F0] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#475569]">
                          {opt.extensionsLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 leading-snug">
                        {opt.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F5C6E] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              ))}
            </div>

            {/* Footer: Keep NID / Passport ID Scan Accessible */}
            <div className="p-4 border-t border-[#E2E8F0] bg-white space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  resetAllAndClose();
                  onOpenScanner();
                }}
                className="w-full h-10 rounded-xl border border-[#C6D1A0] bg-[#E8EBCB] hover:bg-[#dce1b7] px-3.5 text-xs font-bold text-[#0F172A] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FileScan className="w-4 h-4 text-[#0F5C6E]" />
                <span>Need NID / Passport OCR? Open ID Scanner</span>
              </button>
              <p className="text-[11px] text-[#64748B] text-center">
                100% browser-side processing — your files stay private on your device.
              </p>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          STEP 2: POP-UP BOX WITH "BROWSE" BUTTON (AFTER SELECTING FILE TYPE)
          ================================================================= */}
      {selectedKind && activeOption && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-popup-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-[2px] p-4"
          onClick={resetAllAndClose}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.25)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Pop-up Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKind(null);
                    setParsedResult(null);
                    setUploadedImageUrl(null);
                    setErrorMessage(null);
                    setSelectedFileName(null);
                  }}
                  className="w-8 h-8 rounded-lg border border-[#CBD5E1] bg-white text-[#4A5568] hover:text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-center cursor-pointer shrink-0"
                  title="Change file type"
                  aria-label="Back to file types"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <h2
                    id="upload-popup-title"
                    className="font-display text-base font-bold text-[#1E3A5F] truncate"
                  >
                    Upload {activeOption.title}
                  </h2>
                  <p className="text-xs text-[#64748B] truncate">
                    Accepted formats: {activeOption.extensionsLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetAllAndClose}
                className="w-8 h-8 rounded-lg border border-[#CBD5E1] bg-white text-[#4A5568] hover:text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Pop-up Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Upload Drop / Browse Box */}
              <div className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center space-y-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl border ${activeOption.accentBg} ${activeOption.accentBorder} mx-auto flex items-center justify-center`}
                >
                  {activeOption.icon}
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[#1E3A5F]">
                    {selectedFileName
                      ? selectedFileName
                      : `Choose your ${activeOption.title}`}
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    {lastChosenSource === 'drive' && selectedFileName
                      ? 'Selected via Drive access'
                      : lastChosenSource === 'device' && selectedFileName
                      ? 'Selected from your device'
                      : 'Click Browse to choose From Drive or From Device'}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDrivePermissionStep(false);
                      setIsSourceDrawerOpen(true);
                    }}
                    disabled={isParsing}
                    className="h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A000] hover:bg-[#DC8F00] px-6 text-sm font-bold text-[#0F172A] shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <span>{selectedFileName ? 'Browse Another File' : 'Browse'}</span>
                  </button>
                </div>
              </div>

              {/* Parsing Spinner */}
              {isParsing && (
                <div className="rounded-xl border border-[#CBD5E1] bg-[#F4F6F8] px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-[#1E3A5F]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F5C6E]" />
                  <span>Reading and extracting details from your file...</span>
                </div>
              )}

              {/* Error State */}
              {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 leading-relaxed">
                  {errorMessage}
                </div>
              )}

              {/* Parsed CV Preview & Apply Controls */}
              {parsedResult && (
                <div className="rounded-2xl border border-[#8ADCE3] bg-[#E6F7F8]/60 p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0F5C6E] shrink-0" />
                      <span className="font-display text-xs font-bold text-[#0F172A]">
                        {parsedResult.sourceFormat} Ready to Render
                      </span>
                    </div>
                    <span className="rounded-md bg-white border border-[#CBD5E1] px-2 py-0.5 text-[10px] font-bold text-[#1E3A5F]">
                      {parsedResult.fullName || 'CV Detected'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg bg-white border border-[#CBD5E1] py-2 px-1">
                      <div className="font-mono-tabular text-sm font-bold text-[#1E3A5F]">
                        {parsedResult.experience.length}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Experience</div>
                    </div>
                    <div className="rounded-lg bg-white border border-[#CBD5E1] py-2 px-1">
                      <div className="font-mono-tabular text-sm font-bold text-[#1E3A5F]">
                        {parsedResult.education.length}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Education</div>
                    </div>
                    <div className="rounded-lg bg-white border border-[#CBD5E1] py-2 px-1">
                      <div className="font-mono-tabular text-sm font-bold text-[#1E3A5F]">
                        {parsedResult.skills.length}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Skills</div>
                    </div>
                    <div className="rounded-lg bg-white border border-[#CBD5E1] py-2 px-1">
                      <div className="font-mono-tabular text-sm font-bold text-[#1E3A5F]">
                        {parsedResult.foreignLanguages.length}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Languages</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
                        Target Template
                      </label>
                      <div className="relative flex items-center">
                        <select
                          value={targetTemplate}
                          onChange={(e) => setTargetTemplate(e.target.value as TemplateId)}
                          className="w-full h-9 appearance-none rounded-lg border border-[#CBD5E1] bg-white pl-2.5 pr-9 text-xs font-semibold text-[#0F172A] cursor-pointer focus:outline-none focus:border-[#25B9C5]"
                        >
                          {TEMPLATE_CATALOG.map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>
                              {tpl.name}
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
                      <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
                        Import Mode
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setImportStrategy('replace')}
                          className={`h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            importStrategy === 'replace'
                              ? 'bg-[#D8F3F5] border-[#25B9C5] text-[#0F172A]'
                              : 'bg-white border-[#CBD5E1] text-[#4A5568]'
                          }`}
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportStrategy('merge')}
                          className={`h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            importStrategy === 'merge'
                              ? 'bg-[#D8F3F5] border-[#25B9C5] text-[#0F172A]'
                              : 'bg-white border-[#CBD5E1] text-[#4A5568]'
                          }`}
                        >
                          Merge
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyParsed}
                    className="w-full h-10 rounded-xl bg-[#25B9C5] hover:bg-[#1fa6b1] text-xs font-bold text-[#0F172A] shadow-xs transition-colors cursor-pointer"
                  >
                    Apply &amp; Render in Live Editor
                  </button>
                </div>
              )}

              {/* Uploaded Image Preview & Actions */}
              {uploadedImageUrl && (
                <div className="rounded-2xl border border-[#C6D1A0] bg-[#E8EBCB]/60 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={uploadedImageUrl}
                      alt="Uploaded preview"
                      className="w-16 h-16 rounded-xl object-cover border border-[#CBD5E1] bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold text-[#0F172A]">
                        Image Ready
                      </div>
                      <p className="text-[11px] text-[#4A5568] mt-0.5">
                        Use this image as your CV portrait or open the ID Scanner for NID / Passport OCR.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleApplyPhoto}
                      className="h-10 rounded-xl bg-[#F5A000] hover:bg-[#DC8F00] text-xs font-bold text-[#0F172A] cursor-pointer"
                    >
                      Use as Profile Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetAllAndClose();
                        onOpenScanner();
                      }}
                      className="h-10 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F4F6F8] text-xs font-bold text-[#1E3A5F] cursor-pointer"
                    >
                      Open NID / Passport Scanner
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          STEP 3: SOURCE DRAWER ("FROM DRIVE" & "FROM DEVICE")
          ================================================================= */}
      {isSourceDrawerOpen && activeOption && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-source-drawer-title"
          className="fixed inset-0 z-[60] flex justify-end bg-[#0F172A]/45 backdrop-blur-[1px]"
          onClick={() => {
            setIsSourceDrawerOpen(false);
            setDrivePermissionStep(false);
          }}
        >
          <div
            className="w-full max-w-sm h-full bg-white border-l border-[#CBD5E1] shadow-[0_24px_60px_rgba(15,23,42,0.28)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3
                  id="upload-source-drawer-title"
                  className="font-display text-base font-bold text-[#1E3A5F]"
                >
                  Choose File Source
                </h3>
                <p className="text-xs text-[#64748B] truncate">
                  Select where to upload your {activeOption.title} from
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSourceDrawerOpen(false);
                  setDrivePermissionStep(false);
                }}
                className="w-8 h-8 rounded-lg border border-[#CBD5E1] bg-white text-[#4A5568] hover:text-[#0F172A] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Close source drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F4F6F8]">
              {/* Option 1: From Drive */}
              <div className="rounded-2xl border border-[#CBD5E1] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setDrivePermissionStep((v) => !v)}
                  className="w-full text-left p-4 hover:bg-[#F8FAFC] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl border border-[#8ADCE3] bg-[#E6F7F8] flex items-center justify-center shrink-0">
                      <Cloud className="w-5 h-5 text-[#0F5C6E]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#1E3A5F]">
                        From Drive
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Grant file access and pick from Google Drive or Cloud
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 text-[#94A3B8] transition-transform shrink-0 ${
                      drivePermissionStep ? 'rotate-90 text-[#0F5C6E]' : ''
                    }`}
                  />
                </button>

                {drivePermissionStep && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#E2E8F0] bg-[#E8EBCB]/50 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-[#2B4C3F] leading-relaxed">
                      <ShieldCheck className="w-4 h-4 text-[#0F5C6E] shrink-0 mt-0.5" />
                      <span>
                        Allow read-only access to select your{' '}
                        <strong>{activeOption.title}</strong> ({activeOption.extensionsLabel}) from
                        Drive storage.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerNativeFilePicker('drive')}
                      className="w-full h-10 rounded-xl bg-[#25B9C5] hover:bg-[#1fa6b1] text-xs font-bold text-[#0F172A] shadow-xs transition-colors cursor-pointer"
                    >
                      Grant Access &amp; Choose from Drive
                    </button>
                  </div>
                )}
              </div>

              {/* Option 2: From Device */}
              <button
                type="button"
                onClick={() => triggerNativeFilePicker('device')}
                className="w-full text-left rounded-2xl border border-[#CBD5E1] bg-white p-4 hover:border-[#F5A000] hover:shadow-[0_6px_18px_rgba(30,58,95,0.08)] transition-all flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl border border-[#F2C96B] bg-[#FFF5DC] flex items-center justify-center shrink-0">
                    <HardDrive className="w-5 h-5 text-[#B45309]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-[#1E3A5F] group-hover:text-[#0F5C6E]">
                      From Device
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Choose a {activeOption.title} stored on your phone or computer
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F5C6E] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </div>

            <div className="p-4 border-t border-[#E2E8F0] bg-white">
              <button
                type="button"
                onClick={() => {
                  setIsSourceDrawerOpen(false);
                  setDrivePermissionStep(false);
                }}
                className="w-full h-9 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F4F6F8] text-xs font-semibold text-[#4A5568] cursor-pointer"
              >
                Back to Upload Box
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
