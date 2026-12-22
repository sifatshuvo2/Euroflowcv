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
      {/* Clean Job Category Box with Dedicated Right-Side Honey Drizzle Down-Arrow Button */}
      <div className="w-full rounded-2xl border border-[var(--border-warm)] ef-card shadow-[0_2px_6px_rgba(55,37,22,0.1)] hover:border-[#0F4E77] transition-all flex items-stretch overflow-hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className={`flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer hover:bg-[#F2ECE2] transition-colors ${
            compact ? 'px-3 py-2.5' : 'px-4 py-3'
          }`}
        >
          <div
            className={`rounded-xl bg-[#F7E8D4] border border-[#E7BD8B] flex items-center justify-center shrink-0 ${
              compact ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <Briefcase className="w-4 h-4 text-[#372516]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4E77]">
              Select Job Category
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#372516] truncate">
              {selectedLabel?.trim() ? selectedLabel : 'Select Job Category'}
            </div>
            {helperText && !compact && (
              <div className="text-[11px] text-[#6B5544] truncate mt-0.5">
                {helperText}
              </div>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Job Category Drawer"
          className="px-3.5 border-l border-[#C99F6D] bg-[#E7BD8B] hover:bg-[#DFB17A] text-[#372516] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <ChevronDown className="w-4 h-4 text-[#372516]" />
        </button>
      </div>

      {/* Slide-Over Job Category Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-category-drawer-title"
          className="no-print fixed inset-0 z-50 flex justify-end bg-[#372516]/45 backdrop-blur-[2px]"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-md h-full ef-card border-l border-[var(--border-warm)] shadow-[0_24px_60px_rgba(55,37,22,0.28)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-[var(--border-warm)] ef-subtle flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FBD271] border border-[#C99B3B] flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4 text-[#372516]" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="job-category-drawer-title"
                    className="font-display text-base font-bold text-[#372516] truncate"
                  >
                    Select Job Category
                  </h2>
                  <p className="text-xs text-[#6B5544] truncate">
                    Auto-fills Summary, Skills &amp; Experience instantly
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="btn-tactile w-8 h-8 rounded-xl border-[var(--border-warm)] ef-card text-[#372516] hover:bg-[#EDE6DA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Close job category drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & "Customize Your Own" Section */}
            <div className="p-4 border-b border-[var(--border-warm)] ef-card space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6B5544] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search job categories (e.g. Developer, Visa, Nurse)..."
                  className="w-full h-10 rounded-xl border ef-input pl-9 pr-3 text-xs font-medium placeholder:text-[#6B5544] focus:outline-none focus:border-[#0F4E77]"
                />
              </div>

              {/* Matcha Customize Your Own sub-plate */}
              <div className="rounded-xl border border-[#6F8B5D] bg-[#89A377] overflow-hidden shadow-[0_3px_6px_rgba(55,37,22,0.14)]">
                <button
                  type="button"
                  onClick={() => setShowCustomInput((v) => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#7D976B] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#372516]">
                    <Edit3 className="w-3.5 h-3.5 text-[#372516]" />
                    <span>+ Customize Your Own</span>
                  </span>
                  <span className="text-[11px] font-bold text-[#372516]">
                    {showCustomInput ? 'Hide' : 'Custom role'}
                  </span>
                </button>

                {showCustomInput && (
                  <form
                    onSubmit={handleApplyCustom}
                    className="px-3.5 pb-3.5 pt-2 space-y-2 border-t border-[#6F8B5D] bg-[#FAF8F5]"
                  >
                    <input
                      type="text"
                      value={customValue}
                      onChange={(e) => setCustomValue(e.target.value)}
                      placeholder="Type any job category or title (e.g. Pharmacist, Architect)..."
                      autoFocus
                      className="w-full h-9 rounded-lg border border-[#D8C7B2] bg-white px-3 text-xs font-medium text-[#372516] placeholder:text-[#6B5544] focus:outline-none focus:border-[#0F4E77]"
                    />
                    <button
                      type="submit"
                      disabled={!customValue.trim()}
                      className="btn-tactile w-full h-9 rounded-lg bg-[#FBD271] border-[#C99B3B] hover:bg-[#F5C553] text-xs font-bold text-[#372516] disabled:opacity-50 cursor-pointer"
                    >
                      Apply Custom Category
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Grouped Category List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 ef-workspace">
              {groupedCategories.length === 0 ? (
                <div className="rounded-2xl border ef-card p-5 text-center space-y-2.5">
                  <Sparkles className="w-5 h-5 text-[#0F4E77] mx-auto" />
                  <p className="text-xs font-semibold text-[#372516]">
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
                    className="btn-tactile h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FBD271] border-[#C99B3B] hover:bg-[#F5C553] px-4 text-xs font-bold text-[#372516] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Use &ldquo;{searchQuery.trim()}&rdquo; as Custom Category</span>
                  </button>
                </div>
              ) : (
                groupedCategories.map(([groupName, items]) => (
                  <div key={groupName} className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B5544] px-1">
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
                            className={`btn-tactile w-full text-left rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer ${
                              isActive
                                ? 'border-[#C99B3B] bg-[#FBD271] text-[#372516]'
                                : 'border-[var(--border-warm)] ef-card text-[#372516] hover:border-[#0F4E77] hover:bg-[#F7E8D4]/50'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: cat.accentColor }}
                              />
                              <span className="text-xs font-bold truncate">{cat.label}</span>
                            </span>
                            {isActive && (
                              <Check className="w-4 h-4 text-[#372516] shrink-0" />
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
      )}
    </>
  );
};
