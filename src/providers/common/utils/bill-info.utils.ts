import {
  ValidityInfo,
  DataAllowance,
  DataPlanInfo,
  SmsAllowance,
  VoiceMinutes,
  ExtractedPlanInfo,
  ValidityUnit,
} from '../interfaces';

/**
 * Extracts comprehensive plan information from a data plan name
 * Handles multiple data allowances, voice minutes, SMS, and validity
 * @param itemName - The data plan name/description
 * @returns DataPlanInfo object with all extracted information
 */
export function extractDataPlanInfoFromName(itemName: string): DataPlanInfo {
  if (!itemName) {
    return { rawName: '' };
  }

  const name = itemName.trim();
  const nameUpper = name.toUpperCase();

  return {
    data: extractDataAllowance(nameUpper),
    voice: extractVoiceMinutes(nameUpper),
    sms: extractSmsAllowance(nameUpper),
    validity: extractValidity(nameUpper),
    rawName: name,
  };
}

/**
 * Sum a given data allowance array to get the total number of
 * data allocated to the a plan.
 * @param allowances
 * @returns
 */
export function sumDataAllowances(
  allowances: DataAllowance[],
): Pick<DataAllowance, 'unit' | 'value' | 'totalMB'> {
  const totalMB = (allowances || []).reduce(
    (sum, a) => sum + (a.totalMB || 0),
    0,
  );

  // Check if total converts to 1.00 TB or more (2 decimal places)
  const tbValue = Math.round((totalMB / (1024 * 1024)) * 100) / 100;
  if (tbValue >= 1) {
    return { value: tbValue, unit: 'TB', totalMB };
  }

  // Check if total converts to 1.0 GB or more (1 decimal place)
  const gbValue = Math.round((totalMB / 1024) * 10) / 10;
  if (gbValue >= 1) {
    return { value: gbValue, unit: 'GB', totalMB };
  }

  // Default to MB (rounded whole integer)
  return {
    value: Math.round(totalMB),
    unit: 'MB',
    totalMB,
  };
}

/**
 * Extract a unified plan information to be stored in the
 * database and used to generate variation code.
 * @param planInfo
 * @returns
 */
export function extractCleanPlanInfo(
  planInfo: DataPlanInfo,
): ExtractedPlanInfo {
  const payload: ExtractedPlanInfo = {
    rawName: planInfo.rawName,
  };

  if (planInfo.data) {
    const dataAllowanceSum = sumDataAllowances(planInfo.data);
    payload.dataAllowanceValue = dataAllowanceSum.value;
    payload.dataAllowanceUnit = dataAllowanceSum.unit;
  }

  if (planInfo.validity) {
    payload.validityUnit = planInfo.validity.unit;
    payload.validityValue = planInfo.validity.value;
  }

  if (planInfo.sms) {
    payload.smsAllowance = planInfo.sms[0].value;
  }

  if (planInfo.voice) {
    payload.voiceMinutes = planInfo.voice[0].value;
  }

  return payload;
}

/**
 * Extracts data allowance information from plan name
 * Handles multiple data allocations, night data, social data, etc.
 */
function extractDataAllowance(nameUpper: string): DataAllowance[] | undefined {
  const dataAllowances: DataAllowance[] = [];

  // matches "100GB", "10 MB", "1.5GB", "2.5 GB"
  const pattern =
    /(\d+(?:\.\d+)?)\s*(MB|GB|TB)\s*(?:\(?\s*(YOUTUBE|FACEBOOK|WHATSAPP|TIKTOK|INSTAGRAM|SNAPCHAT|TWITTER)\s*\)?)?/gi;

  let match: RegExpExecArray | null;
  while ((match = pattern.exec(nameUpper)) !== null) {
    const value = parseFloat(match[1]);
    const unit = match[2].toUpperCase() as 'MB' | 'GB' | 'TB';
    const totalMB = convertToMB(value, unit);
    const raw = match[0].trim();
    const appName = match[3] ? match[3].toUpperCase() : undefined;

    let type: DataAllowance['type'] = 'anytime';
    let apps: string[] | undefined;

    if (appName) {
      type = 'app-specific';
      apps = [appName];
    } else {
      // Build context (only for night/social detection)
      const contextBefore = nameUpper.substring(
        Math.max(0, match.index - 30),
        match.index,
      );
      const contextAfter = nameUpper.substring(
        match.index,
        Math.min(nameUpper.length, match.index + 50),
      );
      const context = contextBefore + contextAfter;

      if (/NIGHT|NOCHE|OFF[-\s]?PEAK|12\s*AM|1\s*AM/i.test(context)) {
        type = 'night';
      } else if (/SOCIAL|REDES\s+SOCIALES/i.test(context)) {
        type = 'social';
      }
    }

    dataAllowances.push({ value, unit, totalMB, raw, type, apps });
  }

  // Handle special cases like "UNLIMITED", "ILIMITADO", "UNLI"
  if (/\b(?:UNLIMITED|ILIMITADO|UNLI|ILLIMIT)\b/i.test(nameUpper)) {
    const unlimitedMatch = nameUpper.match(
      /\b(?:UNLIMITED|ILIMITADO|UNLI|ILLIMIT)\s*(?:DATA|INTERNET)?/i,
    );
    if (unlimitedMatch && dataAllowances.length === 0) {
      dataAllowances.push({
        value: Infinity,
        unit: 'GB',
        totalMB: Infinity,
        raw: unlimitedMatch[0].trim(),
        type: 'anytime',
      });
    }
  }

  return dataAllowances.length > 0 ? dataAllowances : undefined;
}

