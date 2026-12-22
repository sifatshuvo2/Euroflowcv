import {
  CVState,
  FontScale,
  TemplateId,
} from '../types/cv';

export interface ReadinessCheckItem {
  id: string;
  label: string;
  passed: boolean;
  tip: string;
  sectionHint: 'personal' | 'summary' | 'experience' | 'education' | 'languages' | 'skills' | 'extras';
}

export interface ContentSuggestion {
  id: string;
  category: 'summary' | 'experience' | 'project';
  severity: 'impact' | 'clarity';
  title: string;
  reason: string;
  originalText?: string;
  suggestedText: string;
  applyLabel: string;
  apply: (state: CVState) => CVState;
}

export interface LayoutRecommendation {
  recommendedTemplate: TemplateId;
  recommendedFontSize: FontScale;
  templateName: string;
  reason: string;
  estimatedWords: number;
  alreadyOptimal: boolean;
}

export interface AIAnalysisResult {
  readinessScore: number;
  passedCount: number;
  totalChecks: number;
  checks: ReadinessCheckItem[];
  contentSuggestions: ContentSuggestion[];
  layoutRecommendation: LayoutRecommendation;
}

const WEAK_OPENERS: Array<{ pattern: RegExp; replacements: string[] }> = [
  {
    pattern: /^(was\s+)?responsible\s+for\s+/i,
    replacements: ['Led and delivered', 'Owned end-to-end execution of', 'Directed'],
  },
  {
    pattern: /^helped\s+(with|to)\s+/i,
    replacements: ['Collaborated to accelerate', 'Contributed directly to', 'Supported delivery of'],
  },
  {
    pattern: /^worked\s+on\s+/i,
    replacements: ['Engineered and shipped', 'Developed and optimized', 'Executed'],
  },
  {
    pattern: /^assisted\s+(with|in)\s+/i,
    replacements: ['Partnered cross-functionally on', 'Co-delivered', 'Streamlined'],
  },
  {
    pattern: /^(did|made|handled|dealt\s+with)\s+/i,
    replacements: ['Executed', 'Architected', 'Managed and improved'],
  },
  {
    pattern: /^duties\s+included\s+/i,
    replacements: ['Delivered key outcomes across', 'Spearheaded'],
  },
  {
    pattern: /^tasked\s+with\s+/i,
    replacements: ['Spearheaded', 'Implemented'],
  },
];

const METRIC_REGEX = /\d+(\.\d+)?(%|x|\+|k|m|ms|s|hrs?|hours?|days?|weeks?|months?|years?|€|\$|£)?/i;

function detectRoleDomain(jobTitle: string): 'engineering' | 'academic' | 'business' | 'general' {
  const t = jobTitle.toLowerCase();
  if (/(engineer|developer|software|data|devops|systems|architect|cloud|it|tech|embedded|ai|ml)/.test(t)) {
    return 'engineering';
  }
  if (/(research|phd|scientist|lecturer|professor|fellow|student|m\.sc|academic|lab|analyst)/.test(t)) {
    return 'academic';
  }
  if (/(manager|product|consultant|finance|marketing|sales|operations|lead|director|hr|coordinator)/.test(t)) {
    return 'business';
  }
  return 'general';
}

function getActionVerbsForDomain(domain: ReturnType<typeof detectRoleDomain>): string[] {
  switch (domain) {
    case 'engineering':
      return ['Architected', 'Engineered', 'Optimized', 'Automated', 'Delivered'];
    case 'academic':
      return ['Investigated', 'Co-authored', 'Validated', 'Synthesized', 'Designed'];
    case 'business':
      return ['Spearheaded', 'Streamlined', 'Accelerated', 'Negotiated', 'Orchestrated'];
    default:
      return ['Delivered', 'Implemented', 'Coordinated', 'Improved', 'Led'];
  }
}

