import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  ChevronDown,
  Edit3,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { RolePresetId } from '../../types/cv';
import { RoleCategoryId } from '../../utils/roleSuggestions';

export interface JobCategoryOption {
  id: string;
  label: string;
  group: string;
  rolePresetId: RolePresetId;
  suggestionCategoryId: RoleCategoryId;
  accentColor: string;
}

export interface JobCategorySelection {
  id: string;
  label: string;
  isCustom: boolean;
  rolePresetId: RolePresetId;
  suggestionCategoryId: RoleCategoryId | null;
}

export const JOB_CATEGORIES: JobCategoryOption[] = [
  {
    id: 'proprietor-ceo',
    label: 'Proprietor / CEO — Operations & Management',
    group: 'Leadership & Management',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'executive-director',
    accentColor: '#F59E0B',
  },
  {
    id: 'executive-director',
    label: 'Executive Director / General Manager',
    group: 'Leadership & Management',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'executive-director',
    accentColor: '#25B9C5',
  },
  {
    id: 'operations-project-manager',
    label: 'Operations & Project Manager',
    group: 'Leadership & Management',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'executive-director',
    accentColor: '#86B8B1',
  },
  {
    id: 'travel-visa-consultant',
    label: 'Travel, Ticketing & Visa Consultant',
    group: 'Business & Consulting',
    rolePresetId: 'europe-visa',
    suggestionCategoryId: 'travel-visa-consultant',
    accentColor: '#25B9C5',
  },
  {
    id: 'sales-business-dev',
    label: 'Sales & Business Development',
    group: 'Business & Consulting',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'sales-marketing',
    accentColor: '#F5A000',
  },
  {
    id: 'digital-marketing-seo',
    label: 'Digital Marketing & SEO Specialist',
    group: 'Business & Consulting',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'sales-marketing',
    accentColor: '#F8D49D',
  },
  {
    id: 'finance-accounting',
    label: 'Finance, Banking & Accounting',
    group: 'Business & Consulting',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'executive-director',
    accentColor: '#BEE3F8',
  },
  {
    id: 'hr-talent-acquisition',
    label: 'HR & Talent Acquisition',
    group: 'Business & Consulting',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'receptionist-admin',
    accentColor: '#C9D6A3',
  },
  {
    id: 'software-web-developer',
    label: 'Software / Web Developer',
    group: 'Technology & Data',
    rolePresetId: 'it-tech',
    suggestionCategoryId: 'software-web-developer',
    accentColor: '#25B9C5',
  },
  {
    id: 'it-cloud-engineer',
    label: 'IT Support, Network & Cloud Engineer',
    group: 'Technology & Data',
    rolePresetId: 'it-tech',
    suggestionCategoryId: 'software-web-developer',
    accentColor: '#93C5FD',
  },
  {
    id: 'data-analyst-bi',
    label: 'Data Analyst & BI Specialist',
    group: 'Technology & Data',
    rolePresetId: 'it-tech',
    suggestionCategoryId: 'software-web-developer',
    accentColor: '#A7DFC9',
  },
  {
    id: 'graphic-ui-ux-designer',
    label: 'Graphic & UI/UX Designer',
    group: 'Creative & Media',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'sales-marketing',
    accentColor: '#F8C9B6',
  },
  {
    id: 'receptionist-admin',
    label: 'Receptionist / Front Desk & Admin',
    group: 'Admin & Customer Care',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'receptionist-admin',
    accentColor: '#E8EBCB',
  },
  {
    id: 'customer-support',
    label: 'Customer Support & Operations',
    group: 'Admin & Customer Care',
    rolePresetId: 'corporate-mgmt',
    suggestionCategoryId: 'receptionist-admin',
    accentColor: '#D8F3F5',
  },
  {
    id: 'healthcare-nursing',
    label: 'Healthcare, Nursing & Caregiver',
    group: 'Healthcare & Education',
    rolePresetId: 'europe-visa',
    suggestionCategoryId: 'international-global',
    accentColor: '#B8EAD9',
  },
  {
    id: 'teacher-academic-research',
    label: 'Teacher, Lecturer & Academic Research',
    group: 'Healthcare & Education',
    rolePresetId: 'study-abroad',
    suggestionCategoryId: 'international-global',
    accentColor: '#BEE3F8',
  },
  {
    id: 'engineering-manufacturing',
    label: 'Civil, Mechanical & Electrical Engineer',
    group: 'Engineering & Trades',
    rolePresetId: 'it-tech',
    suggestionCategoryId: 'technician-skilled-trade',
    accentColor: '#F2C96B',
  },
  {
    id: 'technician-skilled-trade',
    label: 'Technician, Mechanic & Skilled Trade',
    group: 'Engineering & Trades',
    rolePresetId: 'skilled-trades',
    suggestionCategoryId: 'technician-skilled-trade',
    accentColor: '#F5A000',
  },
  {
    id: 'hospitality-hotel-chef',
    label: 'Hospitality, Chef & Hotel Management',
    group: 'Hospitality & Logistics',
    rolePresetId: 'skilled-trades',
    suggestionCategoryId: 'technician-skilled-trade',
    accentColor: '#F8D49D',
  },
  {
    id: 'logistics-warehouse-driver',
    label: 'Logistics, Warehouse & Driver',
    group: 'Hospitality & Logistics',
    rolePresetId: 'skilled-trades',
    suggestionCategoryId: 'technician-skilled-trade',
    accentColor: '#C9D6A3',
  },
  {
    id: 'international-european-applicant',
    label: 'Global Career & Relocation Applicant',
    group: 'Global Career & Study',
    rolePresetId: 'europe-visa',
    suggestionCategoryId: 'international-global',
    accentColor: '#0F4E77',
  },
];

