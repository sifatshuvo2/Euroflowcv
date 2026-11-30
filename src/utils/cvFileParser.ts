import {
  CEFRLevel,
  CVState,
  EducationItem,
  ForeignLanguageItem,
  SkillItem,
  WorkExperienceItem,
} from '../types/cv';
import { createId, normalizeCVState } from '../store/cvState';

export interface ParsedCVImportResult {
  sourceFormat: 'PDF' | 'DOCX' | 'DOC' | 'JSON' | 'TXT';
  rawText: string;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  linkedin: string;
  github: string;
  website: string;
  summary: string;
  experience: WorkExperienceItem[];
  education: EducationItem[];
  skills: SkillItem[];
  motherTongues: string;
  foreignLanguages: ForeignLanguageItem[];
  /** Present if the uploaded file was a full EuroFlow JSON backup */
  fullJsonState?: CVState;
}

export const SAMPLE_IMPORT_CV_TEXT = `MARCO BENEDETTI
Senior Mechatronics & Automation Engineer
marco.benedetti@mail.eu | +49 176 4490 2180 | Munich, Germany
linkedin.com/in/marco-benedetti-eu | github.com/mbenedetti

SUMMARY
Systems-oriented Mechatronics Engineer with 7+ years delivering industrial robotics, PLC automation, and IoT diagnostics across DACH manufacturing sites. Proven track record reducing unplanned downtime by 31% while mentoring cross-border teams.

WORK EXPERIENCE
Lead Automation Engineer | Bosch Rexroth AG | Munich, Germany | 03/2022 - Present
- Architected predictive maintenance telemetry for 18 assembly cells, reducing downtime by 31%.
- Led a 5-engineer controls team deploying OPC-UA and Python diagnostics across 3 European plants.

Controls Engineer | KUKA Robotics GmbH | Augsburg, Germany | 06/2018 - 02/2022
- Programmed Siemens TIA Portal & C++ motion routines for high-speed welding lines.
- Cut commissioning cycle time by 22% through modular simulation templates.

EDUCATION
M.Sc. in Mechatronics & Robotics | Technical University of Munich (TUM) | Munich, Germany | 2016 - 2018
B.Sc. in Mechanical Engineering | Politecnico di Milano | Milan, Italy | 2013 - 2016

SKILLS
Python, C++, Siemens TIA Portal, OPC-UA, ROS2, SolidWorks, Embedded Linux, ISO 13849, Agile Project Delivery

LANGUAGES
Mother tongue: Italian
English - C1
German - B2
French - B1`;

/**
 * Safely decompresses a raw deflate or zlib stream using native browser DecompressionStream.
 */
async function decompressBytes(
  compressed: Uint8Array,
  format: 'deflate-raw' | 'deflate'
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    writer.write(copy);
    writer.close();

    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
        if (total > 8 * 1024 * 1024) {
          // Guard against zip bombs / oversized streams
          break;
        }
      }
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return merged;
  } catch {
    return null;
  }
}

/**
 * Extracts readable paragraph text from a .docx ZIP archive (word/document.xml)
 * purely in the browser using DOMParser (no HTML injection, no external servers).
 */
