import { SocialAutoPlacePayload } from '../types/cv';

export type SocialPlatform = 'linkedin' | 'github' | 'website' | 'behance' | 'twitter';

export interface NormalizedSocialLink {
  platform: SocialPlatform;
  handle: string;
  displayUrl: string;
  fullUrl: string;
  valid: boolean;
}

export const SAMPLE_LINKEDIN_PROFILE_TEXT = `Henrik Lindqvist
Principal Full-Stack & Cloud Platform Architect | TypeScript, Distributed Systems & EU FinTech
Stockholm, Sweden
Email: henrik.lindqvist@nordiccloud.eu
Phone: +46 70 842 19 30
LinkedIn: https://www.linkedin.com/in/henrik-lindqvist-arch
GitHub: https://github.com/hlindqvist
Portfolio: https://henriklindqvist.dev

About
Cloud & Full-Stack Platform Architect with 9+ years of experience designing resilient European financial infrastructure and developer platforms. Focused on TypeScript, Go, PostgreSQL, and ISO 27001 / DORA regulatory readiness across Nordic and DACH engineering teams.

Experience
Principal Platform Engineer · Klarna Bank AB · Stockholm, Sweden · 04/2022 - Present
- Architected multi-region settlement APIs processing 18M+ daily European transactions with 99.99% availability.
- Cut cloud infrastructure spend by 31% through Kubernetes workload right-sizing and PostgreSQL partitioning.
- Mentored 14 senior engineers across 4 product squads and led quarterly architecture reviews.

Senior Software Engineer · Spotify AB · Stockholm, Sweden · 08/2018 - 03/2022
- Built real-time artist analytics dashboards in React and TypeScript serving 450,000+ monthly creators.
- Reduced frontend bundle latency by 46% by introducing modular edge caching and streaming queries.

Education
M.Sc. in Computer Science · KTH Royal Institute of Technology · Stockholm, Sweden · 09/2014 - 06/2016
B.Sc. in Information & Communication Technology · Uppsala University · Uppsala, Sweden · 09/2011 - 06/2014

Skills
TypeScript, React, Node.js, Go, PostgreSQL, Kubernetes, Docker, Terraform, System Architecture, GDPR & DORA Compliance, Technical Mentoring`;

/**
 * Normalizes a user-entered social handle or URL into clean display format and full HTTPS URL.
 */
export function normalizeSocialInput(
  platform: SocialPlatform,
  rawInput: string
): NormalizedSocialLink {
  const cleaned = rawInput.trim().replace(/\/+$/, '');
  if (!cleaned) {
    return { platform, handle: '', displayUrl: '', fullUrl: '', valid: false };
  }

  const withoutProtocol = cleaned.replace(/^https?:\/\//i, '').replace(/^www\./i, '');

  switch (platform) {
    case 'linkedin': {
      const match = withoutProtocol.match(/(?:linkedin\.com\/in\/)?([a-zA-Z0-9\-_%]+)/i);
      const handle = (match?.[1] ?? withoutProtocol).replace(/^@/, '');
      return {
        platform,
        handle,
        displayUrl: `linkedin.com/in/${handle}`,
        fullUrl: `https://www.linkedin.com/in/${handle}`,
        valid: Boolean(handle),
      };
    }

    case 'github': {
      const match = withoutProtocol.match(/(?:github\.com\/)?@?([a-zA-Z0-9\-_]+)/i);
      const handle = match?.[1] ?? withoutProtocol.replace(/^@/, '');
      return {
        platform,
        handle,
        displayUrl: `github.com/${handle}`,
        fullUrl: `https://github.com/${handle}`,
        valid: Boolean(handle),
      };
    }

    case 'behance': {
      if (/dribbble\.com/i.test(withoutProtocol)) {
        const match = withoutProtocol.match(/dribbble\.com\/([a-zA-Z0-9\-_]+)/i);
        const handle = match?.[1] ?? '';
        return {
          platform,
          handle,
          displayUrl: handle ? `dribbble.com/${handle}` : withoutProtocol,
          fullUrl: handle ? `https://dribbble.com/${handle}` : `https://${withoutProtocol}`,
          valid: Boolean(handle),
        };
      }
      const match = withoutProtocol.match(/(?:behance\.net\/)?@?([a-zA-Z0-9\-_]+)/i);
      const handle = match?.[1] ?? withoutProtocol.replace(/^@/, '');
      return {
        platform,
        handle,
        displayUrl: `behance.net/${handle}`,
        fullUrl: `https://www.behance.net/${handle}`,
        valid: Boolean(handle),
      };
    }

    case 'twitter': {
      const match = withoutProtocol.match(/(?:(?:twitter|x)\.com\/)?@?([a-zA-Z0-9_]+)/i);
      const handle = match?.[1] ?? withoutProtocol.replace(/^@/, '');
      return {
        platform,
        handle: handle ? `@${handle}` : '',
        displayUrl: handle ? `x.com/${handle}` : '',
        fullUrl: handle ? `https://x.com/${handle}` : '',
        valid: Boolean(handle),
      };
    }

    case 'website':
    default: {
      const displayUrl = withoutProtocol;
      return {
        platform: 'website',
        handle: displayUrl.split('/')[0] ?? displayUrl,
        displayUrl,
        fullUrl: /^https?:\/\//i.test(cleaned) ? cleaned : `https://${displayUrl}`,
        valid: Boolean(displayUrl),
      };
    }
  }
}

/**
 * Auto-detects platform when a user pastes any arbitrary profile link into a quick detector box.
 */
export function detectPlatformFromUrl(raw: string): SocialPlatform {
  const lower = raw.toLowerCase();
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('behance.net') || lower.includes('dribbble.com')) return 'behance';
  if (lower.includes('twitter.com') || lower.includes('x.com') || raw.trim().startsWith('@')) {
    return 'twitter';
  }
  return 'website';
}

