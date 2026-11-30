import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FilePlus2,
  FolderOpen,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { AuthUser, SavedCVRecord } from '../../services/supabaseAuth';
import { TEMPLATE_CATALOG } from '../../types/cv';

interface MyResumesModalProps {
  isOpen: boolean;
  user: AuthUser | null;
  resumes: SavedCVRecord[];
  activeRecordId: string | null;
  onClose: () => void;
  onSaveCurrent: (customTitle?: string) => void;
  onCreateNew: () => void;
  onSwitchResume: (record: SavedCVRecord) => void;
  onDuplicateResume: (recordId: string) => void;
  onRenameResume: (recordId: string, newTitle: string) => void;
  onDeleteResume: (recordId: string) => void;
}

export const MyResumesModal: React.FC<MyResumesModalProps> = ({
  isOpen,
  user,
  resumes,
  activeRecordId,
  onClose,
  onSaveCurrent,
  onCreateNew,
  onSwitchResume,
  onDuplicateResume,
  onRenameResume,
  onDeleteResume,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [newSaveTitle, setNewSaveTitle] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEditingId(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !user) return null;

  const getTemplateLabel = (tplId: string) =>
    TEMPLATE_CATALOG.find((t) => t.id === tplId)?.shortName ?? tplId;

  const handleSaveCurrentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCurrent(newSaveTitle.trim() || undefined);
    setNewSaveTitle('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-resumes-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141B24]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-[#DCE2E8] bg-[#F4F6F8] shadow-2xl overflow-hidden my-auto max-h-[88vh] flex flex-col"
      >
        {/* Header */}
        <div className="bg-white border-b border-[#E2E8F0] px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
              <FolderOpen className="w-4 h-4 text-[#25B9C5]" />
            </div>
            <div className="min-w-0">
              <h2
                id="my-resumes-title"
                className="font-display text-base font-bold text-[#1E3A5F] truncate"
              >
                My Resumes Dashboard
              </h2>
              <p className="text-xs text-[#64748B] truncate">
                Signed in as {user.fullName} ({user.email}) · {resumes.length} saved{' '}
                {resumes.length === 1 ? 'CV' : 'CVs'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F4F6F8] hover:text-[#141B24] cursor-pointer"
            aria-label="Close My Resumes"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Save Active Draft / Create New Bar */}
        <div className="bg-white border-b border-[#E2E8F0] px-6 py-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <form onSubmit={handleSaveCurrentSubmit} className="flex-1 flex items-center gap-2">
            <input
              type="text"
              value={newSaveTitle}
              onChange={(e) => setNewSaveTitle(e.target.value)}
              placeholder="Name this CV (e.g. Germany Systems Engineer CV)"
              className="flex-1 rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-xs text-[#141B24] placeholder:text-[#94A3B8] focus:border-[#25B9C5] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A000] px-3.5 py-2 text-xs font-bold text-[#141B24] hover:bg-[#DC8F00] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Current CV
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              onCreateNew();
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E3A5F]/30 bg-[#EDF2F7] px-3.5 py-2 text-xs font-bold text-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New Blank CV
          </button>
        </div>

        {/* Saved CV List */}
        <div className="flex-1 overflow-y-auto workspace-scroll p-5 space-y-3">
          {resumes.length === 0 ? (
            <div className="rounded-xl border border-[#DCE2E8] bg-white p-8 text-center space-y-2">
              <div className="font-display text-sm font-bold text-[#1E3A5F]">
                No saved CVs in your account yet
              </div>
              <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
                Click <strong>Save Current CV</strong> above to store your active resume, then create tailored duplicates for different European or international roles.
              </p>
            </div>
          ) : (
            resumes.map((rec) => {
              const isActive = rec.id === activeRecordId;
              const isEditing = editingId === rec.id;
              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border p-4 bg-white transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isActive
                      ? 'border-[#25B9C5] ring-2 ring-[#25B9C5]/25'
                      : 'border-[#DCE2E8] hover:border-[#0F5C6E]/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onRenameResume(rec.id, draftTitle);
                          setEditingId(null);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          autoFocus
                          className="flex-1 rounded-md border border-[#25B9C5] px-2.5 py-1 text-xs font-semibold text-[#141B24] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-md bg-[#1E3A5F] p-1.5 text-white hover:bg-[#0F5C6E] cursor-pointer"
                          aria-label="Confirm rename"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-[#1E3A5F] truncate">
                          {rec.title}
                        </span>
                        {isActive && (
                          <span className="text-[11px] font-bold text-[#0F5C6E]">
                            · Active
                          </span>
                        )}
                      </div>
                    )}

                    <div className="text-[11px] text-[#64748B] mt-1 font-mono-tabular">
                      <span>{getTemplateLabel(rec.state.settings.template)}</span>
                      <span className="mx-1.5">·</span>
                      <span>Updated {new Date(rec.updatedAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchResume(rec);
                        onClose();
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#E6F7F8] text-[#0F5C6E] border border-[#25B9C5]/40'
                          : 'bg-[#1E3A5F] text-white hover:bg-[#0F5C6E]'
                      }`}
                    >
                      {isActive ? 'Open' : 'Switch'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(rec.id);
                        setDraftTitle(rec.title);
                      }}
                      className="rounded-lg border border-[#DCE2E8] bg-white p-1.5 text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#1E3A5F] cursor-pointer"
                      title="Rename CV"
                      aria-label={`Rename ${rec.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateResume(rec.id)}
                      className="rounded-lg border border-[#DCE2E8] bg-white p-1.5 text-[#4A5568] hover:bg-[#F4F6F8] hover:text-[#1E3A5F] cursor-pointer"
                      title="Duplicate CV"
                      aria-label={`Duplicate ${rec.title}`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteResume(rec.id)}
                      className="rounded-lg border border-[#DCE2E8] bg-white p-1.5 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Delete CV"
                      aria-label={`Delete ${rec.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
