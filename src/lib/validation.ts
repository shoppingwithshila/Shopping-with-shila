import { LIMITS } from '../types/store';

export function slugify(value: string, maxLen: number = LIMITS.slugMax): string {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (cleaned || 'item').slice(0, maxLen);
}

export function formatBdt(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Check price on Daraz';
  }
  return `৳${Math.round(amount).toLocaleString('en-BD')}`;
}

export function calcDiscountPercent(originalPrice: number, discountedPrice: number): number {
  if (
    !Number.isFinite(originalPrice) ||
    !Number.isFinite(discountedPrice) ||
    originalPrice <= 0 ||
    discountedPrice <= 0 ||
    discountedPrice >= originalPrice
  ) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)));
}

export function safeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function safeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/')) return trimmed;
  return safeHttpsUrl(trimmed);
}

export function safeNavTarget(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return trimmed;
  }
  return safeHttpsUrl(trimmed);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return (
    trimmed.length >= 5 &&
    trimmed.length <= LIMITS.emailMax &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed)
  );
}

export function isLikelyDarazUrl(url: string): boolean {
  const safe = safeHttpsUrl(url);
  if (!safe) return false;
  try {
    const host = new URL(safe).hostname.toLowerCase();
    return (
      host.includes('daraz.com.bd') ||
      host.includes('click.daraz.com.bd') ||
      host.includes('s.daraz.com.bd') ||
      host.includes('c.daraz.com.bd') ||
      host.includes('daraz.')
    );
  } catch {
    return false;
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clampStringList(
  lines: string[],
  maxItems: number,
  maxLen: number
): string[] {
  return lines
    .map((line) => line.trim().slice(0, maxLen))
    .filter((line) => line.length > 0)
    .slice(0, maxItems);
}

export function makeSafeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