/**
 * Extracts voice minutes from plan name
 * Handles on-net, off-net, all-net, and international minutes
 */
function extractVoiceMinutes(nameUpper: string): VoiceMinutes[] | undefined {
  const voiceMinutes: VoiceMinutes[] = [];

  // Patterns for voice minutes
  const patterns = [
    // "100 MIN", "1.5 MINS", "100 MINUTES"
    /(\d+(?:\.\d+)?)\s*(?:MIN|MINS|MINUTES|MINUTOS)(?!\s*(?:DATA|INTERNET))/gi,
    // "100 mins to USA", "50 minutes calls"
    /(\d+(?:\.\d+)?)\s*(?:MIN|MINS|MINUTES|MINUTOS)\s+(?:TO|CALLS?|LLAMADAS?)/gi,
  ];

  const foundPositions = new Set<number>();

  for (const pattern of patterns) {
    let match;
    const regex = new RegExp(pattern);

    while ((match = regex.exec(nameUpper)) !== null) {
      const position = match.index;

      if (foundPositions.has(position)) continue;
      foundPositions.add(position);

      const value = parseFloat(match[1]);
      const raw = match[0].trim();

      // Determine voice type based on context
      const contextBefore = nameUpper.substring(
        Math.max(0, position - 40),
        position,
      );
      const contextAfter = nameUpper.substring(
        position,
        Math.min(nameUpper.length, position + 60),
      );
      const fullContext = contextBefore + contextAfter;

      let type: VoiceMinutes['type'] = 'allnet';
      let destination: string | undefined;

      // Check for on-net minutes
      if (
        /\b(?:ON[-\s]?NET|ONNET|SAME\s+NETWORK|INTRA|TIGO|CLARO|GLOBE|JAZZ)\b/i.test(
          fullContext,
        )
      ) {
        type = 'onnet';
      }
      // Check for off-net minutes
      else if (
        /\b(?:OFF[-\s]?NET|OFFNET|OTHER\s+NETWORK|ALL\s+NET|OTRAS\s+REDES)\b/i.test(
          fullContext,
        )
      ) {
        type = 'offnet';
      }
      // Check for all-net minutes
      else if (
        /\b(?:ALL[-\s]?NET|ALLNET|ANY\s+NET|TODO\s+DESTINO)\b/i.test(
          fullContext,
        )
      ) {
        type = 'allnet';
      }
      // Check for international minutes
      else if (
        /\b(?:USA|CANADA|UK|UAE|SAUDI|INTERNATIONAL|INTL)\b/i.test(fullContext)
      ) {
        type = 'international';
        destination = extractDestination(fullContext);
      }

      voiceMinutes.push({
        value,
        raw,
        type,
        destination,
      });
    }
  }

  // Handle unlimited voice
  if (
    /\b(?:UNLIMITED|ILIMITADO|UNLI)\s+(?:CALLS?|MIN|VOICE|LLAMADAS?)\b/i.test(
      nameUpper,
    )
  ) {
    const unlimitedMatch = nameUpper.match(
      /\b(?:UNLIMITED|ILIMITADO|UNLI)\s+(?:CALLS?|MIN|VOICE|LLAMADAS?)/i,
    );
    if (unlimitedMatch) {
      const contextAfter = nameUpper.substring(
        unlimitedMatch.index!,
        Math.min(nameUpper.length, unlimitedMatch.index! + 50),
      );
      let type: VoiceMinutes['type'] = 'allnet';

      if (/\b(?:ON[-\s]?NET|ONNET)\b/i.test(contextAfter)) {
        type = 'onnet';
      }

      voiceMinutes.push({
        value: Infinity,
        raw: unlimitedMatch[0].trim(),
        type,
      });
    }
  }

  return voiceMinutes.length > 0 ? voiceMinutes : undefined;
}

