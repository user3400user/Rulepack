import { z } from 'zod';
import { API_BASE_URL } from './config.js';

const LicenseVerifyResponseSchema = z.object({
  valid: z.boolean(),
  kit_slug: z.string().optional(),
  kit_name: z.string().optional(),
  tarball_url: z.string().url().optional(),
  tarball_sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  version: z.string().optional(),
  reason: z.string().optional(),
});

export type LicenseVerifyResponse = z.infer<typeof LicenseVerifyResponseSchema>;

export async function verifyLicense(kitSlug: string, licenseKey: string): Promise<LicenseVerifyResponse> {
  const response = await fetch(`${API_BASE_URL}/licenses/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kit_slug: kitSlug, license_key: licenseKey }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `License verification failed: HTTP ${response.status}`);
  }

  return LicenseVerifyResponseSchema.parse(await response.json());
}

export function formatLicenseKey(raw: string): string {
  return raw.trim().replace(/\s+/g, '').toUpperCase();
}
