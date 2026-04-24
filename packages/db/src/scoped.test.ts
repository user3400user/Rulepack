import { describe, it, expect, vi } from 'vitest';
import { scoped } from './scoped.js';

const VALID_BRAND_ID = '11111111-1111-1111-1111-111111111111';

function mockClient() {
  const filters: Array<{ col: string; val: unknown }> = [];
  const payloads: unknown[] = [];

  const builder = {
    eq: vi.fn((col: string, val: unknown) => {
      filters.push({ col, val });
      return builder;
    }),
  };

  const from = vi.fn(() => ({
    select: vi.fn(() => builder),
    insert: vi.fn((values: unknown) => {
      payloads.push(values);
      return builder;
    }),
    update: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    upsert: vi.fn((values: unknown) => {
      payloads.push(values);
      return builder;
    }),
  }));

  return {
    client: { from } as unknown as Parameters<typeof scoped>[0],
    filters,
    payloads,
  };
}

describe('scoped()', () => {
  it('rejects invalid brandId', () => {
    const { client } = mockClient();
    expect(() => scoped(client, '')).toThrow(/invalid brandId/);
    expect(() => scoped(client, 'not-a-uuid')).toThrow(/invalid brandId/);
  });

  it('injects brand_id filter on select', () => {
    const { client, filters } = mockClient();
    const db = scoped(client, VALID_BRAND_ID);
    const query = db.from('reviews').select();
    expect(query).toBeDefined();
    expect(filters).toContainEqual({ col: 'brand_id', val: VALID_BRAND_ID });
  });

  it('injects brand_id on insert', () => {
    const { client, payloads } = mockClient();
    const db = scoped(client, VALID_BRAND_ID);
    db.from('reviews').insert({ source_type: 'github', source_ref: 'user/repo' });
    expect(payloads[0]).toMatchObject({
      source_type: 'github',
      brand_id: VALID_BRAND_ID,
    });
  });

  it('injects brand_id on insert for array payloads', () => {
    const { client, payloads } = mockClient();
    const db = scoped(client, VALID_BRAND_ID);
    db.from('findings').insert([
      { check_id: 'SEC-01', title: 'a' },
      { check_id: 'SEC-02', title: 'b' },
    ]);
    expect(payloads[0]).toEqual([
      { check_id: 'SEC-01', title: 'a', brand_id: VALID_BRAND_ID },
      { check_id: 'SEC-02', title: 'b', brand_id: VALID_BRAND_ID },
    ]);
  });

  it('passes through for tables without brand_id', () => {
    const { client, filters } = mockClient();
    const db = scoped(client, VALID_BRAND_ID);
    db.from('rate_limits' as never).select();
    expect(filters.every((f) => f.col !== 'brand_id')).toBe(true);
  });
});