interface JobCategorySelectorProps {
  selectedLabel?: string;
  onSelect: (selection: JobCategorySelection) => void;
  compact?: boolean;
  helperText?: string;
}

export const JobCategorySelector: React.FC<JobCategorySelectorProps> = ({
  selectedLabel,
  onSelect,
  compact = false,
  helperText,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customValue, setCustomValue] = useState('');

  const groupedCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? JOB_CATEGORIES.filter(
          (cat) =>
            cat.label.toLowerCase().includes(q) || cat.group.toLowerCase().includes(q)
        )
      : JOB_CATEGORIES;

    const map = new Map<string, JobCategoryOption[]>();
    filtered.forEach((cat) => {
      const list = map.get(cat.group) ?? [];
      list.push(cat);
      map.set(cat.group, list);
    });
    return Array.from(map.entries());
  }, [searchQuery]);

  const handleClose = () => {
    setIsOpen(false);
    setSearchQuery('');
    setShowCustomInput(false);
  };

  const handlePickCategory = (cat: JobCategoryOption) => {
    onSelect({
      id: cat.id,
      label: cat.label,
      isCustom: false,
      rolePresetId: cat.rolePresetId,
      suggestionCategoryId: cat.suggestionCategoryId,
    });
    handleClose();
  };

  const handleApplyCustom = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customValue.trim();
    if (!trimmed) return;
    onSelect({
      id: 'custom',
      label: trimmed,
      isCustom: true,
      rolePresetId: 'corporate-mgmt',
      suggestionCategoryId: null,
    });
    setCustomValue('');
    handleClose();
  };

  return (
    <>
      {/* Clean Job Category Box matching Custom Headline floating inset rounded-chevron style */}
      <div className="relative flex items-center w-full">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className={`w-full min-w-0 text-left flex items-center rounded-xl border border-[var(--border-warm)] ef-input transition-colors cursor-pointer ${
            compact ? 'h-[42px] pl-3.5 pr-10 text-sm font-medium' : 'min-h-[48px] pl-3.5 pr-11 py-2 gap-2.5'
          }`}
        >
          {!compact && (
            <div className="w-8 h-8 rounded-lg bg-[#F3E2CA] border border-[#D4B185] flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4 text-[#734A22]" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            {!compact && (
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#6D428F] leading-tight">
                Select Job Category
              </div>
            )}
            <div className={`text-[#2B207E] truncate ${compact ? 'text-sm font-medium' : 'text-xs sm:text-sm font-bold'}`}>
              {selectedLabel?.trim() ? selectedLabel : 'Select Job Category'}
            </div>
            {helperText && !compact && (
              <div className="text-[11px] text-[#544B7D] truncate mt-0.5">
                {helperText}
              </div>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Job Category Drawer"
          className="chevron-pill absolute right-1.5 h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer"
        >
          <ChevronDown className="w-4 h-4 text-[#2B207E]" />
        </button>
      </div>

      {/* Slide-Over Job Category Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-category-drawer-title"
          className="no-print fixed inset-0 z-50 flex justify-end bg-[#2B207E]/45 backdrop-blur-xs"
          onClick={handleClose}
        >
          <div
            style={
              {
                '--plate-c1': '#6D428F',
                '--plate-c2': '#2B207E',
                '--plate-c3': '#D74043',
              } as React.CSSProperties
            }
            className="drawer-rim-plate w-full max-w-md h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-rim-plate-inner">
              {/* Cohesive Royal-Plum Drawer Header */}
              <div className="px-5 py-4 border-b border-white/15 bg-gradient-to-r from-[#6D428F] via-[#5B357D] to-[#2B207E] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-white/18 border border-white/30 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="job-category-drawer-title"
                      className="font-display text-base font-bold text-white truncate"
                    >
                      Select Job Category
                    </h2>
                    <p className="text-xs text-white/85 truncate">
                      Auto-fills Summary, Skills &amp; Experience instantly
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-8 h-8 rounded-[9px] bg-white/15 border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                  aria-label="Close job category drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search & "Customize Your Own" Section */}
              <div className="p-4 border-b border-[var(--border-warm)] bg-[#FCFBF5] space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#544B7D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search job categories (e.g. Developer, Visa, Nurse)..."
                    className="w-full h-10 rounded-[10px] border ef-input pl-9 pr-3 text-xs font-medium text-[#2B207E] placeholder:text-[#6B6392] focus:outline-none focus:border-[#6D428F]"
                  />
                </div>

                {/* High-contrast white-on-plum Customize Your Own banner */}
                <div className="rounded-[12px] border border-[#563274] overflow-hidden shadow-[0_4px_12px_rgba(109,66,143,0.18)]">
                  <button
                    type="button"
                    onClick={() => setShowCustomInput((v) => !v)}
                    className="btn-mb-matcha w-full rounded-none border-0 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                      <Edit3 className="w-3.5 h-3.5 text-white shrink-0" />
                      <span className="text-white">+ Customize Your Own</span>
                    </span>
                    <span className="text-[11px] font-bold text-white/95 whitespace-nowrap">
                      {showCustomInput ? 'Hide' : 'Custom role'}
                    </span>
                  </button>

                  {showCustomInput && (
                    <form
                      onSubmit={handleApplyCustom}
                      className="px-3.5 pb-3.5 pt-2.5 space-y-2 border-t border-[var(--border-warm)] bg-[#FFFFF6]"
                    >
                      <input
                        type="text"
                        value={customValue}
                        onChange={(e) => setCustomValue(e.target.value)}
                        placeholder="Type any job category or title (e.g. Pharmacist, Architect)..."
                        autoFocus
                        className="w-full h-9 rounded-[9px] border ef-input px-3 text-xs font-medium text-[#2B207E] placeholder:text-[#6B6392] focus:outline-none focus:border-[#6D428F]"
                      />
                      <button
                        type="submit"
                        disabled={!customValue.trim()}
                        className="btn-mb-lemon w-full h-9 rounded-[9px] text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                      >
                        Apply Custom Category
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Grouped Category List */}
              <div className="flex-1 overflow-y-auto workspace-scroll p-4 space-y-4 bg-[#FFFFF6]">
                {groupedCategories.length === 0 ? (
                  <div className="rounded-[14px] bento-plate border border-[var(--border-warm)] p-5 text-center space-y-2.5">
                    <Sparkles className="w-5 h-5 text-[#6D428F] mx-auto" />
                    <p className="text-xs font-semibold text-[#2B207E]">
                      No preset matched &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect({
                          id: 'custom',
                          label: searchQuery.trim(),
                          isCustom: true,
                          rolePresetId: 'corporate-mgmt',
                          suggestionCategoryId: null,
                        });
                        handleClose();
                      }}
                      className="btn-mb-lemon h-9 inline-flex items-center justify-center gap-1.5 rounded-[10px] px-4 text-xs font-bold text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-white" />
                      <span>Use &ldquo;{searchQuery.trim()}&rdquo; as Custom Category</span>
                    </button>
                  </div>
                ) : (
                  groupedCategories.map(([groupName, items]) => (
                    <div key={groupName} className="space-y-1.5">
                      <div className="text-[11px] font-bold tracking-wide text-[#544B7D] px-1">
                        {groupName}
                      </div>
                      <div className="space-y-1.5">
                        {items.map((cat) => {
                          const isActive =
                            selectedLabel?.trim().toLowerCase() === cat.label.toLowerCase();
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handlePickCategory(cat)}
                              className={`w-full text-left rounded-[11px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                                isActive
                                  ? 'btn-mb-lemon text-white'
                                  : 'bg-[#FCFBF5] border border-[rgba(109,66,143,0.22)] text-[#2B207E] hover:border-[#6D428F]/60 hover:bg-[#F2ECF8]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2.5 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                                  style={{ backgroundColor: cat.accentColor }}
                                />
                                <span className={`text-xs font-bold truncate ${isActive ? 'text-white' : 'text-[#2B207E]'}`}>
                                  {cat.label}
                                </span>
                              </span>
                              {isActive && (
                                <Check className="w-4 h-4 text-white shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