/**
 * Extracts SMS allowance from plan name
 */
function extractSmsAllowance(nameUpper: string): SmsAllowance[] | undefined {
  const smsAllowances: SmsAllowance[] = [];

  // Patterns for SMS
  const patterns = [
    // "100 SMS", "100 TEXTS", "100 MENSAJES"
    /(\d+)\s*(?:SMS|TEXTS?|MENSAJES?)/gi,
  ];

  const foundPositions = new Set<number>();

  for (const pattern of patterns) {
    let match;
    const regex = new RegExp(pattern);

    while ((match = regex.exec(nameUpper)) !== null) {
      const position = match.index;

      if (foundPositions.has(position)) continue;
      foundPositions.add(position);

      const value = parseInt(match[1], 10);
      const raw = match[0].trim();

      // Determine SMS type based on context
      const contextBefore = nameUpper.substring(
        Math.max(0, position - 40),
        position,
      );
      const contextAfter = nameUpper.substring(
        position,
        Math.min(nameUpper.length, position + 40),
      );
      const fullContext = contextBefore + contextAfter;

      let type: SmsAllowance['type'] = 'allnet';

      if (/\b(?:ON[-\s]?NET|ONNET)\b/i.test(fullContext)) {
        type = 'onnet';
      } else if (/\b(?:OFF[-\s]?NET|OFFNET)\b/i.test(fullContext)) {
        type = 'offnet';
      } else if (/\b(?:ALL[-\s]?NET|ALLNET)\b/i.test(fullContext)) {
        type = 'allnet';
      }

      smsAllowances.push({
        value,
        raw,
        type,
      });
    }
  }

  // Handle unlimited SMS
  if (
    /\b(?:UNLIMITED|ILIMITADO|UNLI)\s+(?:SMS|TEXTS?|MENSAJES?)\b/i.test(
      nameUpper,
    )
  ) {
    const unlimitedMatch = nameUpper.match(
      /\b(?:UNLIMITED|ILIMITADO|UNLI)\s+(?:SMS|TEXTS?|MENSAJES?)/i,
    );
    if (unlimitedMatch) {
      smsAllowances.push({
        value: Infinity,
        raw: unlimitedMatch[0].trim(),
        type: 'allnet',
      });
    }
  }

  return smsAllowances.length > 0 ? smsAllowances : undefined;
}

/**
 * Extracts validity information from plan name
 */
function extractValidity(nameUpper: string): ValidityInfo | undefined {
  // Pattern for explicit validity with various formats
  const patterns = [
    // "FOR 7 DAYS", "7 DAYS", "VALID FOR 30 DAYS", "7 HARI", "30 HR", "24 HOURS", "2-Day", "3 NIGHTS"
    /(?:FOR|VALID\s+FOR|VALIDITY:?|VIGENCIA:?)?\s*(\d+)[-\s]*(DAY|DAYS|NIGHT|NIGHTS|HOUR|HOURS|WEEK|WEEKS|MONTH|MONTHS|YEAR|YEARS|HARI|HR|DIAS?|SEMANAS?|MESES?|AÑOS?|J|JOURS?)\b/i,
  ];

  for (const pattern of patterns) {
    const match = nameUpper.match(pattern);
    if (match) {
      let value = parseInt(match[1], 10);
      let unit: ValidityUnit = match[2].toLowerCase() as ValidityUnit;

      // Normalize unit names from different languages
      if (/^dia/i.test(unit)) unit = 'day';
      if (/^nights?$/i.test(unit)) {
        value = isNaN(value) ? 1 : value;
        unit = 'day';
      }
      if (/^semana/i.test(unit)) unit = 'week';
      if (/^mes/i.test(unit)) unit = 'month';
      if (/^a[ñn]o/i.test(unit)) unit = 'year';
      if (/^(hr|hari)$/i.test(unit)) unit = 'day';
      if (/^hours?$/i.test(unit)) {
        if (value < 24) {
          unit = 'hour'; // Keep as hours if less than a full day
        } else {
          // Convert 24h or more into days
          value = Math.round(value / 24);
          unit = 'day';
        }
      }
      if (/^j$/i.test(unit)) unit = 'day'; // French "j" for jour
      if (/^jours?$/i.test(unit)) unit = 'day'; // French "jour(s)"

      // General fallback to strip trailing 's' if any other plural unit slips through
      if (unit.endsWith('s')) {
        unit = unit.slice(0, -1) as ValidityUnit;
      }

      let normalizedUnit = unit as ValidityUnit;
      const totalDays = calculateTotalDays(value, normalizedUnit);

      if (totalDays >= 30 && totalDays % 30 === 0 && normalizedUnit === 'day') {
        value = totalDays / 30;
        normalizedUnit = 'month';
      }

      const res = {
        value,
        unit: normalizedUnit,
        totalDays,
        raw: match[0].trim(),
      };

      console.log(res);

      return res;
    }
  }

  // Try to match implicit validity: "Monthly", "Weekly", "Daily", "Yearly"
  const implicitPattern =
    /\b(DAILY|WEEKLY|MONTHLY|YEARLY|DIARIO|SEMANAL|MENSUAL|ANUAL)\b/i;
  const implicitMatch = nameUpper.match(implicitPattern);

  if (implicitMatch) {
    const matched = implicitMatch[1].toLowerCase();
    const unitMap: Record<
      string,
      { value: number; unit: ValidityInfo['unit'] }
    > = {
      daily: { value: 1, unit: 'day' },
      weekly: { value: 1, unit: 'week' },
      monthly: { value: 1, unit: 'month' },
      yearly: { value: 1, unit: 'year' },
      diario: { value: 1, unit: 'day' },
      semanal: { value: 1, unit: 'week' },
      mensual: { value: 1, unit: 'month' },
      anual: { value: 1, unit: 'year' },
    };

    const mapping = unitMap[matched];
    if (mapping) {
      const totalDays = calculateTotalDays(mapping.value, mapping.unit);

      return {
        value: mapping.value,
        unit: mapping.unit,
        totalDays,
        raw: implicitMatch[0].trim(),
      };
    }
  }

  return undefined;
}

