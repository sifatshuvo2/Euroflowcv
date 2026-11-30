import { OCRExtractedData } from '../types/cv';

export interface ParsedDocumentResult {
  documentType: 'Passport' | 'NID';
  sourceMethod: 'MRZ' | 'Text Fields' | 'MRZ + Text Fields';
  extracted: OCRExtractedData;
  rawText: string;
}

const ISO3_NATIONALITY_MAP: Record<string, { nationality: string; country: string }> = {
  DEU: { nationality: 'German', country: 'Germany' },
  D: { nationality: 'German', country: 'Germany' },
  SWE: { nationality: 'Swedish', country: 'Sweden' },
  FRA: { nationality: 'French', country: 'France' },
  ITA: { nationality: 'Italian', country: 'Italy' },
  ESP: { nationality: 'Spanish', country: 'Spain' },
  NLD: { nationality: 'Dutch', country: 'Netherlands' },
  BEL: { nationality: 'Belgian', country: 'Belgium' },
  AUT: { nationality: 'Austrian', country: 'Austria' },
  CHE: { nationality: 'Swiss', country: 'Switzerland' },
  POL: { nationality: 'Polish', country: 'Poland' },
  PRT: { nationality: 'Portuguese', country: 'Portugal' },
  ROU: { nationality: 'Romanian', country: 'Romania' },
  GRC: { nationality: 'Greek', country: 'Greece' },
  CZE: { nationality: 'Czech', country: 'Czechia' },
  HUN: { nationality: 'Hungarian', country: 'Hungary' },
  DNK: { nationality: 'Danish', country: 'Denmark' },
  NOR: { nationality: 'Norwegian', country: 'Norway' },
  FIN: { nationality: 'Finnish', country: 'Finland' },
  IRL: { nationality: 'Irish', country: 'Ireland' },
  GBR: { nationality: 'British', country: 'United Kingdom' },
  USA: { nationality: 'American', country: 'United States' },
  CAN: { nationality: 'Canadian', country: 'Canada' },
  AUS: { nationality: 'Australian', country: 'Australia' },
  BGD: { nationality: 'Bangladeshi', country: 'Bangladesh' },
  IND: { nationality: 'Indian', country: 'India' },
  PAK: { nationality: 'Pakistani', country: 'Pakistan' },
  NPL: { nationality: 'Nepalese', country: 'Nepal' },
  LKA: { nationality: 'Sri Lankan', country: 'Sri Lanka' },
  PHL: { nationality: 'Filipino', country: 'Philippines' },
  TUR: { nationality: 'Turkish', country: 'Turkey' },
  EGY: { nationality: 'Egyptian', country: 'Egypt' },
  MAR: { nationality: 'Moroccan', country: 'Morocco' },
  NGA: { nationality: 'Nigerian', country: 'Nigeria' },
  BRA: { nationality: 'Brazilian', country: 'Brazil' },
  MEX: { nationality: 'Mexican', country: 'Mexico' },
};

const MONTH_MAP: Record<string, string> = {
  JAN: '01',
  FEB: '02',
  MAR: '03',
  APR: '04',
  MAY: '05',
  JUN: '06',
  JUL: '07',
  AUG: '08',
  SEP: '09',
  OCT: '10',
  NOV: '11',
  DEC: '12',
};

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function normalizeYYMMDD(yymmdd: string): string {
  if (!/^\d{6}$/.test(yymmdd)) return '';
  const yy = parseInt(yymmdd.slice(0, 2), 10);
  const mm = yymmdd.slice(2, 4);
  const dd = yymmdd.slice(4, 6);
  const currentYY = new Date().getFullYear() % 100;
  const year = yy <= currentYY ? 2000 + yy : 1900 + yy;
  return `${year}-${mm}-${dd}`;
}

