import {
  CountryCode,
  parsePhoneNumberFromString,
  PhoneNumber,
} from 'libphonenumber-js';

export const DEFAULT_REGION: CountryCode = 'NG';

export function detectCountryFromPhone(
  rawPhone: string,
  defaultCountry: CountryCode = DEFAULT_REGION,
) {
  let phone = rawPhone.trim().replace(/[\s-]/g, '');

  let parsed: PhoneNumber | undefined;

  if (phone.startsWith('+')) {
    parsed = parsePhoneNumberFromString(phone);
  } else if (/^\d+$/.test(phone)) {
    if (phone.startsWith('0') && defaultCountry) {
      // Local number with trunk code, use default country
      parsed = parsePhoneNumberFromString(phone, defaultCountry);
    } else {
      // Likely international without '+'
      parsed = parsePhoneNumberFromString(`+${phone}`);
    }
  }
  console.log(phone);
  console.log(parsed);

  if (!parsed || !parsed.isValid()) {
    throw new Error('Invalid phone number');
  }

  return {
    e164: parsed.format('E.164'),
    country: parsed.country, // ISO: US, NG, GB, etc
    callingCode: parsed.countryCallingCode,
    nationalNumber: parsed.nationalNumber,
    type: parsed.getType(),
  };
}

export function normalizePhoneNumber(
  rawPhone: string,
  defaultCountry: CountryCode = DEFAULT_REGION,
) {
  const { e164 } = detectCountryFromPhone(rawPhone, defaultCountry);
  return e164;
}

export function resolvePhoneCandidates(rawInput: string, userCountryCode: CountryCode = DEFAULT_REGION): string[] {
  const candidates: string[] = [rawInput.trim()];

  // If input already starts with '+', it's already an international number
  if (rawInput.startsWith('+')) {
    const parsed = parsePhoneNumberFromString(rawInput);
    if (parsed && parsed.isValid()) {
      candidates.push(parsed.format('E.164'));
    }
    return Array.from(new Set(candidates));
  }

  // If user provided a local number (e.g., '08142445689') and we detected their country (e.g., 'NG')
  if (userCountryCode) {
    const parsedWithIP = parsePhoneNumberFromString(rawInput, userCountryCode);
    if (parsedWithIP && parsedWithIP.isValid()) {
      candidates.push(parsedWithIP.format('E.164')); // Generates '+2348142445689'
    }
  }

  return Array.from(new Set(candidates));
}