async function extractTextFromDocx(buffer: ArrayBuffer): Promise<string> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });

  // Walk ZIP local file headers (signature 0x04034b50) to locate word/document.xml
  let offset = 0;
  let xmlContent = '';

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) {
      offset += 1;
      continue;
    }
    const compressionMethod = view.getUint16(offset + 8, true);
    let compressedSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    if (dataStart > bytes.length) break;

    const entryName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));

    // Handle data descriptor case when compressedSize === 0
    if (compressedSize === 0 && (view.getUint16(offset + 6, true) & 0x08) !== 0) {
      let scan = dataStart;
      while (scan + 4 <= bytes.length) {
        if (view.getUint32(scan, true) === 0x04034b50 || view.getUint32(scan, true) === 0x02014b50) {
          break;
        }
        scan += 1;
      }
      compressedSize = Math.max(0, scan - dataStart);
    }

    const dataEnd = Math.min(bytes.length, dataStart + compressedSize);

    if (entryName === 'word/document.xml') {
      const payload = bytes.subarray(dataStart, dataEnd);
      if (compressionMethod === 0) {
        xmlContent = decoder.decode(payload);
      } else if (compressionMethod === 8) {
        const inflated = await decompressBytes(payload, 'deflate-raw');
        if (inflated) {
          xmlContent = decoder.decode(inflated);
        }
      }
      break;
    }

    offset = dataEnd > offset ? dataEnd : offset + 4;
  }

  if (!xmlContent) return '';

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  if (paragraphs.length === 0) {
    // Fallback without namespace prefix
    const fallbackTexts = Array.from(xmlDoc.getElementsByTagName('t'))
      .map((el) => el.textContent ?? '')
      .join(' ');
    return fallbackTexts.trim();
  }

  const lines: string[] = [];
  for (const p of paragraphs) {
    const runs = Array.from(p.getElementsByTagName('w:t'));
    const line = runs.map((t) => t.textContent ?? '').join('').trim();
    if (line) lines.push(line);
  }
  return lines.join('\n');
}

/**
 * Extracts readable text runs from legacy binary .doc files.
 */
function extractTextFromLegacyDoc(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const lines: string[] = [];
  let current = '';

  // Scan printable ASCII runs >= 4 chars
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i];
    if ((b >= 32 && b <= 126) || b === 9) {
      current += String.fromCharCode(b);
    } else if (b === 10 || b === 13) {
      const trimmed = current.trim();
      if (trimmed.length >= 3 && !/^[A-Za-z0-9+/=]{32,}$/.test(trimmed)) {
        lines.push(trimmed);
      }
      current = '';
    } else {
      const trimmed = current.trim();
      if (trimmed.length >= 6 && /[A-Za-z]{3,}/.test(trimmed)) {
        lines.push(trimmed);
      }
      current = '';
    }
  }
  if (current.trim().length >= 4) lines.push(current.trim());

  // Filter out common OLE/Word header artifacts
  return lines
    .filter(
      (l) =>
        !/Microsoft Word|Root Entry|WordDocument|CompObj|SummaryInformation|Table|Normal\.dotm|Times New Roman|Calibri|Cambria/i.test(
          l
        )
    )
    .slice(0, 300)
    .join('\n');
}