function splitDateRange(rawRange: string): {
  startDate: string;
  endDate: string;
  isPresent: boolean;
} {
  const cleaned = rawRange.trim();
  const isPresent = /\b(present|current|now|ongoing)\b/i.test(cleaned);
  const parts = cleaned.split(/\s*[–—-]\s*|\s+to\s+/i).map((p) => p.trim());
  return {
    startDate: parts[0] || '',
    endDate: isPresent ? '' : parts[1] || '',
    isPresent,
  };
}

function classifySkillCategory(skillName: string): 'digital' | 'technical' | 'soft' {
  const lower = skillName.toLowerCase();
  if (
    /(gdpr|compliance|dora|iso|security|agile|jira|scrum|analytics|office|excel|cloud|data governance|privacy)/i.test(
      lower
    )
  ) {
    return 'digital';
  }
  if (
    /(leadership|mentoring|management|communication|strategy|collaboration|stakeholder|negotiation|team)/i.test(
      lower
    )
  ) {
    return 'soft';
  }
  return 'technical';
}

/**
 * Parses pasted LinkedIn profile text, bio text, or JSON profile snippets into structured
 * CV sections ready for safe preview and one-click Auto-Place.
 */
export function parseSocialProfileText(rawText: string): SocialAutoPlacePayload {
  const trimmed = rawText.trim();
  if (!trimmed) return {};

  // Support direct JSON snippet paste (e.g., LinkedIn export or EuroFlow JSON)
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        const personalObj = (parsed.personal ?? parsed) as Record<string, unknown>;
        return {
          personal: {
            ...(typeof personalObj.fullName === 'string' ? { fullName: personalObj.fullName } : {}),
            ...(typeof personalObj.jobTitle === 'string'
              ? { jobTitle: personalObj.jobTitle }
              : typeof personalObj.headline === 'string'
              ? { jobTitle: personalObj.headline }
              : {}),
            ...(typeof personalObj.email === 'string' ? { email: personalObj.email } : {}),
            ...(typeof personalObj.phone === 'string' ? { phone: personalObj.phone } : {}),
            ...(typeof personalObj.city === 'string' ? { city: personalObj.city } : {}),
            ...(typeof personalObj.country === 'string' ? { country: personalObj.country } : {}),
            ...(typeof personalObj.linkedin === 'string'
              ? { linkedin: normalizeSocialInput('linkedin', personalObj.linkedin).displayUrl }
              : {}),
            ...(typeof personalObj.github === 'string'
              ? { github: normalizeSocialInput('github', personalObj.github).displayUrl }
              : {}),
            ...(typeof personalObj.website === 'string'
              ? { website: normalizeSocialInput('website', personalObj.website).displayUrl }
              : {}),
          },
          ...(typeof parsed.summary === 'string' ? { summary: parsed.summary } : {}),
          ...(Array.isArray(parsed.skills)
            ? {
                skills: parsed.skills
                  .map((s) => (typeof s === 'string' ? s : (s as { name?: string })?.name || ''))
                  .filter(Boolean)
                  .map((name) => ({
                    name,
                    category: classifySkillCategory(name),
                    level: 4,
                  })),
              }
            : {}),
        };
      }
    } catch {
      // Fall through to plain-text LinkedIn parser
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const personal: NonNullable<SocialAutoPlacePayload['personal']> = {};

  // Extract inline contact & social URLs from anywhere in text
  const emailMatch = trimmed.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) personal.email = emailMatch[0];

  const phoneMatch = trimmed.match(/(?:phone|tel|mobile)?[:\s]*(\+?[0-9][0-9\s\-()]{7,18}[0-9])/i);
  if (phoneMatch) personal.phone = phoneMatch[1].trim();

  const linkedinMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i);
  if (linkedinMatch) {
    personal.linkedin = normalizeSocialInput('linkedin', linkedinMatch[0]).displayUrl;
  }

  const githubMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9\-_]+/i);
  if (githubMatch) {
    personal.github = normalizeSocialInput('github', githubMatch[0]).displayUrl;
  }

  const behanceMatch = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?(?:behance\.net|dribbble\.com)\/[a-zA-Z0-9\-_]+/i
  );
  if (behanceMatch) {
    personal.behance = normalizeSocialInput('behance', behanceMatch[0]).displayUrl;
  }

  const twitterMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?(?:x\.com|twitter\.com)\/[a-zA-Z0-9_]+/i);
  if (twitterMatch) {
    personal.twitter = normalizeSocialInput('twitter', twitterMatch[0]).displayUrl;
  }

  const websiteLineMatch = trimmed.match(/(?:portfolio|website|web|site)\s*:\s*(\S+)/i);
  if (websiteLineMatch) {
    personal.website = normalizeSocialInput('website', websiteLineMatch[1]).displayUrl;
  }

  // Segment text by recognizable section headers (About, Experience, Education, Skills)
  type BlockKey = 'header' | 'about' | 'experience' | 'education' | 'skills';
  const blocks: Record<BlockKey, string[]> = {
    header: [],
    about: [],
    experience: [],
    education: [],
    skills: [],
  };

  let currentBlock: BlockKey = 'header';
  for (const line of lines) {
    const cleanHeader = line.replace(/[:\-–—]+$/, '').trim().toLowerCase();
    if (/^(about|about me|summary|profile|bio)$/.test(cleanHeader)) {
      currentBlock = 'about';
      continue;
    }
    if (/^(experience|work experience|employment|career history)$/.test(cleanHeader)) {
      currentBlock = 'experience';
      continue;
    }
    if (/^(education|education & training|academic background)$/.test(cleanHeader)) {
      currentBlock = 'education';
      continue;
    }
    if (/^(skills|top skills|core skills|technical skills|competencies)$/.test(cleanHeader)) {
      currentBlock = 'skills';
      continue;
    }
    blocks[currentBlock].push(line);
  }

  // Parse header lines (Name, Headline/Job Title, Location)
  const nonMetaHeaderLines = blocks.header.filter(
    (l) => !/^(email|phone|tel|linkedin|github|portfolio|website|behance|dribbble|twitter|x)\s*:/i.test(l)
  );

  if (nonMetaHeaderLines[0] && nonMetaHeaderLines[0].length <= 60 && !nonMetaHeaderLines[0].includes('@')) {
    personal.fullName = nonMetaHeaderLines[0];
  }
  if (nonMetaHeaderLines[1]) {
    personal.jobTitle = nonMetaHeaderLines[1].split('|')[0].trim();
  }
  if (nonMetaHeaderLines[2] && nonMetaHeaderLines[2].includes(',')) {
    const locParts = nonMetaHeaderLines[2].split(',').map((p) => p.trim());
    if (locParts[0]) personal.city = locParts[0];
    if (locParts[locParts.length - 1]) personal.country = locParts[locParts.length - 1];
  }

  // Parse Summary
  const summary = blocks.about.join(' ').trim() || undefined;

  // Parse Experience entries
  const experience: NonNullable<SocialAutoPlacePayload['experience']> = [];
  let activeExp: NonNullable<SocialAutoPlacePayload['experience']>[number] | null = null;

  for (const line of blocks.experience) {
    const isBullet = /^[-•*]\s+/.test(line);
    if (isBullet && activeExp) {
      const normalizedBullet = `- ${line.replace(/^[-•*]\s+/, '').trim()}`;
      activeExp.highlights = activeExp.highlights
        ? `${activeExp.highlights}\n${normalizedBullet}`
        : normalizedBullet;
      continue;
    }

    // Format: "Role · Employer · City, Country · 04/2022 - Present" or "Role at Employer (2020 - 2023)"
    if (/[·|]/.test(line) || /\sat\s/i.test(line)) {
      if (activeExp) experience.push(activeExp);
      const segments = line.split(/\s*[·|]\s*/).map((s) => s.trim());
      let jobTitle = segments[0] || '';
      let employer = segments[1] || '';
      let city = '';
      let country = '';
      let dateRaw = '';

      if (segments.length === 1 && /\sat\s/i.test(line)) {
        const [rolePart, rest] = line.split(/\s+at\s+/i);
        jobTitle = rolePart.trim();
        employer = rest.replace(/\(.*?\)/, '').trim();
        const paren = rest.match(/\((.*?)\)/);
        if (paren) dateRaw = paren[1];
      } else {
        for (let i = 2; i < segments.length; i++) {
          const seg = segments[i];
          if (/\d{4}|present|current/i.test(seg)) {
            dateRaw = seg;
          } else if (seg.includes(',')) {
            const [c, co] = seg.split(',').map((x) => x.trim());
            city = c || '';
            country = co || '';
          } else if (!city) {
            city = seg;
          }
        }
      }

      const { startDate, endDate, isPresent } = splitDateRange(dateRaw);
      activeExp = {
        jobTitle,
        employer,
        city,
        country,
        startDate,
        endDate,
        isPresent,
        highlights: '',
      };
    } else if (activeExp) {
      const normalizedBullet = `- ${line}`;
      activeExp.highlights = activeExp.highlights
        ? `${activeExp.highlights}\n${normalizedBullet}`
        : normalizedBullet;
    }
  }
  if (activeExp) experience.push(activeExp);

  // Parse Education entries
  const education: NonNullable<SocialAutoPlacePayload['education']> = [];
  for (const line of blocks.education) {
    const cleanLine = line.replace(/^[-•*]\s+/, '').trim();
    if (!cleanLine) continue;
    const segments = cleanLine.split(/\s*[·|]\s*/).map((s) => s.trim());
    const degree = segments[0] || cleanLine;
    const institution = segments[1] || '';
    let location = '';
    let dateRaw = '';

    for (let i = 2; i < segments.length; i++) {
      if (/\d{4}|present|ongoing/i.test(segments[i])) {
        dateRaw = segments[i];
      } else {
        location = segments[i];
      }
    }

    const { startDate, endDate, isPresent } = splitDateRange(dateRaw);
    const eqfLevel = /ph\.?d|doctor/i.test(degree)
      ? 'EQF Level 8 (Doctorate / Third Cycle)'
      : /m\.?sc|master|mba|m\.a\./i.test(degree)
      ? 'EQF Level 7 (Master / Second Cycle)'
      : /b\.?sc|bachelor|b\.a\.|b\.eng/i.test(degree)
      ? 'EQF Level 6 (Bachelor / First Cycle)'
      : '';

    education.push({
      degree,
      institution,
      location,
      startDate,
      endDate,
      isOngoing: isPresent,
      eqfLevel,
      grade: '',
      highlights: '',
    });
  }

  // Parse Skills
  const rawSkillTokens = blocks.skills
    .join(',')
    .split(/[,•|;\n]+/)
    .map((s) => s.replace(/^[-*]\s*/, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 52);

  const uniqueSkills = Array.from(new Set(rawSkillTokens));
  const skills: NonNullable<SocialAutoPlacePayload['skills']> = uniqueSkills.map((name) => ({
    name,
    category: classifySkillCategory(name),
    digCompArea:
      classifySkillCategory(name) === 'digital' ? 'Information & Data Literacy' : undefined,
    level: 4,
  }));

  return {
    personal: Object.keys(personal).length > 0 ? personal : undefined,
    summary,
    experience: experience.length > 0 ? experience : undefined,
    education: education.length > 0 ? education : undefined,
    skills: skills.length > 0 ? skills : undefined,
  };
}
