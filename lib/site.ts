const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (process.env.SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(
  /\/+$/,
  "",
);

export const absolute = (path: string) => `${SITE_URL}${path}`;
