import { describe, it, expect } from 'vitest';
import { slugify } from './slug';

describe('slugify', () => {
  it('lowercases + hyphenates', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });

  it('strips accents', () => {
    expect(slugify('café')).toBe('cafe');
    expect(slugify('über coffee')).toBe('uber-coffee');
  });

  it('strips special characters', () => {
    expect(slugify("it's a test!")).toBe('its-a-test');
  });

  it('collapses repeated hyphens', () => {
    expect(slugify('multi   space  with  --  dashes')).toBe('multi-space-with-dashes');
  });

  it('trims leading/trailing hyphens', () => {
    expect(slugify('  - hello - ')).toBe('hello');
  });

  it('respects max length', () => {
    const long = 'a'.repeat(200);
    expect(slugify(long, 50).length).toBe(50);
  });

  it('handles unicode symbols gracefully', () => {
    expect(slugify('AI ⚡️ tool 🚀')).toBe('ai-tool');
  });
});
