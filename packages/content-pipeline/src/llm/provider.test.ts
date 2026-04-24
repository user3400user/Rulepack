import { describe, it, expect } from 'vitest';
import { selectTier, estimateCost, MODEL_PRICING_USD_PER_M_TOKENS } from './provider.js';

describe('selectTier', () => {
  it('maps inventory to haiku', () => {
    expect(selectTier('inventory')).toBe('haiku');
  });
  it('maps rubric_check to sonnet', () => {
    expect(selectTier('rubric_check')).toBe('sonnet');
  });
  it('maps ranking to opus', () => {
    expect(selectTier('ranking')).toBe('opus');
  });
  it('maps anonymization to haiku', () => {
    expect(selectTier('anonymization')).toBe('haiku');
  });
  it('maps content_script to sonnet', () => {
    expect(selectTier('content_script')).toBe('sonnet');
  });
});

describe('estimateCost', () => {
  it('computes input + output cost at sonnet rate', () => {
    const cost = estimateCost('sonnet', {
      input_tokens: 1_000_000,
      output_tokens: 0,
    });
    expect(cost).toBeCloseTo(3, 2);
  });

  it('includes cache read pricing', () => {
    const sonnetPricing = MODEL_PRICING_USD_PER_M_TOKENS.sonnet;
    expect(sonnetPricing.cache_read).toBeLessThan(sonnetPricing.input);
    expect(sonnetPricing.cache_write).toBeGreaterThan(sonnetPricing.input);
  });

  it('produces cheaper cost when using cache', () => {
    const noCache = estimateCost('sonnet', { input_tokens: 100_000, output_tokens: 0 });
    const withCache = estimateCost('sonnet', {
      input_tokens: 10_000,
      output_tokens: 0,
      cache_read_tokens: 90_000,
    });
    expect(withCache).toBeLessThan(noCache);
  });

  it('haiku is ~5x cheaper than sonnet at equal tokens', () => {
    const haikuCost = estimateCost('haiku', { input_tokens: 1_000_000, output_tokens: 0 });
    const sonnetCost = estimateCost('sonnet', { input_tokens: 1_000_000, output_tokens: 0 });
    expect(sonnetCost / haikuCost).toBeGreaterThan(2); // conservative floor
  });
});
