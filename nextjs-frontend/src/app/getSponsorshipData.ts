// Pure types and utility functions — safe for Client and Server Components.
// Fetch functions (server-only, require Redis) live in ./helpers/getSponsorshipData.ts

export interface SponsorshipTier {
  _id: string;
  name: string;
  slug: { current: string };
  price: number;
  order: number;
  featured: boolean;
  description?: string;
  benefits: Array<{ benefit: string; highlighted: boolean }>;
  color?: { hex: string };
  active: boolean;
}

export interface ConferenceEvent {
  _id: string;
  title: string;
  slug: { current: string };
  date: string;
  location: string;
  image?: { asset: { url: string } };
}

// Alias used by legacy components
export type DetailedConferenceEvent = ConferenceEvent & {
  isTechnologyRelated?: boolean;
};

export function generateRegistrationId(): string {
  const timestamp = Date.now().toString(36);
  const microseconds = (performance.now() % 1000).toFixed(3).replace('.', '');
  const randomStr1 = Math.random().toString(36).substring(2, 8);
  const randomStr2 = Math.random().toString(36).substring(2, 6);
  return `SPR-${timestamp}${microseconds}-${randomStr1}${randomStr2}`.toUpperCase();
}

export function generateInvoiceNumber(): string {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 6);
  return `INV-${timestamp}-${randomStr}`.toUpperCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
