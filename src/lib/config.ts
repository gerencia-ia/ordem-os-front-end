export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

function resolverWsCableUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL.replace(/\/$/, '');
  }

  try {
    const origin = new URL(API_BASE_URL).origin;
    return `${origin.replace(/^http/, 'ws')}/cable`;
  } catch {
    return 'ws://localhost:4000/cable';
  }
}

export const WS_CABLE_URL = resolverWsCableUrl();