/**
 * Helper function to calculate total days from validity value and unit
 */
function calculateTotalDays(value: number, unit: string): number {
  const unitMap: Record<string, number> = {
    day: 1,
    week: 7,
    month: 30,
    year: 365,
  };

  const normalizedUnit = unit.toLowerCase().replace(/s$/, '');
  const multiplier =
    unitMap[normalizedUnit] || unitMap[unit.toLowerCase()] || 0;

  return value * multiplier;
}

/**
 * Helper function to convert data units to MB
 */
function convertToMB(value: number, unit: 'MB' | 'GB' | 'TB'): number {
  const conversionMap: Record<string, number> = {
    MB: 1,
    GB: 1024,
    TB: 1024 * 1024,
  };

  return value * (conversionMap[unit] || 1);
}

/**
 * Helper function to extract app names from context
 */
function extractApps(context: string): string[] {
  const apps: string[] = [];
  const appPatterns = [
    'YOUTUBE',
    'YT',
    'FACEBOOK',
    'FB',
    'WHATSAPP',
    'WA',
    'INSTAGRAM',
    'IG',
    'TIKTOK',
    'SNAPCHAT',
    'TWITTER',
    'X',
    'TELEGRAM',
    'NETFLIX',
    'SPOTIFY',
    'PUBG',
    'ML',
    'MOBILE LEGENDS',
    'FREE FIRE',
    'KUMU',
  ];

  for (const app of appPatterns) {
    if (new RegExp(`\\b${app}\\b`, 'i').test(context)) {
      // Normalize app names
      let normalizedApp = app;
      if (app === 'YT') normalizedApp = 'YouTube';
      if (app === 'FB') normalizedApp = 'Facebook';
      if (app === 'WA') normalizedApp = 'WhatsApp';
      if (app === 'IG') normalizedApp = 'Instagram';
      if (app === 'X') normalizedApp = 'Twitter';
      if (app === 'ML') normalizedApp = 'Mobile Legends';

      if (!apps.includes(normalizedApp)) {
        apps.push(normalizedApp);
      }
    }
  }

  return apps;
}

/**
 * Helper function to extract destination country from context
 */
function extractDestination(context: string): string | undefined {
  const destinations = [
    'USA',
    'CANADA',
    'UK',
    'UAE',
    'SAUDI',
    'SAUDI ARABIA',
    'CHINA',
    'AUSTRALIA',
    'MALAYSIA',
    'THAILAND',
    'INDONESIA',
    'FRANCE',
    'GERMANY',
    'SPAIN',
    'ITALY',
    'MEXICO',
  ];

  for (const dest of destinations) {
    if (new RegExp(`\\b${dest}\\b`, 'i').test(context)) {
      return dest;
    }
  }

  return undefined;
}
