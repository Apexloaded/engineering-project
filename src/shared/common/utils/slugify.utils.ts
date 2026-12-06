/**
 * Options for customizing slug generation
 */
export interface SlugifyOptions {
  /** Character to use as separator (default: '-') */
  separator?: string;

  /** Convert to lowercase (default: true) */
  lowercase?: boolean;

  /** Strict mode - only alphanumeric and separator (default: false) */
  strict?: boolean;

  /** Trim whitespace from input (default: true) */
  trim?: boolean;

  /** Maximum length of the generated slug */
  maxLength?: number;

  /** Custom character replacements */
  replacements?: Record<string, string>;
}

/**
 * Converts a string into a URL-friendly slug
 *
 * @param text - The text to convert into a slug
 * @param options - Optional configuration for slug generation
 * @returns A URL-friendly slug string
 *
 * @example
 * slugify("Hello World!") // "hello-world"
 * slugify("TypeScript & JavaScript") // "typescript-and-javascript"
 * slugify("  Multiple   Spaces  ") // "multiple-spaces"
 */
export function slugify(text: string, options: SlugifyOptions = {}): string {
  const {
    separator = '-',
    lowercase = true,
    strict = false,
    trim = true,
    maxLength,
    replacements = {},
  } = options;

  let slug = text;

  // Trim whitespace if enabled
  if (trim) {
    slug = slug.trim();
  }

  // Apply custom replacements first
  Object.entries(replacements).forEach(([search, replace]) => {
    slug = slug.replace(new RegExp(search, 'g'), replace);
  });

  // Common symbol replacements
  const symbolMap: Record<string, string> = {
    '&': 'and',
    '@': 'at',
    '#': 'hash',
    '%': 'percent',
    '+': 'plus',
    '=': 'equals',
    '<': 'less-than',
    '>': 'greater-than',
    '|': 'or',
    '©': 'copyright',
    '®': 'registered',
    '™': 'trademark',
    '°': 'degree',
    '€': 'euro',
    '£': 'pound',
    '¥': 'yen',
    $: 'dollar',
  };

  // Replace common symbols
  Object.entries(symbolMap).forEach(([symbol, word]) => {
    slug = slug.replace(new RegExp(`\\${symbol}`, 'g'), ` ${word} `);
  });

  // Normalize unicode characters (convert accented chars to ASCII)
  slug = slug.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Convert to lowercase if enabled
  if (lowercase) {
    slug = slug.toLowerCase();
  }

  if (strict) {
    // Strict mode: only keep alphanumeric and separator
    slug = slug.replace(new RegExp(`[^a-z0-9${separator}]`, 'gi'), separator);
  } else {
    // Replace special characters and spaces with separator
    slug = slug.replace(/[^\w\s-]/g, separator);
    slug = slug.replace(/[\s_]+/g, separator);
  }

  // Remove duplicate separators
  slug = slug.replace(new RegExp(`${separator}+`, 'g'), separator);

  // Remove leading and trailing separators
  slug = slug.replace(new RegExp(`^${separator}+|${separator}+$`, 'g'), '');

  // Apply max length if specified
  if (maxLength && slug.length > maxLength) {
    slug = slug.substring(0, maxLength);
    // Remove trailing separator after truncation
    slug = slug.replace(new RegExp(`${separator}+$`), '');
  }

  return slug;
}

