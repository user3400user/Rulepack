import { describe, it, expect } from 'vitest';
import { withUtm, UTM } from './utm';

describe('withUtm', () => {
  it('appends UTM params to an absolute URL', () => {
    const result = withUtm('https://rulepack.io/review', {
      source: 'twitter',
      medium: 'social',
      campaign: 'launch_week',
    });
    expect(result).toContain('utm_source=twitter');
    expect(result).toContain('utm_medium=social');
    expect(result).toContain('utm_campaign=launch_week');
  });

  it('works on a relative path', () => {
    const result = withUtm('/review', { source: 'email', medium: 'tx' });
    expect(result).toMatch(/^https:\/\/rulepack\.io\/review\?/);
  });

  it('omits missing optional params', () => {
    const result = withUtm('/review', { source: 's', medium: 'm' });
    expect(result).not.toMatch(/utm_campaign=/);
    expect(result).not.toMatch(/utm_content=/);
  });
});

describe('UTM helpers', () => {
  it('newsletter helper produces campaign-scoped utms', () => {
    const u = UTM.newsletter('issue_5');
    expect(u.source).toBe('newsletter');
    expect(u.medium).toBe('email');
    expect(u.campaign).toBe('issue_5');
  });

  it('video helper carries content id', () => {
    const u = UTM.video('youtube_shorts', 'abc123');
    expect(u.source).toBe('youtube_shorts');
    expect(u.content).toBe('abc123');
  });
});
