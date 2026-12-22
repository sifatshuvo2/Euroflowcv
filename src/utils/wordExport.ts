import { CVState, ExportScope, SectionKey } from '../types/cv';
import { ensureLegibleOnWhite, getReadableTextOnBg } from './colorContrast';

/**
 * Strictly escapes all HTML special characters before building Word-compatible HTML
 * so untrusted user text can never inject raw HTML or script tags into exported .doc files.
 */
function escapeHtml(raw: string | undefined | null): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates URLs strictly to http(s) schemes before placing in href attributes.
 */
function safeHref(rawUrl: string | undefined | null): string {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return escapeHtml(parsed.toString());
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Safely formats simple inline markdown (**bold**, *italic*) after strict HTML escaping.
 */
function formatInlineRichText(text: string): string {
  const escaped = escapeHtml(text);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/**
 * Converts multi-line highlights / descriptions into clean Word paragraphs and bullet lists.
 */
function renderRichBlock(text: string): string {
  const lines = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return '';

  const htmlParts: string[] = [];
  let inList = false;

  for (const line of lines) {
    if (/^[-•*]\s+/.test(line)) {
      if (!inList) {
        htmlParts.push('<ul style="margin:4pt 0 6pt 18pt;padding:0;">');
        inList = true;
      }
      const itemText = line.replace(/^[-•*]\s+/, '');
      htmlParts.push(
        `<li style="margin:0 0 3pt 0;font-size:10pt;line-height:1.45;color:#1F2937;">${formatInlineRichText(itemText)}</li>`
      );
    } else {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      htmlParts.push(
        `<p style="margin:0 0 5pt 0;font-size:10pt;line-height:1.45;color:#1F2937;">${formatInlineRichText(line)}</p>`
      );
    }
  }

  if (inList) {
    htmlParts.push('</ul>');
  }
  return htmlParts.join('');
}

function getSectionHeading(key: SectionKey, tone: CVState['settings']['roleTone']): string {
  if (tone === 'academic-research') {
    const academicMap: Partial<Record<SectionKey, string>> = {
      summary: 'Research Profile',
      experience: 'Academic & Professional Appointments',
      education: 'Academic Qualifications',
      publications: 'Selected Publications & Preprints',
      projects: 'Research Grants & Technical Projects',
    };
    if (academicMap[key]) return academicMap[key]!;
  }
  if (tone === 'international-corporate') {
    const corpMap: Partial<Record<SectionKey, string>> = {
      summary: 'Executive Summary',
      experience: 'Professional Experience',
      education: 'Education',
      languages: 'Languages',
      skills: 'Core Competencies',
    };
    if (corpMap[key]) return corpMap[key]!;
  }
  const defaults: Record<SectionKey, string> = {
    summary: 'About Me / Professional Profile',
    experience: 'Work Experience',
    education: 'Education & Training',
    languages: 'Languages',
    skills: 'Core & Technical Skills',
    projects: 'Key Projects',
    certifications: 'Certifications',
    awards: 'Honours & Awards',
    publications: 'Publications',
    volunteering: 'Volunteering & Community',
    references: 'References',
  };
  return defaults[key];
}

function renderSectionHeading(title: string, headingHex: string): string {
  return `<h2 style="margin:14pt 0 6pt 0;padding-bottom:3pt;border-bottom:1.5pt solid ${escapeHtml(
    headingHex
  )};font-size:11.5pt;font-weight:bold;text-transform:uppercase;letter-spacing:0.6pt;color:${escapeHtml(
    headingHex
  )};page-break-after:avoid;">${escapeHtml(title)}</h2>`;
}

function buildCVBodyHtml(state: CVState): string {
  const { personal, settings } = state;
  const rawHeading = /^#[0-9A-Fa-f]{6}$/.test(settings.colorZones?.headings || settings.accentColor)
    ? settings.colorZones?.headings || settings.accentColor
    : '#0F172A';
  const accent = ensureLegibleOnWhite(rawHeading);
  const headerBg = /^#[0-9A-Fa-f]{6}$/.test(settings.colorZones?.headerBg || settings.accentColor)
    ? settings.colorZones?.headerBg || settings.accentColor
    : '#D8F3F5';
  const primaryBar = /^#[0-9A-Fa-f]{6}$/.test(settings.colorZones?.primary || settings.accentColor)
    ? settings.colorZones?.primary || settings.accentColor
    : '#25B9C5';
  const headerInk = getReadableTextOnBg(headerBg);
  const headerSubInk = headerInk === '#0F172A' ? '#334155' : '#E2E8F0';
  const tone = settings.roleTone || 'international-standard';

  const location = [personal.address, personal.city, personal.country].filter(Boolean).join(', ');
  const contactItems: string[] = [];
  if (personal.email) contactItems.push(`Email: ${escapeHtml(personal.email)}`);
  if (personal.phone) contactItems.push(`Phone: ${escapeHtml(personal.phone)}`);
  if (location) contactItems.push(`Location: ${escapeHtml(location)}`);

  const metaItems: string[] = [];
  if (personal.nationality) metaItems.push(`Nationality: ${escapeHtml(personal.nationality)}`);
  if (personal.dateOfBirth) metaItems.push(`Date of Birth: ${escapeHtml(personal.dateOfBirth)}`);
  if (personal.showGenderOnCV && personal.gender) {
    metaItems.push(`Gender: ${escapeHtml(personal.gender)}`);
  }
  if (personal.showDocumentNumberOnCV && personal.documentNumber) {
    metaItems.push(`${escapeHtml(personal.documentType)}: ${escapeHtml(personal.documentNumber)}`);
  }
  if (personal.availability) metaItems.push(`Availability: ${escapeHtml(personal.availability)}`);

  const linkParts: string[] = [];
  const socialLinks: Array<[string, string]> = [
    ['LinkedIn', personal.linkedin],
    ['GitHub', personal.github],
    ['Website', personal.website],
    ['Behance', personal.behance],
    ['X / Twitter', personal.twitter],
  ];
  for (const [label, rawUrl] of socialLinks) {
    const href = safeHref(rawUrl);
    if (href) {
      linkParts.push(
        `<a href="${href}" style="color:${escapeHtml(accent)};text-decoration:underline;">${escapeHtml(label)}: ${escapeHtml(rawUrl.trim())}</a>`
      );
    }
  }

  const sectionsHtml: string[] = [];

  // Header Banner Table (Word-native layout with automatic high-contrast text on light headers)
  sectionsHtml.push(`
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:10pt;">
      <tr>
        <td style="background-color:${escapeHtml(headerBg)};color:${escapeHtml(headerInk)};border-left:4pt solid ${escapeHtml(primaryBar)};padding:14pt 16pt;border-radius:4pt;">
          <div style="font-size:20pt;font-weight:bold;color:${escapeHtml(headerInk)};line-height:1.2;">${escapeHtml(
            personal.fullName || 'Your Full Name'
          )}</div>
          ${
            personal.jobTitle
              ? `<div style="font-size:11.5pt;color:${escapeHtml(headerSubInk)};margin-top:3pt;">${escapeHtml(
                  personal.jobTitle
                )}</div>`
              : ''
          }
        </td>
      </tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:10pt;border-bottom:1pt solid #CBD5E1;">
      <tr>
        <td style="padding:0 0 8pt 0;font-size:9.5pt;color:#334155;line-height:1.5;">
          ${contactItems.length > 0 ? `<div>${contactItems.join(' &nbsp;|&nbsp; ')}</div>` : ''}
          ${metaItems.length > 0 ? `<div style="margin-top:2pt;color:#475569;">${metaItems.join(' &nbsp;|&nbsp; ')}</div>` : ''}
          ${linkParts.length > 0 ? `<div style="margin-top:2pt;">${linkParts.join(' &nbsp;|&nbsp; ')}</div>` : ''}
        </td>
      </tr>
    </table>
  `);

  for (const key of settings.sectionOrder) {
    if (!settings.sectionVisibility[key]) continue;

    if (key === 'summary' && state.summary.trim()) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('summary', tone), accent));
      sectionsHtml.push(renderRichBlock(state.summary));
    }

    if (key === 'experience' && state.experience.length > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('experience', tone), accent));
      for (const exp of state.experience) {
        const period = [exp.startDate, exp.isPresent ? 'Present' : exp.endDate]
          .filter(Boolean)
          .join(' – ');
        const loc = [exp.city, exp.country].filter(Boolean).join(', ');
        sectionsHtml.push(`
          <div style="margin-bottom:9pt;page-break-inside:avoid;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td style="font-size:10.5pt;font-weight:bold;color:#0F172A;">${escapeHtml(
                  exp.jobTitle || 'Role Title'
                )}</td>
                <td align="right" style="font-size:9.5pt;font-weight:bold;color:${escapeHtml(
                  accent
                )};white-space:nowrap;">${escapeHtml(period)}</td>
              </tr>
              <tr>
                <td colspan="2" style="font-size:9.5pt;color:#475569;padding-bottom:3pt;">
                  <strong>${escapeHtml(exp.employer)}</strong>${loc ? ` &nbsp;·&nbsp; ${escapeHtml(loc)}` : ''}
                </td>
              </tr>
            </table>
            ${renderRichBlock(exp.highlights)}
          </div>
        `);
      }
    }

    if (key === 'education' && state.education.length > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('education', tone), accent));
      for (const edu of state.education) {
        const period = [edu.startDate, edu.isOngoing ? 'Ongoing' : edu.endDate]
          .filter(Boolean)
          .join(' – ');
        const subParts = [edu.institution, edu.location, edu.grade ? `Grade: ${edu.grade}` : '']
          .filter(Boolean)
          .map(escapeHtml);
        sectionsHtml.push(`
          <div style="margin-bottom:8pt;page-break-inside:avoid;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td style="font-size:10.5pt;font-weight:bold;color:#0F172A;">${escapeHtml(
                  edu.degree || 'Qualification'
                )}</td>
                <td align="right" style="font-size:9.5pt;font-weight:bold;color:${escapeHtml(
                  accent
                )};white-space:nowrap;">${escapeHtml(period)}</td>
              </tr>
              <tr>
                <td colspan="2" style="font-size:9.5pt;color:#475569;padding-bottom:3pt;">${subParts.join(
                  ' &nbsp;·&nbsp; '
                )}</td>
              </tr>
            </table>
            ${renderRichBlock(edu.highlights)}
          </div>
        `);
      }
    }

    if (
      key === 'languages' &&
      (state.languages.motherTongues.trim() || state.languages.foreignLanguages.length > 0)
    ) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('languages', tone), accent));
      if (state.languages.motherTongues.trim()) {
        sectionsHtml.push(
          `<p style="margin:0 0 6pt 0;font-size:10pt;color:#1F2937;"><strong>Mother tongue(s):</strong> ${escapeHtml(
            state.languages.motherTongues
          )}</p>`
        );
      }
      if (state.languages.foreignLanguages.length > 0) {
        const rows = state.languages.foreignLanguages
          .map(
            (lang) => `
            <tr>
              <td style="border:1pt solid #CBD5E1;padding:4pt 6pt;font-size:9.5pt;font-weight:bold;color:#0F172A;">${escapeHtml(
                lang.name
              )}</td>
              <td align="center" style="border:1pt solid #CBD5E1;padding:4pt 6pt;font-size:9.5pt;">${escapeHtml(
                lang.listening
              )}</td>
              <td align="center" style="border:1pt solid #CBD5E1;padding:4pt 6pt;font-size:9.5pt;">${escapeHtml(
                lang.reading
              )}</td>
              <td align="center" style="border:1pt solid #CBD5E1;padding:4pt 6pt;font-size:9.5pt;">${escapeHtml(
                lang.spokenInteraction
              )}</td>
              <td align="center" style="border:1pt solid #CBD5E1;padding:4pt 6pt;font-size:9.5pt;">${escapeHtml(
                lang.spokenProduction
              )}</td>
              <td align="center" style="border:1pt solid #CBD5E1;padding:4pt 6pt;font-size:9.5pt;">${escapeHtml(
                lang.writing
              )}</td>
            </tr>
          `
          )
          .join('');
        sectionsHtml.push(`
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:6pt;">
            <thead>
              <tr style="background-color:#F1F5F9;">
                <th align="left" style="border:1pt solid #CBD5E1;padding:5pt 6pt;font-size:9pt;color:#1E3A5F;">Language</th>
                <th align="center" style="border:1pt solid #CBD5E1;padding:5pt 6pt;font-size:9pt;color:#1E3A5F;">Listening</th>
                <th align="center" style="border:1pt solid #CBD5E1;padding:5pt 6pt;font-size:9pt;color:#1E3A5F;">Reading</th>
                <th align="center" style="border:1pt solid #CBD5E1;padding:5pt 6pt;font-size:9pt;color:#1E3A5F;">Spoken Interaction</th>
                <th align="center" style="border:1pt solid #CBD5E1;padding:5pt 6pt;font-size:9pt;color:#1E3A5F;">Spoken Production</th>
                <th align="center" style="border:1pt solid #CBD5E1;padding:5pt 6pt;font-size:9pt;color:#1E3A5F;">Writing</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <p style="margin:0 0 6pt 0;font-size:8.5pt;color:#64748B;">Proficiency Levels: A1/A2 Basic · B1/B2 Intermediate · C1/C2 Fluent / Native.</p>
        `);
      }
    }

    if (key === 'skills' && state.skills.length > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('skills', tone), accent));
      const groups: Array<{ label: string; category: 'digital' | 'technical' | 'soft' }> = [
        { label: 'Digital Skills', category: 'digital' },
        { label: 'Technical & Domain Skills', category: 'technical' },
        { label: 'Organisational & Communication Skills', category: 'soft' },
      ];
      for (const grp of groups) {
        const items = state.skills.filter((s) => s.category === grp.category);
        if (items.length === 0) continue;
        const formatted = items
          .map((s) =>
            s.skillDomain
              ? `${escapeHtml(s.name)} (${escapeHtml(s.skillDomain)})`
              : escapeHtml(s.name)
          )
          .join(' · ');
        sectionsHtml.push(
          `<p style="margin:0 0 4pt 0;font-size:10pt;line-height:1.45;color:#1F2937;"><strong>${escapeHtml(
            grp.label
          )}:</strong> ${formatted}</p>`
        );
      }
    }

    if (key === 'projects' && state.projects.length > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('projects', tone), accent));
      for (const p of state.projects) {
        const href = safeHref(p.link);
        sectionsHtml.push(`
          <div style="margin-bottom:7pt;page-break-inside:avoid;">
            <p style="margin:0 0 2pt 0;font-size:10pt;color:#0F172A;">
              <strong>${escapeHtml(p.name)}</strong>${p.role ? ` — ${escapeHtml(p.role)}` : ''}${
          p.period ? ` <span style="color:#64748B;">(${escapeHtml(p.period)})</span>` : ''
        }${href ? ` &nbsp;·&nbsp; <a href="${href}" style="color:${escapeHtml(accent)};">${escapeHtml(p.link)}</a>` : ''}
            </p>
            ${renderRichBlock(p.description)}
          </div>
        `);
      }
    }

    if (key === 'certifications' && state.certifications.length > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('certifications', tone), accent));
      sectionsHtml.push('<ul style="margin:4pt 0 6pt 18pt;padding:0;">');
      for (const c of state.certifications) {
        const meta = [c.issuer, c.date, c.credentialId ? `ID: ${c.credentialId}` : '']
          .filter(Boolean)
          .map(escapeHtml)
          .join(' · ');
        sectionsHtml.push(
          `<li style="margin:0 0 3pt 0;font-size:10pt;color:#1F2937;"><strong>${escapeHtml(
            c.name
          )}</strong>${meta ? ` — ${meta}` : ''}</li>`
        );
      }
      sectionsHtml.push('</ul>');
    }

    if (key === 'awards' && state.awards.length > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('awards', tone), accent));
      sectionsHtml.push('<ul style="margin:4pt 0 6pt 18pt;padding:0;">');
      for (const a of state.awards) {
        const meta = [a.issuer, a.date].filter(Boolean).map(escapeHtml).join(' · ');
        sectionsHtml.push(
          `<li style="margin:0 0 3pt 0;font-size:10pt;color:#1F2937;"><strong>${escapeHtml(
            a.title
          )}</strong>${meta ? ` (${meta})` : ''}${a.description ? ` — ${formatInlineRichText(a.description)}` : ''}</li>`
        );
      }
      sectionsHtml.push('</ul>');
    }

    if (key === 'publications' && (state.publications?.length ?? 0) > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('publications', tone), accent));
      for (const pub of state.publications) {
        const href = safeHref(pub.link);
        sectionsHtml.push(`
          <div style="margin-bottom:6pt;page-break-inside:avoid;">
            <p style="margin:0 0 2pt 0;font-size:10pt;color:#0F172A;">
              <strong>${escapeHtml(pub.title)}</strong>${pub.venue ? ` — <em>${escapeHtml(pub.venue)}</em>` : ''}${
          pub.date ? ` (${escapeHtml(pub.date)})` : ''
        }${href ? ` · <a href="${href}" style="color:${escapeHtml(accent)};">${escapeHtml(pub.link)}</a>` : ''}
            </p>
            ${pub.summary ? renderRichBlock(pub.summary) : ''}
          </div>
        `);
      }
    }

    if (key === 'volunteering' && (state.volunteering?.length ?? 0) > 0) {
      sectionsHtml.push(renderSectionHeading(getSectionHeading('volunteering', tone), accent));
      for (const vol of state.volunteering) {
        const meta = [vol.organization, vol.location, vol.period].filter(Boolean).map(escapeHtml).join(' · ');
        sectionsHtml.push(`
          <div style="margin-bottom:6pt;page-break-inside:avoid;">
            <p style="margin:0 0 2pt 0;font-size:10pt;color:#0F172A;">
              <strong>${escapeHtml(vol.role)}</strong>${meta ? ` — ${meta}` : ''}
            </p>
            ${vol.description ? renderRichBlock(vol.description) : ''}
          </div>
        `);
      }
    }

    if (key === 'references') {
      if (settings.referencesAvailableOnRequest) {
        sectionsHtml.push(renderSectionHeading(getSectionHeading('references', tone), accent));
        sectionsHtml.push(
          `<p style="margin:0;font-size:10pt;color:#475569;font-style:italic;">Available upon request.</p>`
        );
      } else if (state.references.length > 0) {
        sectionsHtml.push(renderSectionHeading(getSectionHeading('references', tone), accent));
        for (const ref of state.references) {
          sectionsHtml.push(
            `<p style="margin:0 0 4pt 0;font-size:10pt;color:#1F2937;"><strong>${escapeHtml(
              ref.name
            )}</strong>${ref.roleAndOrg ? ` — ${escapeHtml(ref.roleAndOrg)}` : ''}${
              ref.contact ? ` · ${escapeHtml(ref.contact)}` : ''
            }</p>`
          );
        }
      }
    }
  }

  return sectionsHtml.join('\n');
}

