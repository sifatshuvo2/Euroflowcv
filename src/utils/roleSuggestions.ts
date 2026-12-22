import { CVState, SkillItem, WorkExperienceItem } from '../types/cv';

export type RoleCategoryId =
  | 'executive-director'
  | 'travel-visa-consultant'
  | 'software-web-developer'
  | 'sales-marketing'
  | 'receptionist-admin'
  | 'technician-skilled-trade'
  | 'international-global';

export interface RoleSuggestionPack {
  id: RoleCategoryId | 'custom';
  categoryLabel: string;
  designation: string;
  keywords: string[];
  summary: string;
  skills: Array<Omit<SkillItem, 'id'>>;
  experience: Array<Omit<WorkExperienceItem, 'id'>>;
  guidance: {
    en: string;
    bn: string;
    replaceHintEn: string;
    replaceHintBn: string;
  };
}

export const ROLE_SUGGESTION_PACKS: RoleSuggestionPack[] = [
  {
    id: 'executive-director',
    categoryLabel: 'Proprietor / CEO — Operations & Management',
    designation: 'Proprietor / CEO — Operations & Management',
    keywords: [
      'proprietor',
      'ceo',
      'founder',
      'executive',
      'director',
      'coo',
      'managing director',
      'general manager',
      'vp',
      'head of operations',
      'operations & management',
      'leadership',
      'sanaf',
    ],
    summary:
      'Accomplished Proprietor & Operations Manager driving reliable business growth, digital workflow excellence, and high-performance team leadership.',
    skills: [
      {
        name: 'Operations Management',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Leadership',
        category: 'soft',
        level: 5,
      },
      {
        name: 'Brand Identity',
        category: 'digital',
        skillDomain: 'Digital Content Creation',
        level: 5,
      },
      {
        name: 'Workflow Automation',
        category: 'digital',
        skillDomain: 'Problem Solving',
        level: 5,
      },
      {
        name: 'Client Relations',
        category: 'soft',
        level: 5,
      },
    ],
    experience: [
      {
        jobTitle: 'Proprietor / CEO',
        employer: 'SANAF CREATIVE',
        city: 'Dhaka',
        country: 'Bangladesh',
        startDate: '2021',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Directed company strategy, daily operations, and end-to-end delivery across diverse client engagements.',
          '- Expanded long-term partner relationships through consistent quality standards and structured project execution.',
          '- Built streamlined digital workflows and mentored multidisciplinary team members for timely delivery.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Clean executive leadership summary, strategic skills, and ready-to-use experience.',
      bn: 'পরিচ্ছন্ন এক্সিকিউটিভ সারাংশ, কৌশলগত দক্ষতা এবং প্রস্তুত অভিজ্ঞতা যুক্ত করা হয়েছে।',
      replaceHintEn: 'Customize employer or location anytime if needed.',
      replaceHintBn: 'প্রয়োজনে প্রতিষ্ঠানের নাম বা শহর পরিবর্তন করতে পারেন।',
    },
  },
  {
    id: 'travel-visa-consultant',
    categoryLabel: 'Travel & Visa Consultant',
    designation: 'Travel, Ticketing & Visa Processing Consultant',
    keywords: [
      'travel',
      'visa',
      'consultant',
      'ticketing',
      'immigration',
      'tour',
      'agency',
      'airline',
      'gds',
      'sabre',
      'amadeus',
      'schengen',
      'relocation',
    ],
    summary:
      'Detail-oriented **Travel & Visa Consultant** experienced in advising clients on Schengen, UK, GCC, and international visa documentation, GDS air ticketing, and tailored itinerary planning. Recognized for high embassy file accuracy, clear applicant guidance, and responsive service.',
    skills: [
      {
        name: 'Visa Documentation & Embassy File Verification',
        category: 'technical',
        level: 5,
      },
      {
        name: 'GDS Systems (Amadeus / Sabre / Galileo)',
        category: 'digital',
        skillDomain: 'Information & Data Literacy',
        level: 5,
      },
      {
        name: 'Schengen, UK & Global Tourist/Work Visa Rules',
        category: 'technical',
        level: 5,
      },
      {
        name: 'CRM & Online Booking Portals (VFS / TLScontact)',
        category: 'digital',
        skillDomain: 'Communication & Collaboration',
        level: 5,
      },
      {
        name: 'Tour Package Costing & Hotel Contracting',
        category: 'technical',
        level: 4,
      },
      {
        name: 'Multilingual Client Counseling & Objection Handling',
        category: 'soft',
        level: 5,
      },
    ],
    experience: [
      {
        jobTitle: 'Senior Travel & Visa Consultant',
        employer: 'Horizon Global Travel Consultancy',
        city: 'Berlin',
        country: 'Germany',
        startDate: '2021',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Managed international tourist, student, and work visa files with thorough checklist verification and strong approval consistency.',
          '- Issued domestic and international air tickets via GDS portals, handling reissues, refunds, and corporate itineraries.',
          '- Guided applicants through embassy appointment scheduling, cover letters, travel insurance, and hotel documentation.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Focused on embassy compliance, GDS ticketing software, and client consultation.',
      bn: 'অ্যাম্বাসি ডকুমেন্ট যাচাই, GDS টিকেটিং ও ক্লায়েন্ট পরামর্শের জন্য প্রস্তুত টেক্সট।',
      replaceHintEn: 'Customize agency name or city if needed.',
      replaceHintBn: 'প্রয়োজনে এজেন্সির নাম বা শহর পরিবর্তন করতে পারেন।',
    },
  },
  {
    id: 'software-web-developer',
    categoryLabel: 'Software / Web Developer',
    designation: 'Full-Stack Software & Web Developer',
    keywords: [
      'software',
      'developer',
      'web',
      'frontend',
      'backend',
      'full-stack',
      'fullstack',
      'react',
      'javascript',
      'typescript',
      'node',
      'python',
      'programmer',
      'engineer',
      'it',
      'data',
      'cloud',
    ],
    summary:
      'Results-focused **Software & Web Developer** skilled in building responsive web applications, clean REST APIs, and scalable cloud-backed products using **JavaScript, TypeScript, React, and PostgreSQL**. Committed to maintainable code, fast UI performance, and accessible user experiences.',
    skills: [
      {
        name: 'HTML5, CSS3, Tailwind CSS & Responsive UI',
        category: 'technical',
        level: 5,
      },
      {
        name: 'JavaScript (ES6+), TypeScript & React',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Node.js, REST APIs & PostgreSQL / Cloud Databases',
        category: 'technical',
        level: 4,
      },
      {
        name: 'Git, GitHub Actions & Cloud Deployment',
        category: 'digital',
        skillDomain: 'Digital Content Creation',
        level: 5,
      },
      {
        name: 'Web Security, Auth & Performance Profiling',
        category: 'digital',
        skillDomain: 'Safety & Privacy',
        level: 4,
      },
      {
        name: 'Agile Sprint Planning & Code Reviews',
        category: 'soft',
        level: 4,
      },
    ],
    experience: [
      {
        jobTitle: 'Software / Web Developer',
        employer: 'Nordic Digital Product Studio',
        city: 'Munich',
        country: 'Germany',
        startDate: '2022',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Engineered responsive web applications with mobile-first performance and WCAG-compliant interface clarity.',
          '- Built modular frontend components and automated CI/CD deployment workflows for fast, reliable releases.',
          '- Integrated secure authentication and relational database persistence with clean API architecture.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Concrete engineering stack, cloud deployment, and clean delivery highlights.',
      bn: 'প্রযুক্তি স্ট্যাক, ক্লাউড ডেপ্লয়মেন্ট ও সফটওয়্যার ডেভেলপমেন্ট অভিজ্ঞতা যুক্ত হয়েছে।',
      replaceHintEn: 'Customize company name or stack details if desired.',
      replaceHintBn: 'প্রয়োজনে কোম্পানির নাম বা টেকনোলজি পরিবর্তন করতে পারেন।',
    },
  },
  {
    id: 'sales-marketing',
    categoryLabel: 'Sales & Marketing',
    designation: 'Sales, Growth & Digital Marketing Executive',
    keywords: [
      'sales',
      'marketing',
      'business development',
      'digital marketing',
      'seo',
      'social media',
      'account manager',
      'brand',
      'growth',
      'designer',
      'creative',
    ],
    summary:
      'Target-driven **Sales & Marketing Specialist** experienced in expanding B2B/B2C revenue pipelines, managing high-converting digital campaigns, and nurturing long-term client relationships. Known for structured CRM follow-up, persuasive pitch delivery, and consistent quota performance.',
    skills: [
      {
        name: 'B2B / B2C Consultative Sales & Negotiation',
        category: 'soft',
        level: 5,
      },
      {
        name: 'Meta Ads, Google Ads & SEO Campaign Analytics',
        category: 'digital',
        skillDomain: 'Digital Content Creation',
        level: 5,
      },
      {
        name: 'CRM Pipeline Management (HubSpot / Salesforce)',
        category: 'digital',
        skillDomain: 'Information & Data Literacy',
        level: 4,
      },
      {
        name: 'Lead Generation & Conversion Optimization',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Key Account Retention & Proposal Pitching',
        category: 'soft',
        level: 5,
      },
      {
        name: 'Market Research & Competitor Benchmarking',
        category: 'technical',
        level: 4,
      },
    ],
    experience: [
      {
        jobTitle: 'Sales & Marketing Executive',
        employer: 'Summit Commercial & Brand Partners',
        city: 'Amsterdam',
        country: 'Netherlands',
        startDate: '2022',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Expanded new client acquisitions and maintained strong quarterly account retention across key territories.',
          '- Executed targeted search and social media campaigns to grow qualified inbound pipeline volume.',
          '- Managed structured CRM follow-up workflows and weekly performance reporting for leadership.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Focused on pipeline growth, CRM fluency, and client retention.',
      bn: 'বিক্রয় প্রবৃদ্ধি, ডিজিটাল মার্কেটিং ও ক্লায়েন্ট সম্পর্ক ব্যবস্থাপনার জন্য প্রস্তুত।',
      replaceHintEn: 'Adjust territory or brand details anytime.',
      replaceHintBn: 'প্রয়োজনে প্রতিষ্ঠানের নাম বা শহর আপডেট করতে পারেন।',
    },
  },
  {
    id: 'receptionist-admin',
    categoryLabel: 'Receptionist / Admin',
    designation: 'Front Desk Receptionist & Office Administrator',
    keywords: [
      'receptionist',
      'admin',
      'administration',
      'office',
      'front desk',
      'coordinator',
      'secretary',
      'assistant',
      'customer service',
      'support',
      'hr',
      'data entry',
    ],
    summary:
      'Organized and courteous **Front Desk & Office Administrator** skilled in managing executive calendars, visitor hospitality, multi-channel communications, and accurate digital filing. Proficient in **Microsoft Office, Google Workspace**, and smooth cross-department coordination.',
    skills: [
      {
        name: 'Front Desk Hospitality & Visitor Management',
        category: 'soft',
        level: 5,
      },
      {
        name: 'Microsoft Office (Word, Excel) & Google Workspace',
        category: 'digital',
        skillDomain: 'Communication & Collaboration',
        level: 5,
      },
      {
        name: 'Scheduling, Travel Booking & Vendor Coordination',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Document Archiving & Confidential Record Keeping',
        category: 'digital',
        skillDomain: 'Information & Data Literacy',
        level: 5,
      },
      {
        name: 'Invoice Tracking & Petty Cash Reconciliation',
        category: 'technical',
        level: 4,
      },
      {
        name: 'Clear Written & Telephone Communication',
        category: 'soft',
        level: 5,
      },
    ],
    experience: [
      {
        jobTitle: 'Receptionist & Administrative Officer',
        employer: 'Central Business & Corporate Hub',
        city: 'Vienna',
        country: 'Austria',
        startDate: '2022',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Welcomed daily guests and coordinated incoming phone, email, and courier communications promptly.',
          '- Maintained organized digital attendance, supplier invoices, and meeting room calendars for internal teams.',
          '- Prepared accurate weekly office expense summaries and supported smooth staff onboarding paperwork.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Highlights hospitality, office software mastery, and scheduling precision.',
      bn: 'অফিস প্রশাসন, সময় ব্যবস্থাপনা ও যোগাযোগ দক্ষতার জন্য প্রস্তুত টেক্সট।',
      replaceHintEn: 'Customize employer or location anytime.',
      replaceHintBn: 'প্রয়োজনে প্রতিষ্ঠানের নাম বা শহর আপডেট করতে পারেন।',
    },
  },
  {
    id: 'technician-skilled-trade',
    categoryLabel: 'Technician / Skilled Trade',
    designation: 'Certified Technical & Maintenance Specialist',
    keywords: [
      'technician',
      'electrician',
      'mechanic',
      'plumber',
      'welder',
      'hvac',
      'driver',
      'warehouse',
      'maintenance',
      'operator',
      'trade',
      'hospitality',
      'chef',
      'construction',
      'logistics',
      'engineer',
    ],
    summary:
      'Hands-on **Certified Technical & Maintenance Specialist** experienced in installation, preventive maintenance, fault diagnostics, and occupational safety compliance. Proven dependability in fast-paced industrial and international worksite environments with a strong safety record.',
    skills: [
      {
        name: 'Preventive Maintenance & Fault Diagnostics',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Schematic Reading & Calibration Tools',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Occupational Health & Safety (OSHA / EU Safety)',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Digital Work-Order Logging & Inspection Apps',
        category: 'digital',
        skillDomain: 'Problem Solving',
        level: 4,
      },
      {
        name: 'Equipment Installation & Quality Testing',
        category: 'technical',
        level: 5,
      },
      {
        name: 'Shift Teamwork & Punctual Task Execution',
        category: 'soft',
        level: 5,
      },
    ],
    experience: [
      {
        jobTitle: 'Maintenance & Installation Technician',
        employer: 'EuroTech Industrial Services',
        city: 'Stuttgart',
        country: 'Germany',
        startDate: '2021',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Performed routine preventive maintenance and rapid troubleshooting to keep core systems operating reliably.',
          '- Followed strict workplace safety checklists, inspection protocols, and quality verification standards.',
          '- Completed daily digital service logs and coordinated smoothly with supervisors to meet tight schedules.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Covers preventive maintenance, safety compliance, and technical diagnostics.',
      bn: 'রক্ষণাবেক্ষণ, সেফটি নিয়মাবলি ও কারিগরি দক্ষতার জন্য প্রস্তুত টেক্সট।',
      replaceHintEn: 'Customize workshop or equipment specialties anytime.',
      replaceHintBn: 'প্রয়োজনে প্রতিষ্ঠানের নাম বা যন্ত্রপাতির ধরন যোগ করুন।',
    },
  },
  {
    id: 'international-global',
    categoryLabel: 'Global Career & Relocation Applicant',
    designation: 'Global Operations & Relocation Specialist',
    keywords: [
      'europe',
      'international',
      'relocation',
      'erasmus',
      'student',
      'graduate',
      'internship',
      'work permit',
      'abroad',
      'healthcare',
      'nursing',
      'teacher',
      'academic',
      'research',
    ],
    summary:
      'Adaptable **International Professional** combining structured academic training, cross-cultural teamwork, and strong digital collaboration fluency. Well-prepared for international employers, graduate programs, and multicultural project delivery with clear communication standards.',
    skills: [
      {
        name: 'Cross-Cultural Communication & International Teamwork',
        category: 'soft',
        level: 5,
      },
      {
        name: 'Information & Data Literacy',
        category: 'digital',
        skillDomain: 'Information & Data Literacy',
        level: 5,
      },
      {
        name: 'Digital Collaboration (Teams, Slack, Workspace)',
        category: 'digital',
        skillDomain: 'Communication & Collaboration',
        level: 5,
      },
      {
        name: 'Project Documentation & Quality Reporting',
        category: 'technical',
        level: 4,
      },
      {
        name: 'GDPR & Digital Safety Awareness',
        category: 'digital',
        skillDomain: 'Safety & Privacy',
        level: 4,
      },
      {
        name: 'Time Management & Independent Relocation Readiness',
        category: 'soft',
        level: 5,
      },
    ],
    experience: [
      {
        jobTitle: 'International Operations Associate',
        employer: 'Continental Advisory & Partner Group',
        city: 'Brussels',
        country: 'Belgium',
        startDate: '2022',
        endDate: 'Present',
        isPresent: true,
        highlights: [
          '- Delivered core operational tasks in compliance with international documentation and service standards.',
          '- Collaborated with multicultural teams and stakeholders to complete key deliverables on schedule.',
          '- Maintained organized digital records and supported continuous workflow improvements.',
        ].join('\n'),
      },
    ],
    guidance: {
      en: 'Tailored for global and cross-border applications with modern digital skills.',
      bn: 'আন্তর্জাতিক ও ইউরোপীয় চাকরির আবেদনের জন্য প্রস্তুত সারাংশ ও দক্ষতা।',
      replaceHintEn: 'Customize role title or organization anytime.',
      replaceHintBn: 'প্রয়োজনে পদবি বা প্রতিষ্ঠানের নাম পরিবর্তন করতে পারেন।',
    },
  },
];

/**
 * Matches a selected category or free-typed job designation to the closest curated pack,
 * or synthesizes clean, ready-to-use professional content for any custom role.
 */
export function resolveRoleSuggestion(
  query: string,
  selectedCategoryId?: RoleCategoryId | null
): RoleSuggestionPack {
  const trimmed = query.trim();

  if (selectedCategoryId && !trimmed) {
    const exact = ROLE_SUGGESTION_PACKS.find((p) => p.id === selectedCategoryId);
    if (exact) return exact;
  }

  if (trimmed) {
    const lower = trimmed.toLowerCase();
    let bestPack: RoleSuggestionPack | null = null;
    let bestScore = 0;

    for (const pack of ROLE_SUGGESTION_PACKS) {
      let score = 0;
      if (
        pack.categoryLabel.toLowerCase().includes(lower) ||
        lower.includes(pack.categoryLabel.toLowerCase())
      ) {
        score += 5;
      }
      if (pack.designation.toLowerCase().includes(lower)) {
        score += 4;
      }
      for (const kw of pack.keywords) {
        if (lower.includes(kw)) {
          score += kw.length > 4 ? 3 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestPack = pack;
      }
    }

    if (bestPack && bestScore >= 2) {
      const customDesignation =
        trimmed.length >= 3 && !bestPack.designation.toLowerCase().includes(lower)
          ? trimmed
          : bestPack.designation;
      return {
        ...bestPack,
        designation: customDesignation,
        experience: bestPack.experience.map((exp, idx) =>
          idx === 0 && trimmed.length >= 3 ? { ...exp, jobTitle: customDesignation } : exp
        ),
      };
    }

    const cleanRole = trimmed
      .split(/\s+/)
      .map((w) => (w.length > 1 ? w[0].toUpperCase() + w.slice(1) : w.toUpperCase()))
      .join(' ');

    return {
      id: 'custom',
      categoryLabel: cleanRole,
      designation: cleanRole,
      keywords: [lower],
      summary: `Dedicated **${cleanRole}** with solid hands-on experience delivering reliable, high-quality results across modern operations. Recognized for strong attention to detail, digital workflow fluency, and clear collaboration with teams and clients.`,
      skills: [
        {
          name: `${cleanRole} Core Operations & Best Practices`,
          category: 'technical',
          level: 5,
        },
        {
          name: 'Workflow Reporting & Digital Documentation',
          category: 'digital',
          skillDomain: 'Information & Data Literacy',
          level: 4,
        },
        {
          name: 'Client & Cross-Team Communication',
          category: 'digital',
          skillDomain: 'Communication & Collaboration',
          level: 5,
        },
        {
          name: 'Quality Assurance & Process Improvement',
          category: 'technical',
          level: 4,
        },
        {
          name: 'Problem Solving & Deadline Management',
          category: 'soft',
          level: 5,
        },
        {
          name: 'International Workplace Compliance',
          category: 'soft',
          level: 4,
        },
      ],
      experience: [
        {
          jobTitle: cleanRole,
          employer: 'Global Enterprise Organization',
          city: 'Berlin',
          country: 'Germany',
          startDate: '2022',
          endDate: 'Present',
          isPresent: true,
          highlights: [
            `- Managed core **${cleanRole}** responsibilities while maintaining consistent service quality and operational accuracy.`,
            '- Streamlined daily workflow tracking and reporting to support smooth project completion on schedule.',
            '- Collaborated across departments to resolve challenges proactively and uphold professional standards.',
          ].join('\n'),
        },
      ],
      guidance: {
        en: `Clean Summary, Skills, and Experience auto-placed for "${cleanRole}".`,
        bn: `"${cleanRole}" পদের জন্য প্রস্তুত সারাংশ, দক্ষতা ও অভিজ্ঞতা যুক্ত করা হয়েছে।`,
        replaceHintEn: 'Adjust organization or location anytime.',
        replaceHintBn: 'প্রয়োজনে কোম্পানির নাম বা শহর পরিবর্তন করতে পারেন।',
      },
    };
  }

  return ROLE_SUGGESTION_PACKS[0];
}

/**
 * Automatically populates clean, ready-to-use Summary, Skills, and Experience
 * whenever the user chooses a Job Category or types a custom role—preserving
 * personal identity (name, photo, email, phone, location) safely.
 */
export function buildCVWithJobCategory(
  prev: CVState,
  selection: {
    label: string;
    isCustom: boolean;
    suggestionCategoryId: RoleCategoryId | null;
  },
  idFactory: (prefix: string) => string
): CVState {
  const pack = resolveRoleSuggestion(
    selection.label,
    selection.isCustom ? null : selection.suggestionCategoryId
  );

  const generatedSkills: SkillItem[] = pack.skills.map((s) => ({
    ...s,
    id: idFactory('sk'),
  }));

  const generatedExperience: WorkExperienceItem[] = pack.experience.map((exp) => ({
    ...exp,
    jobTitle: selection.label || exp.jobTitle,
    id: idFactory('exp'),
  }));

  return {
    ...prev,
    personal: {
      ...prev.personal,
      jobTitle: selection.label,
    },
    summary: pack.summary,
    skills: generatedSkills,
    experience: generatedExperience,
  };
}

export interface SummarySuggestion {
  id: string;
  title: string;
  angle: string;
  en: string;
  bn: string;
}

/**
 * Generates 5 distinct, polished AI Summary suggestions tailored to the user's
 * active Job Category / designation, each paired with an accurate Bengali meaning.
 */
export function getSummarySuggestionsForRole(
  jobTitle?: string,
  customDefaultPresets?: SummarySuggestion[]
): SummarySuggestion[] {
  const rawTitle = (jobTitle || '').trim();
  const pack = resolveRoleSuggestion(rawTitle);
  const roleName = (rawTitle || pack.designation || 'Proprietor / Operations Manager')
    .replace(/\*\*/g, '')
    .trim();

  const isExecutiveDefault =
    !rawTitle ||
    pack.id === 'executive-director' ||
    /proprietor|ceo|operations|management|director|sanaf/i.test(rawTitle);

  if (isExecutiveDefault) {
    if (customDefaultPresets && customDefaultPresets.length === 5) {
      return customDefaultPresets;
    }
    return [
      {
        id: 'executive',
        title: '1. Executive',
        angle: 'Selected by default',
        en: 'Accomplished Proprietor & Operations Manager driving reliable business growth, digital workflow excellence, and high-performance team leadership.',
        bn: 'নির্ভরযোগ্য ব্যবসায়িক প্রবৃদ্ধি, ডিজিটাল ওয়ার্কফ্লো দক্ষতা এবং উচ্চ-কার্যক্ষম দল পরিচালনায় অভিজ্ঞ প্রোপ্রাইটর ও অপারেশনস ম্যানেজার।',
      },
      {
        id: 'operations-strategy',
        title: '2. Operations Strategy',
        angle: 'Efficiency & Clients',
        en: 'Results-driven leader with hands-on experience delivering strategic operational efficiency, client relations, and modern workflows.',
        bn: 'কৌশলগত অপারেশনাল দক্ষতা, ক্লায়েন্ট সম্পর্ক এবং আধুনিক ওয়ার্কফ্লো পরিচালনায় বাস্তব অভিজ্ঞতাসম্পন্ন ফলাফল-ভিত্তিক নেতৃত্ব।',
      },
      {
        id: 'business-growth',
        title: '3. Business Growth',
        angle: 'Scale & Output',
        en: 'Entrepreneurial leader skilled in streamlining processes, scaling multi-disciplinary teams, and maximizing operational output.',
        bn: 'কার্যপ্রণালী সহজীকরণ, বহুমুখী দল সম্প্রসারণ এবং অপারেশনাল উৎপাদনশীলতা সর্বোচ্চ পর্যায়ে নিতে দক্ষ উদ্যোক্তা ও নেতৃত্ব।',
      },
      {
        id: 'project-leadership',
        title: '4. Project Leadership',
        angle: 'Digital & Agile',
        en: 'Specialized in digital workflow management, cross-functional team coordination, and agile execution.',
        bn: 'ডিজিটাল ওয়ার্কফ্লো ব্যবস্থাপনা, ক্রস-ফাংশনাল দল সমন্বয় এবং দ্রুত ও কার্যকর প্রজেক্ট বাস্তবায়নে বিশেষজ্ঞ।',
      },
      {
        id: 'general-management',
        title: '5. General Management',
        angle: 'Brand & Oversight',
        en: 'End-to-end operational oversight, client relationship management, and strategic brand growth.',
        bn: 'সামগ্রিক অপারেশনাল তদারকি, ক্লায়েন্ট সম্পর্ক ব্যবস্থাপনা এবং কৌশলগত ব্র্যান্ড প্রবৃদ্ধিতে অভিজ্ঞ।',
      },
    ];
  }

  return [
    {
      id: 'executive',
      title: '1. Executive',
      angle: 'Selected by default',
      en: pack.summary.replace(/\*\*/g, ''),
      bn: `${roleName} হিসেবে ব্যবসায়িক কৌশল, মানসম্পন্ন কাজ এবং আন্তর্জাতিক পর্যায়ে দল পরিচালনার সমন্বিত অভিজ্ঞতা তুলে ধরে।`,
    },
    {
      id: 'operations-strategy',
      title: '2. Operations Strategy',
      angle: 'Efficiency & Clients',
      en: `Results-driven ${roleName} with hands-on experience delivering strategic operational efficiency, client relations, and modern workflows.`,
      bn: `কর্মদক্ষতা বৃদ্ধি, কাজের গতিশীলতা উন্নয়ন এবং ক্লায়েন্ট ও প্রতিষ্ঠানের জন্য পরিমাপযোগ্য সাফল্য অর্জনের ওপর গুরুত্ব দেয়।`,
    },
    {
      id: 'business-growth',
      title: '3. Business Growth',
      angle: 'Scale & Output',
      en: `Dedicated ${roleName} skilled in streamlining processes, collaborating across multi-disciplinary teams, and maximizing operational output.`,
      bn: `কার্যপ্রণালী সহজীকরণ, দলগত সমন্বয় এবং প্রতিষ্ঠানের উৎপাদনশীলতা বৃদ্ধির সক্ষমতা প্রকাশ করে।`,
    },
    {
      id: 'project-leadership',
      title: '4. Project Leadership',
      angle: 'Digital & Agile',
      en: `${roleName} specialized in digital workflow management, cross-functional coordination, and agile execution to keep deliverables on schedule.`,
      bn: `আধুনিক ডিজিটাল টুলস, ক্লাউড ওয়ার্কফ্লো এবং সুশৃঙ্খল ডকুমেন্টেশনের মাধ্যমে নির্ভুলভাবে প্রজেক্ট সম্পন্ন করার সক্ষমতা তুলে ধরে।`,
    },
    {
      id: 'general-management',
      title: '5. General Management',
      angle: 'Global Standards',
      en: `Adaptable ${roleName} focused on end-to-end operational oversight, client relationship management, and disciplined international execution.`,
      bn: `আন্তর্জাতিক মানদণ্ড, সুশৃঙ্খল তদারকি এবং ক্লায়েন্ট সম্পর্ক ব্যবস্থাপনায় উপযোগী প্রোফাইল তৈরি করে।`,
    },
  ];
}
