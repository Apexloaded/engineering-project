import { Prisma, User } from '@/generated/prisma/client';
import * as crypto from 'crypto';

export function generateRandomId(length = 10): string {
  const alphabet = '1234567890abcdef';
  let result = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += alphabet[bytes[i] % alphabet.length];
  }
  return result;
}

export const getProtocol = (url: string) => {
  return `https://${url}`;
};

export const isEmptyObject = (obj: Record<string, unknown>): boolean =>
  obj && Object.keys(obj).length === 0 && obj.constructor === Object;

export function msToSeconds(ms: string | number): number {
  if (typeof ms === 'string') {
    const match = ms.match(/^(\d+)(s|m|h|d)$/);
    if (!match) {
      throw new Error('Invalid time format');
    }
    const value = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        throw new Error('Invalid time unit');
    }
  } else if (typeof ms === 'number') {
    return Math.floor(ms / 1000);
  } else {
    throw new Error('Invalid input type');
  }
}

export function getFlagEmoji(countryCode: string): string {
  return countryCode
    .toUpperCase()
    .split('')
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join('');
}

export const getFullName = (user?: Partial<User>) => {
  if (!user) return '';

  return [user.firstName, user.lastName].filter(Boolean).join(' ');
};

export const hashValue = (value: string): string => {
  return crypto.createHash('sha256').update(value).digest('hex');
};

export function generateExternalRef(prefix = 'REF', separator = '-'): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const length = 8;
  const bytes = crypto.randomBytes(length);
  let randomPart = '';
  for (let i = 0; i < length; i++) {
    randomPart += alphabet[bytes[i] % alphabet.length];
  }
  return [prefix, datePart, randomPart].join(separator);
}