function capitalizeFirst(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function buildRoleTailoredSummary(state: CVState): string {
  const role = state.personal.jobTitle.trim() || 'results-driven professional';
  const location = [state.personal.city, state.personal.country].filter(Boolean).join(', ');
  const topTech = state.skills
    .filter((s) => s.category === 'technical' || s.category === 'digital')
    .slice(0, 3)
    .map((s) => s.name);
  const topEdu = state.education[0]?.degree;
  const latestEmployer = state.experience[0]?.employer;

  const parts: string[] = [];
  parts.push(
    `**${role}**${location ? ` based in ${location}` : ''}${
      latestEmployer ? ` with proven impact at **${latestEmployer}**` : ''
    }.`
  );
  if (topTech.length > 0) {
    parts.push(`Skilled in **${topTech.join(', ')}**, delivering measurable operational and quality improvements.`);
  } else {
    parts.push('Focused on delivering reliable, measurable outcomes across cross-functional teams.');
  }
  if (topEdu) {
    parts.push(`Backed by *${topEdu}* and strong cross-cultural collaboration.`);
  }
  return parts.join(' ');
}

function countTotalWords(state: CVState): number {
  const chunks = [
    state.personal.fullName,
    state.personal.jobTitle,
    state.summary,
    ...state.experience.flatMap((e) => [e.jobTitle, e.employer, e.highlights]),
    ...state.education.flatMap((e) => [e.degree, e.institution, e.highlights]),
    ...state.projects.flatMap((p) => [p.name, p.description]),
    ...state.certifications.flatMap((c) => [c.name, c.issuer]),
    ...state.awards.flatMap((a) => [a.title, a.description]),
    ...state.skills.map((s) => s.name),
  ];
  return chunks
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

const TEMPLATE_DISPLAY_NAMES: Record<TemplateId, string> = {
  'classic-clear': 'Classic Clear (Single-Column)',
  'atlantic-blue': 'Atlantic Blue (Deep Slate Sidebar)',
  'mercury-flow': 'Mercury Flow (Modern Photo)',
  'true-blue': 'True Blue (Structured Executive)',
  'classic-sidebar': 'Classic Sidebar (Left Rail)',
  'modern-header': 'Modern Header (Split Header)',
  'minimal-corporate': 'Open Form (Minimal Single-Column)',
  'corporate-two-tone': 'Classic Portrait (Two-Tone Timeline)',
  'it-skill-matrix': 'Tech Matrix (IT & Digital)',
  'academic-technical': 'Academic Compact (High-Density)',
  'academic-research': 'Academic Centered (Editorial)',
  'skilled-hospitality': 'Operations & Trades (Availability Spotlight)',
  'swiss-grid': 'Swiss Grid (Modernist Rail)',
  'nordic-minimal': 'Nordic Minimal (Scandinavian Clean)',
  'executive-slate': 'Executive Slate (Right Rail)',
  'creative-horizon': 'Creative Horizon (Editorial Photo)',
  'mono-compact': 'Mono Compact (Single-Page Power)',
  'metro-right-bar': 'Metro Right Bar (Solid Right Column)',
  'editorial-serif': 'Editorial Serif (Classic Publication)',
  'pro-executive': 'Pro Executive (Executive Grid)',
  'clean-emerald': 'Clean Emerald (Teal Header Line)',
  'sapphire-executive': 'Sapphire Executive (Modern Dual-Column)',
  'amber-compact': 'Amber Compact (High-Density Engineering)',
  'slate-timeline': 'Slate Timeline (Career Milestone Nodes)',
  'pacific-split': 'Pacific Split (Asymmetric Dual-Column)',
  'berlin-modern': 'Berlin Modern (Architectural Divider)',
  'vienna-classic': 'Vienna Classic (Centered Double-Rule)',
  'tokyo-minimal': 'Tokyo Minimal (Delicate Whitespace)',
  'oxford-academic': 'Oxford Academic (Scholarly Publication)',
  'toronto-corporate': 'Toronto Corporate (Corporate Highlight Rail)',
  'dublin-tech': 'Dublin Tech (Cloud & Microservices)',
  'stockholm-clean': 'Stockholm Clean (Nordic Architectural)',
};

function isSkilledOrHospitalityRole(jobTitle: string): boolean {
  return /(driver|chef|cook|nurse|care|hospitality|hotel|waiter|electrician|mechanic|technician|plumber|welder|warehouse|logistics|retail|barista|housekeeping)/i.test(
    jobTitle
  );
}

/**
 * Client-side AI Auto-Suggest engine.
 * Evaluates resume completeness, detects weak bullets or missing impact metrics,
 * and computes optimal layout/density recommendations with one-click apply functions.
 */
export function analyzeCV(state: CVState): AIAnalysisResult {
  const domain = detectRoleDomain(state.personal.jobTitle);
  const domainVerbs = getActionVerbsForDomain(domain);

  // 1. CV Completeness & Readiness Checks
  const summaryWordCount = state.summary.trim()
    ? state.summary.trim().split(/\s+/).length
    : 0;
  const hasContactCore = Boolean(
    state.personal.email.trim() &&
      state.personal.phone.trim() &&
      (state.personal.city.trim() || state.personal.country.trim())
  );
  const hasPortfolioOrLinkedIn = Boolean(
    state.personal.linkedin.trim() || state.personal.website.trim()
  );
  const hasLanguages =
    Boolean(state.languages.motherTongues.trim()) &&
    state.languages.foreignLanguages.length > 0;
  const hasDigitalSkills = state.skills.some((s) => s.category === 'digital');
  const hasEducation = state.education.some((e) => Boolean(e.degree.trim()));
  const hasExperienceHighlights = state.experience.some(
    (e) => e.highlights.trim().length > 20
  );

  const checks: ReadinessCheckItem[] = [
    {
      id: 'chk-identity',
      label: 'Full Name & Target Job Title',
      passed: Boolean(state.personal.fullName.trim() && state.personal.jobTitle.trim()),
      tip: 'Add both your full name and target role so recruiters immediately match your profile.',
      sectionHint: 'personal',
    },
    {
      id: 'chk-contact',
      label: 'Contact Details & Location',
      passed: hasContactCore,
      tip: 'Include email, phone number with country code, and city/country.',
      sectionHint: 'personal',
    },
    {
      id: 'chk-links',
      label: 'LinkedIn or Portfolio Link',
      passed: hasPortfolioOrLinkedIn,
      tip: 'Add your LinkedIn profile or personal portfolio URL to increase recruiter trust.',
      sectionHint: 'personal',
    },
    {
      id: 'chk-summary',
      label: 'Tailored Professional Summary (25+ words)',
      passed: summaryWordCount >= 25,
      tip: 'Write a 30–65 word career profile highlighting domain expertise and measurable outcomes.',
      sectionHint: 'summary',
    },
    {
      id: 'chk-exp',
      label: 'Work Experience with Impact Bullets',
      passed: hasExperienceHighlights,
      tip: 'Add at least one position with action-verb bullet points detailing concrete achievements.',
      sectionHint: 'experience',
    },
    {
      id: 'chk-edu',
      label: 'Education & Qualification Details',
      passed: hasEducation,
      tip: 'Include your degree or diploma, institution, and graduation timeframe.',
      sectionHint: 'education',
    },
    {
      id: 'chk-languages',
      label: 'Languages & Proficiency',
      passed: hasLanguages,
      tip: 'Specify your native language and any additional languages with proficiency levels.',
      sectionHint: 'languages',
    },
    {
      id: 'chk-digital-skills',
      label: 'Core & Digital Skills',
      passed: hasDigitalSkills,
      tip: 'Include digital and technical skills alongside your leadership and soft skills.',
      sectionHint: 'skills',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const readinessScore = Math.round((passedCount / checks.length) * 100);

  // 2. Actionable Content & Impact Suggestions
  const contentSuggestions: ContentSuggestion[] = [];

  // Summary suggestions
  if (summaryWordCount < 22) {
    const drafted = buildRoleTailoredSummary(state);
    contentSuggestions.push({
      id: 'sug-summary-draft',
      category: 'summary',
      severity: 'impact',
      title: summaryWordCount === 0 ? 'Generate tailored Professional Summary' : 'Strengthen concise Professional Summary',
      reason:
        summaryWordCount === 0
          ? 'Your Professional Summary is empty. A crisp 3-line summary anchors modern resumes.'
          : `Your summary is only ${summaryWordCount} words. Expanding it with your role, skills, and emphasis improves scannability.`,
      originalText: state.summary || undefined,
      suggestedText: drafted,
      applyLabel: 'Apply Summary',
      apply: (prev) => ({
        ...prev,
        summary: drafted,
        settings: {
          ...prev.settings,
          sectionVisibility: { ...prev.settings.sectionVisibility, summary: true },
        },
      }),
    });
  } else if (!state.summary.includes('**')) {
    const role = state.personal.jobTitle.trim();
    if (role && state.summary.toLowerCase().includes(role.toLowerCase())) {
      const idx = state.summary.toLowerCase().indexOf(role.toLowerCase());
      const highlighted =
        state.summary.slice(0, idx) +
        `**${state.summary.slice(idx, idx + role.length)}**` +
        state.summary.slice(idx + role.length);
      contentSuggestions.push({
        id: 'sug-summary-bold',
        category: 'summary',
        severity: 'clarity',
        title: 'Highlight target role in Summary',
        reason: 'Bolding your target role inside your summary makes a 6-second recruiter scan effortless.',
        originalText: state.summary,
        suggestedText: highlighted,
        applyLabel: 'Apply Emphasis',
        apply: (prev) => ({ ...prev, summary: highlighted }),
      });
    }
  }

  // Experience bullet analysis
  state.experience.forEach((exp, expIdx) => {
    const rawLines = exp.highlights
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (rawLines.length === 0 && (exp.jobTitle.trim() || exp.employer.trim())) {
      const verb1 = domainVerbs[0];
      const verb2 = domainVerbs[1];
      const starterBullets = [
        `- ${verb1} core **${exp.jobTitle || 'project'}** deliverables at ${exp.employer || 'the organization'}, improving workflow reliability by **20%+**.`,
        `- ${verb2} cross-functional documentation and quality checks across stakeholder teams.`,
      ].join('\n');

      contentSuggestions.push({
        id: `sug-exp-empty-${exp.id}`,
        category: 'experience',
        severity: 'impact',
        title: `Add achievement bullets for ${exp.jobTitle || exp.employer}`,
        reason: 'Roles without bullet points look incomplete in ATS and recruiter screening.',
        suggestedText: starterBullets,
        applyLabel: 'Insert Draft Bullets',
        apply: (prev) => ({
          ...prev,
          experience: prev.experience.map((item) =>
            item.id === exp.id ? { ...item, highlights: starterBullets } : item
          ),
        }),
      });
      return;
    }

    rawLines.forEach((line, lineIdx) => {
      if (contentSuggestions.length >= 7) return;
      const prefixMatch = line.match(/^([-•*]\s+)/);
      const prefix = prefixMatch ? prefixMatch[1] : '- ';
      const body = line.replace(/^[-•*]\s+/, '').trim();
      const words = body.split(/\s+/).filter(Boolean);

      // Check weak opener
      for (const opener of WEAK_OPENERS) {
        if (opener.pattern.test(body)) {
          const replacementVerb = opener.replacements[(expIdx + lineIdx) % opener.replacements.length];
          const rewrittenBody = `${replacementVerb} ${body.replace(opener.pattern, '')}`;
          const suggestedLine = `${prefix}${rewrittenBody}`;
          contentSuggestions.push({
            id: `sug-weak-${exp.id}-${lineIdx}`,
            category: 'experience',
            severity: 'impact',
            title: `Replace weak phrasing in "${exp.jobTitle || `Role ${expIdx + 1}`}"`,
            reason: 'Passive openers like "Responsible for" or "Helped with" dilute ownership. Lead with a direct action verb.',
            originalText: body,
            suggestedText: rewrittenBody,
            applyLabel: 'Upgrade Verb',
            apply: (prev) => ({
              ...prev,
              experience: prev.experience.map((item) => {
                if (item.id !== exp.id) return item;
                const updated = item.highlights.split('\n');
                const targetLineIdx = updated.findIndex((u) => u.trim() === line);
                if (targetLineIdx !== -1) {
                  updated[targetLineIdx] = suggestedLine;
                }
                return { ...item, highlights: updated.join('\n') };
              }),
            }),
          });
          return;
        }
      }

      // Check short vague bullet
      if (words.length < 7) {
        const verb = domainVerbs[(expIdx + lineIdx) % domainVerbs.length];
        const cleanBody = body.replace(/\.$/, '');
        const improved = `${verb} ${cleanBody.charAt(0).toLowerCase()}${cleanBody.slice(
          1
        )}, resulting in **measurable efficiency gains** across team deliverables.`;
        contentSuggestions.push({
          id: `sug-short-${exp.id}-${lineIdx}`,
          category: 'experience',
          severity: 'clarity',
          title: `Expand brief bullet in "${exp.jobTitle || `Role ${expIdx + 1}`}"`,
          reason: `This bullet has only ${words.length} words. Adding scope and outcome boosts impact.`,
          originalText: body,
          suggestedText: improved,
          applyLabel: 'Expand Bullet',
          apply: (prev) => ({
            ...prev,
            experience: prev.experience.map((item) => {
              if (item.id !== exp.id) return item;
              const updated = item.highlights.split('\n');
              const targetLineIdx = updated.findIndex((u) => u.trim() === line);
              if (targetLineIdx !== -1) {
                updated[targetLineIdx] = `${prefix}${improved}`;
              }
              return { ...item, highlights: updated.join('\n') };
            }),
          }),
        });
        return;
      }

      // Check missing measurable outcome (only suggest up to 2 metric nudges across CV)
      const existingMetricSuggestions = contentSuggestions.filter((s) =>
        s.id.startsWith('sug-metric-')
      ).length;
      if (!METRIC_REGEX.test(body) && existingMetricSuggestions < 2) {
        const cleanBody = capitalizeFirst(body.replace(/\.$/, ''));
        const metricAddition =
          domain === 'engineering'
            ? `${cleanBody}, reducing cycle time by **25%** across production workflows.`
            : domain === 'academic'
            ? `${cleanBody}, validated across **3+ benchmark datasets** with reproducible results.`
            : `${cleanBody}, improving team KPI delivery by **15–20%**.`;
        contentSuggestions.push({
          id: `sug-metric-${exp.id}-${lineIdx}`,
          category: 'experience',
          severity: 'impact',
          title: `Quantify impact in "${exp.jobTitle || `Role ${expIdx + 1}`}"`,
          reason: 'Bullets with concrete numbers (%, time saved, volume, team size) earn significantly higher callback rates.',
          originalText: body,
          suggestedText: metricAddition,
          applyLabel: 'Add Outcome',
          apply: (prev) => ({
            ...prev,
            experience: prev.experience.map((item) => {
              if (item.id !== exp.id) return item;
              const updated = item.highlights.split('\n');
              const targetLineIdx = updated.findIndex((u) => u.trim() === line);
              if (targetLineIdx !== -1) {
                updated[targetLineIdx] = `${prefix}${metricAddition}`;
              }
              return { ...item, highlights: updated.join('\n') };
            }),
          }),
        });
      }
    });
  });

  // Project description check
  state.projects.forEach((proj) => {
    if (contentSuggestions.length >= 8) return;
    const desc = proj.description.trim();
    if (desc && desc.split(/\s+/).length < 10) {
      const upgraded = `${capitalizeFirst(desc.replace(/\.$/, ''))} — engineered for reliability and validated through real-world user adoption.`;
      contentSuggestions.push({
        id: `sug-proj-${proj.id}`,
        category: 'project',
        severity: 'clarity',
        title: `Strengthen project impact for "${proj.name || 'Project'}"`,
        reason: 'Adding outcome context makes projects stand out for technical and Erasmus+/study applications.',
        originalText: desc,
        suggestedText: upgraded,
        applyLabel: 'Enhance Project',
        apply: (prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === proj.id ? { ...p, description: upgraded } : p
          ),
        }),
      });
    }
  });

  // 3. Template & Layout Auto-Suggestion
  const totalWords = countTotalWords(state);
  const entryCount =
    state.experience.length +
    state.education.length +
    state.projects.length +
    state.certifications.length +
    state.awards.length;
  const hasPhoto = Boolean(state.personal.photoDataUrl);
  const hasStrongAcademicProfile =
    domain === 'academic' ||
    state.education.some((e) => /ph\.?d|doctor|master|m\.sc|mba/i.test(e.degree)) &&
      state.projects.length >= 2 &&
      state.experience.length <= 2;

  const isSkilled = isSkilledOrHospitalityRole(state.personal.jobTitle);
  const isITRole = /(software|developer|frontend|backend|fullstack|devops|cloud|data|cyber|it|systems|engineer)/i.test(
    state.personal.jobTitle
  );

  let recommendedTemplate: TemplateId = 'classic-sidebar';
  let recommendedFontSize: FontScale = 'normal';
  let layoutReason = '';

  if (isSkilled) {
    recommendedTemplate = 'skilled-hospitality';
    recommendedFontSize = totalWords > 400 ? 'compact' : 'normal';
    layoutReason =
      'Operations & Trades brings your practical work history, certifications, language levels, and availability directly to the top.';
  } else if (hasStrongAcademicProfile) {
    recommendedTemplate = 'academic-research';
    recommendedFontSize = totalWords > 430 ? 'compact' : 'normal';
    layoutReason =
      'Your profile emphasizes advanced degrees and research projects. Academic Centered prioritizes Education, Research, Awards, and Languages.';
  } else if (isITRole && state.skills.length >= 6) {
    recommendedTemplate = totalWords > 440 ? 'academic-technical' : 'it-skill-matrix';
    recommendedFontSize = totalWords > 440 ? 'compact' : 'normal';
    layoutReason =
      totalWords > 440
        ? 'With extensive engineering history and certifications, Academic Compact fits everything cleanly without awkward page splits.'
        : 'Tech Matrix showcases your technical stack, digital skills, portfolio links, and projects upfront for fast technical screening.';
  } else if (!hasPhoto || (domain === 'business' && totalWords > 380)) {
    recommendedTemplate = totalWords > 420 ? 'minimal-corporate' : 'corporate-two-tone';
    recommendedFontSize = totalWords > 460 ? 'compact' : totalWords < 220 ? 'spacious' : 'normal';
    layoutReason = !hasPhoto
      ? 'Without a profile photo, Open Form creates a balanced, ATS-friendly modern layout.'
      : 'Classic Portrait highlights your leadership progression with crisp timeline markers and subtle tinted headers.';
  } else if (totalWords < 280 && entryCount <= 6) {
    recommendedTemplate = 'modern-header';
    recommendedFontSize = 'spacious';
    layoutReason =
      'With concise content and a profile photo, Modern Header fills the A4 page gracefully using a structured banner and balanced two-column body.';
  } else {
    recommendedTemplate = 'classic-sidebar';
    recommendedFontSize = totalWords > 440 ? 'compact' : 'normal';
    layoutReason =
      'Classic Sidebar balances your photo, personal details, languages, and skills in the sidebar while giving your experience timeline room to breathe.';
  }

  const alreadyOptimal =
    state.settings.template === recommendedTemplate &&
    state.settings.fontSize === recommendedFontSize;

  return {
    readinessScore,
    passedCount,
    totalChecks: checks.length,
    checks,
    contentSuggestions,
    layoutRecommendation: {
      recommendedTemplate,
      recommendedFontSize,
      templateName: TEMPLATE_DISPLAY_NAMES[recommendedTemplate],
      reason: layoutReason,
      estimatedWords: totalWords,
      alreadyOptimal,
    },
  };
}
