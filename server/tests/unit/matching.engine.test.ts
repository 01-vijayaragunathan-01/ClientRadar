// ─── Matching engine ──────────────────────────────────────────────────────────
// The scoring engine is the core of ClientRadar and the one piece that must be
// deterministic: the product's claim is that the same inputs always produce the
// same explainable number. These tests hold that claim to account.
//
// Covered here: the normal path, the boundary cases the brief calls out
// (exact budget, exact radius), and the degenerate inputs that could produce
// NaN or an out-of-range score.

import { describe, expect, it } from 'vitest';
import {
  COMPETITION_SWING,
  WEIGHTS,
  calculateMatch,
  haversineKm,
} from '../../src/services/matching/matching.engine';
import { analysePresence } from '../../src/services/analysis/presence.service';
import { CHENNAI, kmNorthOf, makeBusiness, makeMarket, makeProvider } from '../fixtures';

/** Runs a business through the real analysis step, as production does. */
function score(
  business = makeBusiness(),
  provider = makeProvider(),
  market = makeMarket()
) {
  return calculateMatch(business, analysePresence(business), provider, market);
}

describe('weights', () => {
  it('sum to exactly 1, so a perfect business scores 100 before adjustment', () => {
    const total = Object.values(WEIGHTS).reduce((sum, w) => sum + w, 0);
    expect(total).toBeCloseTo(1, 10);
  });
});

describe('normal path', () => {
  it('scores a restaurant with no website highly for a web developer', () => {
    const result = score();

    expect(result.score).toBeGreaterThan(70);
    expect(result.industryFit).toBe(100);
    expect(result.detectedNeeds).toContain('website');
    expect(result.matchedServices).toContain('website_dev');
  });

  it('explains itself: every result carries human-readable reasons', () => {
    const result = score();

    expect(result.reasons.length).toBeGreaterThan(0);
    expect(result.reasons.join(' ')).toContain('No official website detected');
  });

  it('is deterministic — identical inputs produce an identical score', () => {
    const business = makeBusiness({ sourceUpdatedAt: new Date('2026-01-01') });
    const a = score(business);
    const b = score(business);

    expect(a.score).toBe(b.score);
    expect(a).toEqual(b);
  });

  it('never lets a language model influence the number: scoring is pure arithmetic', () => {
    // Re-scoring with the same inputs after mutating unrelated fields must not
    // change the result, which is what "no hidden state" means in practice.
    const business = makeBusiness({ name: 'Renamed', sourceUpdatedAt: new Date('2026-01-01') });
    const first = score(business);
    business.rawTags = { ...business.rawTags, irrelevant: 'value' };

    expect(score(business).score).toBe(first.score);
  });
});

describe('industry fit', () => {
  it('awards 100 when the category is a stated target industry', () => {
    expect(score().industryFit).toBe(100);
  });

  it('awards 25 when the category is not targeted', () => {
    const result = score(makeBusiness({ category: 'gym' }), makeProvider());
    expect(result.industryFit).toBe(25);
  });

  it('awards a neutral 60 when the provider named no industries at all', () => {
    const result = score(makeBusiness(), makeProvider({ targetIndustries: [] }));
    expect(result.industryFit).toBe(60);
  });
});

describe('budget fit — boundaries', () => {
  // A restaurant's typicalProjectValue is 40000 in the category registry.
  it('treats an estimate exactly at the minimum as a full match', () => {
    const result = score(makeBusiness(), makeProvider({ budgetMin: 40000, budgetMax: 90000 }));
    expect(result.budgetFit).toBe(100);
  });

  it('treats an estimate exactly at the maximum as a full match', () => {
    const result = score(makeBusiness(), makeProvider({ budgetMin: 10000, budgetMax: 40000 }));
    expect(result.budgetFit).toBe(100);
  });

  it('reduces the score once the estimate falls outside the range', () => {
    const result = score(makeBusiness(), makeProvider({ budgetMin: 50000, budgetMax: 60000 }));
    expect(result.budgetFit).toBeLessThan(100);
    expect(result.budgetFit).toBeGreaterThanOrEqual(0);
  });

  it('awards a neutral 60 when no budget was given', () => {
    const result = score(makeBusiness(), makeProvider({ budgetMin: 0, budgetMax: 0 }));
    expect(result.budgetFit).toBe(60);
  });
});

