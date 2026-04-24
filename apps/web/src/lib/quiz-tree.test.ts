import { describe, it, expect } from 'vitest';
import { recommend, QUIZ_QUESTIONS, ARCHETYPES, archetypeShareText } from './quiz-tree';

describe('quiz-tree', () => {
  it('has exactly 5 questions', () => {
    expect(QUIZ_QUESTIONS).toHaveLength(5);
  });

  it('every question has unique id + non-empty options', () => {
    const ids = new Set<string>();
    for (const q of QUIZ_QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.options.length).toBeGreaterThan(1);
      for (const opt of q.options) {
        expect(opt.value.length).toBeGreaterThan(0);
        expect(opt.label.length).toBeGreaterThan(0);
        expect(opt.hotkey.length).toBe(1);
      }
    }
  });

  describe('recommend()', () => {
    it('security pain → Security Baseline Kit', () => {
      const rec = recommend({ pain: 'security', stack: 'typescript' });
      expect(rec.tags).toContain('kit:security-baseline');
      expect(rec.primary_cta?.href).toContain('security-baseline');
    });

    it('beginner (less-than-a-week experience) → free review first', () => {
      const rec = recommend({ experience: 'less_week', pain: 'config' });
      expect(rec.tags).toContain('review-first');
      expect(rec.primary_cta?.href).toBe('/review');
    });

    it('starting pain → free review first', () => {
      const rec = recommend({ pain: 'starting', experience: 'months' });
      expect(rec.primary_cta?.href).toBe('/review');
    });

    it('slow pain → model-router tagged', () => {
      const rec = recommend({ pain: 'slow' });
      expect(rec.tags).toContain('performance');
    });

    it('solo team with config pain → Founder OS', () => {
      const rec = recommend({ pain: 'config', team: 'solo', experience: 'months' });
      expect(rec.tags).toContain('founders-os');
      expect(rec.primary_cta?.href).toContain('founders-os');
    });

    it('empty answers → default review-first recommendation', () => {
      const rec = recommend({});
      expect(rec.tags).toContain('default');
      expect(rec.primary_cta?.href).toBe('/review');
    });

    it('always returns a non-empty title + reason', () => {
      const cases = [
        {},
        { pain: 'security' },
        { pain: 'bugs' },
        { experience: 'long', team: 'large' },
      ] as const;
      for (const c of cases) {
        const rec = recommend(c);
        expect(rec.title.length).toBeGreaterThan(5);
        expect(rec.reason.length).toBeGreaterThan(20);
      }
    });
  });

  describe('archetypes', () => {
    it('exposes exactly 6 archetypes', () => {
      expect(Object.keys(ARCHETYPES)).toHaveLength(6);
    });

    it('every archetype has title, tagline, description, accent', () => {
      for (const a of Object.values(ARCHETYPES)) {
        expect(a.title.length).toBeGreaterThan(3);
        expect(a.tagline.length).toBeGreaterThan(5);
        expect(a.description.length).toBeGreaterThan(20);
        expect(['orange', 'red', 'blue', 'green', 'purple', 'zinc']).toContain(a.accent);
      }
    });

    it('security pain → safety_first archetype', () => {
      expect(recommend({ pain: 'security' }).archetype.id).toBe('safety_first');
    });

    it('slow pain → performance_hunter archetype', () => {
      expect(recommend({ pain: 'slow' }).archetype.id).toBe('performance_hunter');
    });

    it('large team → team_scaler archetype', () => {
      expect(recommend({ team: 'large' }).archetype.id).toBe('team_scaler');
      expect(recommend({ team: 'mid' }).archetype.id).toBe('team_scaler');
    });

    it('beginner (less_week experience) → beginner_builder archetype', () => {
      expect(recommend({ experience: 'less_week' }).archetype.id).toBe('beginner_builder');
    });

    it('starting pain → beginner_builder archetype', () => {
      expect(recommend({ pain: 'starting', experience: 'months' }).archetype.id).toBe('beginner_builder');
    });

    it('solo team without strong pain signal → solo_hacker archetype', () => {
      expect(recommend({ team: 'solo', pain: 'bugs', experience: 'months' }).archetype.id).toBe('solo_hacker');
    });

    it('empty answers → pragmatist (default) archetype', () => {
      expect(recommend({}).archetype.id).toBe('pragmatist');
    });

    it('tags include archetype:<id> for every recommendation', () => {
      for (const answers of [{}, { pain: 'security' }, { team: 'large' }] as const) {
        const rec = recommend(answers);
        expect(rec.tags.some((t) => t.startsWith('archetype:'))).toBe(true);
        expect(rec.tags).toContain(`archetype:${rec.archetype.id}`);
      }
    });
  });

  describe('archetypeShareText', () => {
    it('includes title, tagline, and site url', () => {
      const text = archetypeShareText(ARCHETYPES.safety_first);
      expect(text).toContain('Safety-First Engineer');
      expect(text).toContain(ARCHETYPES.safety_first.tagline);
      expect(text).toContain('https://rulepack.io/quiz');
    });

    it('respects custom siteUrl', () => {
      const text = archetypeShareText(ARCHETYPES.solo_hacker, 'https://preview.rulepack.io');
      expect(text).toContain('https://preview.rulepack.io/quiz');
    });
  });
});