function unescapePdfString(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractPdfOperatorsText(content: string): string[] {
  const lines: string[] = [];
  const btRegex = /BT([\s\S]*?)ET/g;
  let match: RegExpExecArray | null;

  while ((match = btRegex.exec(content)) !== null) {
    const block = match[1];
    let lineAcc = '';

    // Match (...) Tj or [...] TJ
    const opRegex = /(\((?:\\.|[^\\()])*\))\s*Tj|\[([\s\S]*?)\]\s*TJ/g;
    let op: RegExpExecArray | null;
    while ((op = opRegex.exec(block)) !== null) {
      if (op[1]) {
        const inner = op[1].slice(1, -1);
        lineAcc += unescapePdfString(inner);
      } else if (op[2]) {
        const arr = op[2];
        const partRegex = /\((?:\\.|[^\\()])*\)|(-?\d+(?:\.\d+)?)/g;
        let part: RegExpExecArray | null;
        while ((part = partRegex.exec(arr)) !== null) {
          if (part[0].startsWith('(')) {
            lineAcc += unescapePdfString(part[0].slice(1, -1));
          } else if (part[1]) {
            const kern = parseFloat(part[1]);
            if (kern < -120) lineAcc += ' ';
          }
        }
      }
      if (lineAcc.endsWith('\n')) {
        const clean = lineAcc.trim();
        if (clean) lines.push(clean);
        lineAcc = '';
      }
    }
    const clean = lineAcc.replace(/\s+/g, ' ').trim();
    if (clean) lines.push(clean);
  }
  return lines;
}

/**
 * Extracts text from standard text-based PDFs in the browser (decompressing FlateDecode streams).
 */
async function extractTextFromPdf(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const collected: string[] = [];

  // 1. Direct uncompressed BT...ET blocks
  collected.push(...extractPdfOperatorsText(latin1));

  // 2. Locate stream ... endstream sections and inflate FlateDecode payloads
  let searchPos = 0;
  let streamsProcessed = 0;
  while (searchPos < latin1.length && streamsProcessed < 80) {
    const streamIdx = latin1.indexOf('stream', searchPos);
    if (streamIdx === -1) break;
    const endIdx = latin1.indexOf('endstream', streamIdx + 6);
    if (endIdx === -1) break;

    let dataStart = streamIdx + 6;
    if (latin1[dataStart] === '\r' && latin1[dataStart + 1] === '\n') {
      dataStart += 2;
    } else if (latin1[dataStart] === '\n' || latin1[dataStart] === '\r') {
      dataStart += 1;
    }
    let dataEnd = endIdx;
    while (dataEnd > dataStart && (latin1[dataEnd - 1] === '\n' || latin1[dataEnd - 1] === '\r')) {
      dataEnd -= 1;
    }

    const headerSnippet = latin1.slice(Math.max(0, streamIdx - 220), streamIdx);
    const isFlate = /\/FlateDecode/i.test(headerSnippet);
    if (isFlate && dataEnd > dataStart && dataEnd - dataStart < 2 * 1024 * 1024) {
      streamsProcessed += 1;
      const slice = bytes.subarray(dataStart, dataEnd);
      const inflated =
        (await decompressBytes(slice, 'deflate')) ||
        (await decompressBytes(slice, 'deflate-raw'));
      if (inflated) {
        const text = new TextDecoder('latin1').decode(inflated);
        if (text.includes('BT') && text.includes('ET')) {
          collected.push(...extractPdfOperatorsText(text));
        }
      }
    }

    searchPos = endIdx + 9;
  }

  return collected
    .map((l) => l.replace(/[^\x20-\x7E\u00C0-\u024F\n]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0)
    .join('\n');
}

const SECTION_HEADER_PATTERNS: Array<{
  section: 'summary' | 'experience' | 'education' | 'skills' | 'languages' | 'other';
  regex: RegExp;
}> = [
  {
    section: 'summary',
    regex: /^(professional\s+)?(summary|profile|about\s*me|career\s+objective|objective)$/i,
  },
  {
    section: 'experience',
    regex: /^(work\s+)?(experience|employment|career\s+history|professional\s+experience)$/i,
  },
  {
    section: 'education',
    regex: /^(education(\s*&\s*training)?|academic\s+background|qualifications)$/i,
  },
  {
    section: 'skills',
    regex: /^((digital|technical|core|key)\s*(&|and)?\s*)*skills(\s*&\s*competences)?$/i,
  },
  {
    section: 'languages',
    regex: /^(language\s+skills|languages(\s*\(cefr\))?)$/i,
  },
  {
    section: 'other',
    regex: /^(projects|certifications|awards|publications|volunteering|references)$/i,
  },
];

const DATE_RANGE_REGEX =
  /((?:0?[1-9]|1[0-2])\/\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\b(?:19|20)\d{2}\b)\s*(?:[-–—]|to)\s*((?:0?[1-9]|1[0-2])\/\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\b(?:19|20)\d{2}\b|Present|Current|Ongoing)/i;

function normalizeCEFR(raw: string): CEFRLevel {
  const upper = raw.toUpperCase();
  if (upper === 'A1' || upper === 'A2' || upper === 'B1' || upper === 'B2' || upper === 'C1' || upper === 'C2') {
    return upper;
  }
  if (/fluent|proficient|advanced/i.test(raw)) return 'C1';
  if (/native|bilingual/i.test(raw)) return 'C2';
  if (/intermediate/i.test(raw)) return 'B2';
  if (/basic|beginner|elementary/i.test(raw)) return 'A2';
  return 'B2';
}

/**
 * Parses extracted CV plain text into structured CV sections for preview/confirmation.
 */
export function parseRawCVText(
  rawText: string,
  sourceFormat: ParsedCVImportResult['sourceFormat'] = 'TXT'
): ParsedCVImportResult {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = rawText.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/);
  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9._-]+/i);
  const githubMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9._-]+/i);
  const websiteMatch = rawText.match(
    /(?:https?:\/\/)?(?:www\.)?(?!linkedin\.com|github\.com)[a-z0-9-]+\.(?:eu|com|io|dev|org|de|uk|net)(?:\/[^\s|,]*)?/i
  );

  // Split lines into header + detected sections
  const buckets: Record<'header' | 'summary' | 'experience' | 'education' | 'skills' | 'languages' | 'other', string[]> = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    languages: [],
    other: [],
  };

  let activeSection: keyof typeof buckets = 'header';
  for (const line of lines) {
    const cleanHeaderCandidate = line.replace(/[:\-–—•]+$/, '').trim();
    const matchedHeader = SECTION_HEADER_PATTERNS.find((p) =>
      p.regex.test(cleanHeaderCandidate)
    );
    if (matchedHeader && cleanHeaderCandidate.length <= 42) {
      activeSection = matchedHeader.section;
      continue;
    }
    buckets[activeSection].push(line);
  }

  // Name & Job Title from top header lines
  let fullName = '';
  let jobTitle = '';
  let city = '';
  let country = '';

  const nonContactHeaderLines = buckets.header.filter(
    (l) => !l.includes('@') && !/linkedin\.com|github\.com/i.test(l)
  );
  if (nonContactHeaderLines[0]) {
    const candidate = nonContactHeaderLines[0].split('|')[0].trim();
    if (candidate.length >= 2 && candidate.length <= 64) {
      fullName = candidate
        .split(/\s+/)
        .map((w) => (w === w.toUpperCase() && w.length > 1 ? w[0] + w.slice(1).toLowerCase() : w))
        .join(' ');
    }
  }
  if (nonContactHeaderLines[1]) {
    const candidate = nonContactHeaderLines[1].split('|')[0].trim();
    if (candidate.length >= 3 && candidate.length <= 90) {
      jobTitle = candidate;
    }
  }

  // Location extraction from header pipe-delimited segments
  for (const hLine of buckets.header) {
    const segments = hLine.split(/[|•]/).map((s) => s.trim());
    for (const seg of segments) {
      if (
        seg.includes(',') &&
        !seg.includes('@') &&
        !/\d{4,}/.test(seg) &&
        !/linkedin|github|http/i.test(seg)
      ) {
        const [c, co] = seg.split(',').map((s) => s.trim());
        if (c && co && c.length <= 36 && co.length <= 36) {
          city = c;
          country = co;
          break;
        }
      }
    }
    if (city) break;
  }

  const summary = buckets.summary.join(' ').trim();

  // Parse Work Experience entries
  const experience: WorkExperienceItem[] = [];
  let currentExp: WorkExperienceItem | null = null;
  for (const line of buckets.experience) {
    const isBullet = /^[-•*–]\s+/.test(line);
    const dateMatch = line.match(DATE_RANGE_REGEX);
    if (!isBullet && (line.includes('|') || dateMatch)) {
      if (currentExp) experience.push(currentExp);
      const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
      const startDate = dateMatch ? dateMatch[1] : '';
      const endRaw = dateMatch ? dateMatch[2] : '';
      const isPresent = /present|current|ongoing/i.test(endRaw);
      const cleanParts = parts.filter((p) => !DATE_RANGE_REGEX.test(p));
      const locPart = cleanParts.find((p) => p.includes(','));
      const [expCity, expCountry] = locPart ? locPart.split(',').map((s) => s.trim()) : ['', ''];
      const titleParts = cleanParts.filter((p) => p !== locPart);

      currentExp = {
        id: createId('exp'),
        jobTitle: titleParts[0] || line.replace(DATE_RANGE_REGEX, '').trim() || 'Role',
        employer: titleParts[1] || '',
        city: expCity || '',
        country: expCountry || '',
        startDate,
        endDate: isPresent ? '' : endRaw,
        isPresent,
        highlights: '',
      };
    } else if (currentExp) {
      const cleanLine = line.replace(/^[-•*–]\s+/, '').trim();
      currentExp.highlights = currentExp.highlights
        ? `${currentExp.highlights}\n${cleanLine}`
        : cleanLine;
    } else if (line.length > 3) {
      currentExp = {
        id: createId('exp'),
        jobTitle: line.replace(/^[-•*–]\s+/, '').trim(),
        employer: '',
        city: '',
        country: '',
        startDate: '',
        endDate: '',
        isPresent: false,
        highlights: '',
      };
    }
  }
  if (currentExp) experience.push(currentExp);

  // Parse Education entries
  const education: EducationItem[] = [];
  for (const line of buckets.education) {
    if (/^[-•*–]\s+/.test(line) && education.length > 0) {
      const last = education[education.length - 1];
      const cleaned = line.replace(/^[-•*–]\s+/, '').trim();
      last.highlights = last.highlights ? `${last.highlights}\n${cleaned}` : cleaned;
      continue;
    }
    const dateMatch = line.match(DATE_RANGE_REGEX);
    const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
    const cleanParts = parts.filter((p) => !DATE_RANGE_REGEX.test(p));
    const startDate = dateMatch ? dateMatch[1] : '';
    const endRaw = dateMatch ? dateMatch[2] : '';
    const isOngoing = /present|current|ongoing/i.test(endRaw);
    const degreeText = cleanParts[0] || line.replace(DATE_RANGE_REGEX, '').trim();
    if (!degreeText) continue;

    education.push({
      id: createId('edu'),
      degree: degreeText,
      institution: cleanParts[1] || '',
      location: cleanParts[2] || '',
      startDate,
      endDate: isOngoing ? '' : endRaw,
      isOngoing,
      eqfLevel: /master|m\.sc|m\.a|mba/i.test(degreeText)
        ? 'EQF Level 7 (Master / Second Cycle)'
        : /phd|doctor/i.test(degreeText)
        ? 'EQF Level 8 (Doctorate / Third Cycle)'
        : 'EQF Level 6 (Bachelor / First Cycle)',
      grade: '',
      highlights: '',
    });
  }

  // Parse Skills
  const skills: SkillItem[] = [];
  const seenSkills = new Set<string>();
  const skillTokens = buckets.skills
    .join(', ')
    .split(/[,•|;\n]+/)
    .map((s) => s.replace(/^[-*]\s+/, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 45);

  for (const token of skillTokens) {
    const key = token.toLowerCase();
    if (seenSkills.has(key)) continue;
    seenSkills.add(key);
    skills.push({
      id: createId('sk'),
      name: token,
      category: /python|javascript|typescript|react|sql|c\+\+|java|aws|docker|linux|git|cad|sap|excel|figma/i.test(
        token
      )
        ? 'digital'
        : /leadership|communication|agile|scrum|management|negotiation|mentoring/i.test(token)
        ? 'soft'
        : 'technical',
      level: 4,
    });
  }

  // Parse Languages
  let motherTongues = '';
  const foreignLanguages: ForeignLanguageItem[] = [];
  for (const line of buckets.languages) {
    const motherMatch = line.match(/mother\s*tongue(?:\(s\))?\s*[:\-–]\s*(.+)/i);
    if (motherMatch) {
      motherTongues = motherMatch[1].trim();
      continue;
    }
    const langMatch = line.match(
      /^[-•*]?\s*([A-Za-z][A-Za-z\s]{1,22}?)\s*(?:[-–—:(]+)\s*(A1|A2|B1|B2|C1|C2|Native|Fluent|Proficient|Advanced|Intermediate|Basic)/i
    );
    if (langMatch) {
      const level = normalizeCEFR(langMatch[2]);
      foreignLanguages.push({
        id: createId('lang'),
        name: langMatch[1].trim(),
        listening: level,
        reading: level,
        spokenInteraction: level,
        spokenProduction: level,
        writing: level,
      });
    }
  }

  return {
    sourceFormat,
    rawText,
    fullName,
    jobTitle,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    city,
    country,
    linkedin: linkedinMatch ? linkedinMatch[0].replace(/^https?:\/\/(www\.)?/i, '') : '',
    github: githubMatch ? githubMatch[0].replace(/^https?:\/\/(www\.)?/i, '') : '',
    website: websiteMatch ? websiteMatch[0].replace(/^https?:\/\/(www\.)?/i, '') : '',
    summary,
    experience,
    education,
    skills,
    motherTongues,
    foreignLanguages,
  };
}

/**
 * Reads an uploaded .pdf, .docx, .doc, .txt, or .json CV file entirely in the browser
 * and returns mapped CV sections ready for verification & instant template rendering.
 */
export async function parseUploadedCVFile(file: File): Promise<ParsedCVImportResult> {
  const lower = file.name.toLowerCase();

  // 1. JSON backup import
  if (lower.endsWith('.json') || file.type === 'application/json') {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const normalized = normalizeCVState(parsed);
    return {
      sourceFormat: 'JSON',
      rawText: text,
      fullName: normalized.personal.fullName,
      jobTitle: normalized.personal.jobTitle,
      email: normalized.personal.email,
      phone: normalized.personal.phone,
      city: normalized.personal.city,
      country: normalized.personal.country,
      linkedin: normalized.personal.linkedin,
      github: normalized.personal.github,
      website: normalized.personal.website,
      summary: normalized.summary,
      experience: normalized.experience,
      education: normalized.education,
      skills: normalized.skills,
      motherTongues: normalized.languages.motherTongues,
      foreignLanguages: normalized.languages.foreignLanguages,
      fullJsonState: normalized,
    };
  }

  // 2. DOCX (Office Open XML ZIP)
  if (
    lower.endsWith('.docx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const buffer = await file.arrayBuffer();
    const extracted = await extractTextFromDocx(buffer);
    if (!extracted.trim()) {
      throw new Error(
        'Could not extract text from this .docx file. Try pasting your CV text below.'
      );
    }
    return parseRawCVText(extracted, 'DOCX');
  }

  // 3. PDF
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const extracted = await extractTextFromPdf(buffer);
    if (!extracted.trim()) {
      throw new Error(
        'This PDF appears to be a scanned image or uses custom font encoding. Paste your CV text in the box below to map it instantly.'
      );
    }
    return parseRawCVText(extracted, 'PDF');
  }

  // 4. Legacy .DOC
  if (lower.endsWith('.doc') || file.type === 'application/msword') {
    const buffer = await file.arrayBuffer();
    const extracted = extractTextFromLegacyDoc(buffer);
    if (!extracted.trim()) {
      throw new Error(
        'Could not extract clean text from this legacy .doc binary. Save as .docx/.pdf or paste your CV text below.'
      );
    }
    return parseRawCVText(extracted, 'DOC');
  }

  // 5. Plain text fallback (.txt / .md)
  const text = await file.text();
  if (!text.trim()) {
    throw new Error('The uploaded file is empty.');
  }
  return parseRawCVText(text, 'TXT');
}
