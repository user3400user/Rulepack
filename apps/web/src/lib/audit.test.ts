import { describe, it, expect, vi } from 'vitest';
import { audit } from './audit';

// We can't actually hit supabase without env, so this test checks the audit function
// is resilient to missing env vars and never throws.
describe('audit', () => {
  it('swallows errors silently', async () => {
    // Without SUPABASE_URL etc, createServiceClient will throw. The audit function
    // must catch that and not propagate.
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(
      audit({
        brandId: '11111111-1111-1111-1111-111111111111',
        actorType: 'system',
        action: 'test',
        targetType: 'test',
      }),
    ).resolves.toBeUndefined();
    errSpy.mockRestore();
  });
});