function buildCoverLetterBodyHtml(state: CVState): string {
  const { personal, coverLetter, settings } = state;
  const accent = /^#[0-9A-Fa-f]{6}$/.test(settings.colorZones?.headings || settings.accentColor)
    ? settings.colorZones?.headings || settings.accentColor
    : '#1E3A5F';
  const contactLine = [personal.email, personal.phone, [personal.city, personal.country].filter(Boolean).join(', ')]
    .filter(Boolean)
    .map(escapeHtml)
    .join(' &nbsp;|&nbsp; ');

  return `
    <div style="border-bottom:2pt solid ${escapeHtml(accent)};padding-bottom:8pt;margin-bottom:14pt;">
      <div style="font-size:18pt;font-weight:bold;color:${escapeHtml(accent)};">${escapeHtml(
        personal.fullName || 'Your Full Name'
      )}</div>
      ${
        personal.jobTitle
          ? `<div style="font-size:10.5pt;color:#475569;margin-top:2pt;">${escapeHtml(
              personal.jobTitle
            )}</div>`
          : ''
      }
      ${contactLine ? `<div style="font-size:9.5pt;color:#64748B;margin-top:4pt;">${contactLine}</div>` : ''}
    </div>

    ${
      coverLetter.date
        ? `<p style="margin:0 0 12pt 0;font-size:10pt;color:#475569;">${escapeHtml(coverLetter.date)}</p>`
        : ''
    }

    <div style="margin-bottom:14pt;font-size:10pt;color:#1F2937;line-height:1.45;">
      ${coverLetter.recipientName ? `<div><strong>${escapeHtml(coverLetter.recipientName)}</strong></div>` : ''}
      ${coverLetter.recipientTitle ? `<div>${escapeHtml(coverLetter.recipientTitle)}</div>` : ''}
      ${coverLetter.companyName ? `<div>${escapeHtml(coverLetter.companyName)}</div>` : ''}
      ${coverLetter.companyAddress ? `<div>${escapeHtml(coverLetter.companyAddress)}</div>` : ''}
    </div>

    ${
      coverLetter.subject
        ? `<p style="margin:0 0 12pt 0;font-size:10.5pt;font-weight:bold;color:${escapeHtml(
            accent
          )};">Subject: ${escapeHtml(coverLetter.subject)}</p>`
        : ''
    }

    ${
      coverLetter.salutation
        ? `<p style="margin:0 0 10pt 0;font-size:10.5pt;color:#0F172A;">${escapeHtml(
            coverLetter.salutation
          )}</p>`
        : ''
    }

    ${renderRichBlock(coverLetter.opening)}
    ${renderRichBlock(coverLetter.body)}
    ${renderRichBlock(coverLetter.closing)}

    <div style="margin-top:16pt;font-size:10.5pt;color:#0F172A;">
      <p style="margin:0 0 12pt 0;">${escapeHtml(coverLetter.signOff || 'Kind regards,')}</p>
      <p style="margin:0;font-weight:bold;color:${escapeHtml(accent)};">${escapeHtml(
        personal.fullName || 'Your Name'
      )}</p>
    </div>
  `;
}

/**
 * Generates and downloads a clean Microsoft Word (.doc) file compatible with
 * MS Word, Google Docs, and LibreOffice Writer, preserving structured CV sections,
 * language proficiency tables, core skills, and Cover Letter.
 */
export function exportWordDoc(state: CVState, scope: ExportScope = 'cv'): string {
  const safeBaseName =
    (state.personal.fullName || 'CareerCanvas_Resume')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'CareerCanvas_Resume';

  const suffix =
    scope === 'cover-letter'
      ? '_Cover_Letter'
      : scope === 'both'
      ? '_CV_and_Cover_Letter'
      : '_CV';
  const fileName = `${safeBaseName}${suffix}.doc`;

  const bodyChunks: string[] = [];
  if (scope === 'cv' || scope === 'both') {
    bodyChunks.push(buildCVBodyHtml(state));
  }
  if (scope === 'both') {
    bodyChunks.push('<br clear="all" style="page-break-before:always;mso-break-type:section-break;" />');
  }
  if (scope === 'cover-letter' || scope === 'both') {
    bodyChunks.push(buildCoverLetterBodyHtml(state));
  }

  const wordDocumentHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(state.personal.fullName || 'CareerCanvas Resume')}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 210mm 297mm;
      margin: 16mm 16mm 16mm 16mm;
    }
    div.Section1 {
      page: Section1;
    }
    body {
      font-family: Calibri, "Segoe UI", Arial, sans-serif;
      color: #141B24;
      background-color: #FFFFFF;
      margin: 0;
      padding: 0;
    }
  </style>
</head>
<body>
  <div class="Section1">
    ${bodyChunks.join('\n')}
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', wordDocumentHtml], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}
