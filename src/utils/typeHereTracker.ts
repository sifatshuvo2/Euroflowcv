import { CVState } from '../types/cv';
import type { EditorSectionId } from '../components/editor/FormEditor';

/**
 * Matches square-bracket placeholders such as `[type here]`, `[type here: Start Date]`,
 * `[type here: Company Name]`, `[type here: Work Year]`, etc.
 */
export const TYPE_HERE_PATTERN = /\[type here(?::[^\]]*)?\]/gi;

export interface TypeHereOccurrence {
  id: string;
  token: string;
  targetTab: 'content' | 'cover-letter';
  section: EditorSectionId | 'cover-letter';
  fieldLabel: string;
}

export function hasTypeHereToken(value: string | undefined | null): boolean {
  if (!value) return false;
  return /\[type here(?::[^\]]*)?\]/i.test(value);
}

export function countTypeHereTokens(value: string | undefined | null): number {
  if (!value) return 0;
  const matches = value.match(TYPE_HERE_PATTERN);
  return matches ? matches.length : 0;
}

function pushTokens(
  list: TypeHereOccurrence[],
  value: string | undefined | null,
  targetTab: 'content' | 'cover-letter',
  section: EditorSectionId | 'cover-letter',
  fieldLabel: string,
  prefix: string
) {
  if (!value) return;
  const matches = value.match(TYPE_HERE_PATTERN);
  if (!matches) return;
  matches.forEach((token, idx) => {
    list.push({
      id: `${prefix}-${idx}`,
      token,
      targetTab,
      section,
      fieldLabel,
    });
  });
}

/**
 * Scans the entire CVState + CoverLetter for unfinished `[type here]` bracket placeholders
 * so users see a live remaining counter and can jump directly to the next placeholder.
 */