describe('location fit — boundaries', () => {
  it('awards 100 at zero distance', () => {
    expect(score().locationFit).toBe(100);
  });

  it('awards 70 exactly at the radius edge', () => {
    const business = makeBusiness({ latitude: kmNorthOf(CHENNAI.latitude, 25) });
    const result = score(business, makeProvider({ radiusKm: 25 }));

    // 100 - (25/25)*30 = 70, allowing a little slack for great-circle rounding.
    expect(result.locationFit).toBeGreaterThan(69);
    expect(result.locationFit).toBeLessThanOrEqual(71);
  });

  it('decays beyond the radius rather than dropping to zero', () => {
    const business = makeBusiness({ latitude: kmNorthOf(CHENNAI.latitude, 27) });
    const result = score(business, makeProvider({ radiusKm: 25 }));

    expect(result.locationFit).toBeLessThan(70);
    expect(result.locationFit).toBeGreaterThan(0);
  });

  it('awards 100 to a remote-friendly provider with radius 0', () => {
    const business = makeBusiness({ latitude: kmNorthOf(CHENNAI.latitude, 500) });
    expect(score(business, makeProvider({ radiusKm: 0 })).locationFit).toBe(100);
  });

  it('gives a neutral 70 when the business has no coordinates, e.g. a creator', () => {
    const business = makeBusiness({ latitude: null, longitude: null });
    const result = score(business);

    expect(result.locationFit).toBe(70);
    expect(result.distanceKm).toBe(0);
  });
});

describe('service gap fit', () => {
  it('scores 0 when the provider sells nothing the business needs', () => {
    // `uniforms` only closes the staff-presentation gap, which is scoped to
    // categories with client-facing staff — restaurants are not among them.
    // (An earlier version of this test used `drone`, which was wrong: drone
    // work sells against the "no business photography" gap, so it legitimately
    // scored 38.9. The application was right and the test was not.)
    const provider = makeProvider({ services: ['uniforms'] });
    const result = score(makeBusiness(), provider);

    expect(result.serviceGapFit).toBe(0);
    expect(result.matchedServices).toEqual([]);
  });

  it('scores higher for a business with more sellable gaps', () => {
    const bare = makeBusiness();
    const equipped = makeBusiness({
      website: 'https://example.com',
      openingHours: 'Mo-Su 09:00-22:00',
      rawTags: { image: 'https://example.com/photo.jpg', delivery: 'yes' },
    });

    expect(score(bare).serviceGapFit).toBeGreaterThan(score(equipped).serviceGapFit);
  });
});

describe('competition', () => {
  it('rates an area where few businesses are online as low competition', () => {
    const result = score(makeBusiness(), makeProvider(), makeMarket({ withWebsiteInArea: 5 }));
    expect(result.competitionLevel).toBe('low');
  });

  it('rates a saturated area as high competition', () => {
    const result = score(makeBusiness(), makeProvider(), makeMarket({ withWebsiteInArea: 80 }));
    expect(result.competitionLevel).toBe('high');
  });

  it('moves the final score by no more than the documented swing', () => {
    const business = makeBusiness({ sourceUpdatedAt: new Date('2026-01-01') });

    const lowCompetition = score(business, makeProvider(), makeMarket({ withWebsiteInArea: 0 }));
    const highCompetition = score(business, makeProvider(), makeMarket({ withWebsiteInArea: 100 }));

    const spread = lowCompetition.score - highCompetition.score;

    expect(spread).toBeGreaterThan(0);
    expect(spread).toBeLessThanOrEqual(COMPETITION_SWING * 2 + 0.2);
  });
});

describe('degenerate inputs never corrupt the score', () => {
  it('produces a finite score between 0 and 100 for an empty market', () => {
    const result = score(makeBusiness(), makeProvider(), makeMarket({ totalInArea: 0, withWebsiteInArea: 0 }));

    expect(Number.isFinite(result.score)).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('never produces NaN when the provider has no services or industries', () => {
    const result = score(
      makeBusiness(),
      makeProvider({ services: [], targetIndustries: [], budgetMin: 0, budgetMax: 0 })
    );

    for (const value of [
      result.score,
      result.industryFit,
      result.serviceGapFit,
      result.locationFit,
      result.budgetFit,
      result.opportunitySize,
      result.freshness,
      result.competition,
    ]) {
      expect(Number.isNaN(value)).toBe(false);
    }
  });

  it('clamps to 0-100 even when every factor is at its worst', () => {
    const business = makeBusiness({
      category: 'gym',
      latitude: kmNorthOf(CHENNAI.latitude, 400),
      sourceUpdatedAt: new Date('2000-01-01'),
    });
    const result = score(business, makeProvider({ services: ['drone'] }), makeMarket({ withWebsiteInArea: 100 }));

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

describe('haversine distance', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm(13.08, 80.27, 13.08, 80.27)).toBe(0);
  });

  it('measures Chennai to Madurai at roughly 425 km', () => {
    const distance = haversineKm(13.0827, 80.2707, 9.9252, 78.1198);
    expect(distance).toBeGreaterThan(400);
    expect(distance).toBeLessThan(450);
  });
});