function normalizeTextDate(raw: string): string {
  const cleaned = raw.trim().toUpperCase();

  // ISO YYYY-MM-DD
  const iso = cleaned.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }

  // DD MMM YYYY (e.g. 18 APR 1993)
  const dmyWord = cleaned.match(/(\d{1,2})\s+([A-Z]{3})[A-Z]*[,\s]+(\d{4})/);
  if (dmyWord && MONTH_MAP[dmyWord[2]]) {
    return `${dmyWord[3]}-${MONTH_MAP[dmyWord[2]]}-${dmyWord[1].padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD.MM.YYYY or DD-MM-YYYY
  const dmyNum = cleaned.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (dmyNum) {
    return `${dmyNum[3]}-${dmyNum[2].padStart(2, '0')}-${dmyNum[1].padStart(2, '0')}`;
  }

  return '';
}

/**
 * Parses ICAO 9303 Passport MRZ lines and/or free-form National ID (NID) OCR text
 * into normalized Europass Personal Details fields.
 */
export function parseIdentityDocumentText(rawText: string): ParsedDocumentResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const extracted: OCRExtractedData = {
    showDocumentNumberOnCV: false,
    showGenderOnCV: false,
  };

  let foundMRZ = false;
  let foundTextFields = false;
  let documentType: 'Passport' | 'NID' = 'NID';

  // --- 1. Detect Passport TD3 MRZ (2 lines of ~44 chars, starting with P<) ---
  const normalizedMRZLines = lines.map((l) => l.replace(/\s+/g, '').toUpperCase());
  const mrzLine1Idx = normalizedMRZLines.findIndex(
    (l) => /^P[A-Z<][A-Z<]{3}[A-Z<]{5,}/.test(l) && l.includes('<<')
  );

  if (mrzLine1Idx !== -1) {
    foundMRZ = true;
    documentType = 'Passport';
    extracted.documentType = 'Passport';

    const line1 = normalizedMRZLines[mrzLine1Idx];
    const issuerCode = line1.slice(2, 5).replace(/</g, '');
    const nameSegment = line1.slice(5);
    const [surnameRaw, givenRaw = ''] = nameSegment.split('<<');
    const surname = toTitleCase(surnameRaw.replace(/</g, ' ').trim());
    const given = toTitleCase(givenRaw.replace(/</g, ' ').trim());
    const fullName = [given, surname].filter(Boolean).join(' ').trim();
    if (fullName) {
      extracted.fullName = fullName;
    }

    if (issuerCode && ISO3_NATIONALITY_MAP[issuerCode]) {
      extracted.nationality = ISO3_NATIONALITY_MAP[issuerCode].nationality;
      extracted.country = ISO3_NATIONALITY_MAP[issuerCode].country;
    }

    // Parse MRZ Line 2 if present
    const line2 = normalizedMRZLines[mrzLine1Idx + 1] ?? '';
    if (line2.length >= 21) {
      const docNum = line2.slice(0, 9).replace(/</g, '').trim();
      const natCode = line2.slice(10, 13).replace(/</g, '').trim();
      const dobRaw = line2.slice(13, 19).replace(/O/g, '0').replace(/I/g, '1');
      const sexChar = line2.charAt(20);

      if (docNum && /[A-Z0-9]{5,}/.test(docNum)) {
        extracted.documentNumber = docNum;
      }
      if (natCode && ISO3_NATIONALITY_MAP[natCode]) {
        extracted.nationality = ISO3_NATIONALITY_MAP[natCode].nationality;
        extracted.country = ISO3_NATIONALITY_MAP[natCode].country;
      } else if (natCode && natCode.length === 3) {
        extracted.nationality = natCode;
      }
      const parsedDob = normalizeYYMMDD(dobRaw);
      if (parsedDob) {
        extracted.dateOfBirth = parsedDob;
      }
      if (sexChar === 'M') extracted.gender = 'Male';
      else if (sexChar === 'F') extracted.gender = 'Female';
    }
  }

  // --- 2. Parse Labelled NID / Passport Text Fields ---
  const joined = lines.join('\n');

  if (!extracted.fullName) {
    const nameMatch = joined.match(
      /(?:full\s*name|name|holder(?:'s)?\s*name|surname\s*&\s*given\s*names?)\s*[:\-]\s*([^\n]+)/i
    );
    if (nameMatch?.[1]) {
      const cleaned = nameMatch[1].replace(/[^a-zA-ZÀ-ÖØ-öø-ÿ\s'.-]/g, '').trim();
      if (cleaned.length >= 3) {
        extracted.fullName = toTitleCase(cleaned);
        foundTextFields = true;
      }
    }
  }

  if (!extracted.dateOfBirth) {
    const dobMatch = joined.match(
      /(?:date\s*of\s*birth|d\.?o\.?b\.?|birth\s*date|born)\s*[:\-]?\s*([0-9]{1,4}[\s./-][A-Za-z0-9]{2,9}[\s./-][0-9]{2,4})/i
    );
    if (dobMatch?.[1]) {
      const parsed = normalizeTextDate(dobMatch[1]);
      if (parsed) {
        extracted.dateOfBirth = parsed;
        foundTextFields = true;
      }
    }
  }

  if (!extracted.nationality) {
    const natMatch = joined.match(/(?:nationality|citizenship)\s*[:\-]\s*([A-Za-z\s/]{3,40})/i);
    if (natMatch?.[1]) {
      const rawNat = natMatch[1].trim().split('\n')[0].trim();
      const isoHit = ISO3_NATIONALITY_MAP[rawNat.toUpperCase()];
      extracted.nationality = isoHit ? isoHit.nationality : toTitleCase(rawNat);
      if (isoHit && !extracted.country) extracted.country = isoHit.country;
      foundTextFields = true;
    }
  }

  if (!extracted.gender) {
    const sexMatch = joined.match(/(?:gender|sex)\s*[:\-]\s*(male|female|m|f|non-binary)/i);
    if (sexMatch?.[1]) {
      const g = sexMatch[1].toUpperCase();
      extracted.gender = g === 'M' ? 'Male' : g === 'F' ? 'Female' : toTitleCase(g);
      foundTextFields = true;
    }
  }

  if (!extracted.documentNumber) {
    const passMatch = joined.match(
      /(?:passport\s*(?:no\.?|number|#))\s*[:\-]?\s*([A-Z0-9]{6,12})/i
    );
    const nidMatch = joined.match(
      /(?:nid\s*(?:no\.?|number)?|national\s*id\s*(?:no\.?)?|id\s*(?:no\.?|number))\s*[:\-]?\s*([A-Z0-9\s-]{6,22})/i
    );
    if (passMatch?.[1]) {
      extracted.documentNumber = passMatch[1].trim();
      extracted.documentType = 'Passport';
      documentType = 'Passport';
      foundTextFields = true;
    } else if (nidMatch?.[1]) {
      extracted.documentNumber = nidMatch[1].replace(/\s+/g, ' ').trim();
      extracted.documentType = 'NID';
      documentType = 'NID';
      foundTextFields = true;
    }
  }

  // Address / City / Postcode detection (common on NID back or EU ID cards)
  const addressMatch = joined.match(
    /(?:address|residence|home\s*address|permanent\s*address)\s*[:\-]\s*([^\n]+(?:\n(?![A-Za-z\s]{2,20}:)[^\n]+)?)/i
  );
  if (addressMatch?.[1]) {
    const addrRaw = addressMatch[1].replace(/\n/g, ', ').replace(/\s+/g, ' ').trim();
    const parts = addrRaw.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 3) {
      extracted.address = parts[0];
      extracted.city = parts[1];
      if (!extracted.country) extracted.country = parts[parts.length - 1];
    } else if (parts.length === 2) {
      extracted.address = parts[0];
      extracted.city = parts[1];
    } else {
      extracted.address = addrRaw;
    }
    foundTextFields = true;
  }

  const cityMatch = joined.match(/(?:city|town|place\s*of\s*residence)\s*[:\-]\s*([A-Za-zÀ-ÖØ-öø-ÿ0-9\s-]{2,40})/i);
  if (cityMatch?.[1] && !extracted.city) {
    extracted.city = cityMatch[1].trim();
    foundTextFields = true;
  }

  const countryMatch = joined.match(/(?:country|state)\s*[:\-]\s*([A-Za-z\s]{3,36})/i);
  if (countryMatch?.[1] && !extracted.country) {
    extracted.country = toTitleCase(countryMatch[1].trim());
    foundTextFields = true;
  }

  if (!extracted.documentType) {
    extracted.documentType = documentType;
  }

  const sourceMethod =
    foundMRZ && foundTextFields
      ? 'MRZ + Text Fields'
      : foundMRZ
      ? 'MRZ'
      : 'Text Fields';

  return {
    documentType,
    sourceMethod,
    extracted,
    rawText,
  };
}

export const SAMPLE_PASSPORT_MRZ_TEXT = `PASSPORT / REISEPASS
Surname / Given Names: LINDHOLM, CLARA SOPHIE
Nationality: DEU
Date of Birth: 18 APR 1993
Place of Residence: Munich, Germany
P<DEULINDHOLM<<CLARA<SOPHIE<<<<<<<<<<<<<<<<<
C01X00T478DEU9304184F3108249<<<<<<<<<<<<<<06`;

export const SAMPLE_NID_CARD_TEXT = `NATIONAL IDENTITY CARD
Name: Tariqul Hasan Rahman
Date of Birth: 14 NOV 1995
Nationality: Bangladeshi
Gender: Male
NID No: 1995 2694 8210 4412
Address: House 18, Road 7, Dhanmondi, Dhaka 1209, Bangladesh`;