export function findTypeHereOccurrences(state: CVState): TypeHereOccurrence[] {
  const occurrences: TypeHereOccurrence[] = [];

  // 1. Personal Details
  const personalFields: Array<[keyof CVState['personal'], string]> = [
    ['fullName', 'Full Name'],
    ['jobTitle', 'Target Job Title'],
    ['email', 'Email'],
    ['phone', 'Phone'],
    ['address', 'Street Address'],
    ['city', 'City'],
    ['country', 'Country'],
    ['nationality', 'Nationality'],
    ['availability', 'Availability'],
    ['linkedin', 'LinkedIn / Portfolio'],
    ['github', 'GitHub'],
    ['website', 'Website'],
  ];
  personalFields.forEach(([key, label]) => {
    const val = state.personal[key];
    if (typeof val === 'string') {
      pushTokens(occurrences, val, 'content', 'personal', `Personal · ${label}`, `pers-${key}`);
    }
  });

  // 2. Summary
  pushTokens(occurrences, state.summary, 'content', 'summary', 'Professional Summary', 'summary');

  // 3. Work Experience
  state.experience.forEach((exp, idx) => {
    const num = idx + 1;
    pushTokens(occurrences, exp.jobTitle, 'content', 'experience', `Experience #${num} · Role Title`, `exp-${exp.id}-title`);
    pushTokens(occurrences, exp.employer, 'content', 'experience', `Experience #${num} · Company Name`, `exp-${exp.id}-emp`);
    pushTokens(occurrences, exp.city, 'content', 'experience', `Experience #${num} · City`, `exp-${exp.id}-city`);
    pushTokens(occurrences, exp.country, 'content', 'experience', `Experience #${num} · Country`, `exp-${exp.id}-country`);
    pushTokens(occurrences, exp.startDate, 'content', 'experience', `Experience #${num} · Start Date`, `exp-${exp.id}-start`);
    pushTokens(occurrences, exp.endDate, 'content', 'experience', `Experience #${num} · End Date / Work Year`, `exp-${exp.id}-end`);
    pushTokens(occurrences, exp.highlights, 'content', 'experience', `Experience #${num} · Achievements`, `exp-${exp.id}-hl`);
  });

  // 4. Education
  state.education.forEach((edu, idx) => {
    const num = idx + 1;
    pushTokens(occurrences, edu.degree, 'content', 'education', `Education #${num} · Degree`, `edu-${edu.id}-deg`);
    pushTokens(occurrences, edu.institution, 'content', 'education', `Education #${num} · Institution`, `edu-${edu.id}-inst`);
    pushTokens(occurrences, edu.location, 'content', 'education', `Education #${num} · Location`, `edu-${edu.id}-loc`);
    pushTokens(occurrences, edu.startDate, 'content', 'education', `Education #${num} · Start Date`, `edu-${edu.id}-start`);
    pushTokens(occurrences, edu.endDate, 'content', 'education', `Education #${num} · End Date`, `edu-${edu.id}-end`);
    pushTokens(occurrences, edu.grade, 'content', 'education', `Education #${num} · Grade`, `edu-${edu.id}-grade`);
    pushTokens(occurrences, edu.highlights, 'content', 'education', `Education #${num} · Notes`, `edu-${edu.id}-hl`);
  });

  // 5. Languages
  pushTokens(
    occurrences,
    state.languages.motherTongues,
    'content',
    'languages',
    'Languages · Mother Tongue',
    'lang-mother'
  );
  state.languages.foreignLanguages.forEach((lang, idx) => {
    pushTokens(occurrences, lang.name, 'content', 'languages', `Language #${idx + 1}`, `lang-${lang.id}`);
  });

  // 6. Skills
  state.skills.forEach((sk, idx) => {
    pushTokens(occurrences, sk.name, 'content', 'skills', `Skill #${idx + 1}`, `sk-${sk.id}`);
  });

  // 7. Extras (Projects, Certifications, Awards, Publications, Volunteering, References)
  state.projects.forEach((p, idx) => {
    pushTokens(occurrences, `${p.name} ${p.role} ${p.period} ${p.description}`, 'content', 'extras', `Project #${idx + 1}`, `proj-${p.id}`);
  });
  state.certifications.forEach((c, idx) => {
    pushTokens(occurrences, `${c.name} ${c.issuer} ${c.date}`, 'content', 'extras', `Certification #${idx + 1}`, `cert-${c.id}`);
  });
  state.awards.forEach((a, idx) => {
    pushTokens(occurrences, `${a.title} ${a.issuer} ${a.date} ${a.description}`, 'content', 'extras', `Award #${idx + 1}`, `awd-${a.id}`);
  });
  (state.publications ?? []).forEach((pub, idx) => {
    pushTokens(occurrences, `${pub.title} ${pub.venue} ${pub.date} ${pub.summary}`, 'content', 'extras', `Publication #${idx + 1}`, `pub-${pub.id}`);
  });
  (state.volunteering ?? []).forEach((vol, idx) => {
    pushTokens(occurrences, `${vol.role} ${vol.organization} ${vol.period} ${vol.description}`, 'content', 'extras', `Volunteering #${idx + 1}`, `vol-${vol.id}`);
  });
  state.references.forEach((ref, idx) => {
    pushTokens(occurrences, `${ref.name} ${ref.roleAndOrg} ${ref.contact}`, 'content', 'extras', `Reference #${idx + 1}`, `ref-${ref.id}`);
  });

  // 8. Cover Letter
  const cl = state.coverLetter;
  pushTokens(occurrences, cl.recipientName, 'cover-letter', 'cover-letter', 'Cover Letter · Recipient', 'cl-recip');
  pushTokens(occurrences, cl.companyName, 'cover-letter', 'cover-letter', 'Cover Letter · Company', 'cl-comp');
  pushTokens(occurrences, cl.subject, 'cover-letter', 'cover-letter', 'Cover Letter · Subject', 'cl-subj');
  pushTokens(occurrences, cl.opening, 'cover-letter', 'cover-letter', 'Cover Letter · Opening', 'cl-open');
  pushTokens(occurrences, cl.body, 'cover-letter', 'cover-letter', 'Cover Letter · Body', 'cl-body');
  pushTokens(occurrences, cl.closing, 'cover-letter', 'cover-letter', 'Cover Letter · Closing', 'cl-close');

  return occurrences;
}

/**
 * Finds the first visible `<input>` or `<textarea>` in the active editor containing `[type here...]`,
 * scrolls it smoothly into view, focuses it, and selects the exact bracket token for 1-keystroke replacement.
 */
export function focusNextTypeHereInput(targetToken?: string): boolean {
  const fields = Array.from(
    document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'section[aria-label="CV Editor"] input[type="text"], section[aria-label="CV Editor"] input[type="email"], section[aria-label="CV Editor"] input[type="tel"], section[aria-label="CV Editor"] input[type="url"], section[aria-label="CV Editor"] input:not([type]), section[aria-label="CV Editor"] textarea'
    )
  );

  for (const el of fields) {
    if (el.offsetParent === null) continue;
    const val = el.value || '';
    const match = targetToken
      ? (() => {
          const idx = val.toLowerCase().indexOf(targetToken.toLowerCase());
          return idx >= 0 ? { index: idx, text: val.slice(idx, idx + targetToken.length) } : null;
        })()
      : (() => {
          const m = /\[type here(?::[^\]]*)?\]/i.exec(val);
          return m ? { index: m.index, text: m[0] } : null;
        })();

    if (match) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(match.index, match.index + match.text.length);
      } catch {
        // ignore selection errors on non-selectable inputs
      }
      return true;
    }
  }
  return false;
}
