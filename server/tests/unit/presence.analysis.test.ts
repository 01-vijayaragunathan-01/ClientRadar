// ─── Digital presence analysis ────────────────────────────────────────────────
// The product makes a specific promise: it reports what the data shows and
// never claims a business lacks something merely because a tag is absent. These
// tests pin that promise down, alongside the trade-specific gap routing that
// makes the tool work for a craft maker as well as a web developer.

import { describe, expect, it } from 'vitest';
import { analysePresence } from '../../src/services/analysis/presence.service';
import { makeBusiness } from '../fixtures';

const gapIds = (business = makeBusiness()) => analysePresence(business).gaps.map((g) => g.id);

describe('three-state signals', () => {
  it('marks a website as detected when one is recorded', () => {
    const report = analysePresence(makeBusiness({ website: 'https://example.com' }));
    expect(report.signals.website).toBe('detected');
  });

  it('marks a missing website as not_detected, never as absent from the world', () => {
    expect(analysePresence(makeBusiness()).signals.website).toBe('not_detected');
  });

  it('reports ordering as unknown — not absent — when a website exists but no ordering tag does', () => {
    // With a site, we genuinely cannot tell from map data whether ordering
    // exists. Claiming "no online ordering" here would be a false statement to
    // put in front of a prospect.
    const report = analysePresence(makeBusiness({ website: 'https://example.com' }));
    expect(report.signals.onlineOrdering).toBe('unknown');
  });

  it('reports ordering as not_detected when there is no website to order through', () => {
    expect(analysePresence(makeBusiness()).signals.onlineOrdering).toBe('not_detected');
  });

  it('honours an explicit delivery tag as a positive detection', () => {
    const report = analysePresence(makeBusiness({ rawTags: { delivery: 'yes' } }));
    expect(report.signals.onlineOrdering).toBe('detected');
  });
});

describe('gap wording never overstates the evidence', () => {
  it('phrases the website gap as "not detected"', () => {
    const websiteGap = analysePresence(makeBusiness()).gaps.find((g) => g.id === 'website');
    expect(websiteGap?.label).toBe('No official website detected');
    expect(websiteGap?.label).not.toMatch(/does not have|has no website/i);
  });
});

describe('gaps route by trade, not just by digital presence', () => {
  it('offers a packaging gap to a retail business', () => {
    expect(gapIds(makeBusiness({ category: 'retail' }))).toContain('packaging');
  });

  it('does not offer a packaging gap to a restaurant', () => {
    expect(gapIds(makeBusiness({ category: 'restaurant' }))).not.toContain('packaging');
  });

  it('offers a staff-imagery gap to a salon', () => {
    expect(gapIds(makeBusiness({ category: 'salon' }))).toContain('staff_presentation');
  });

  it('does not offer a staff-imagery gap to a restaurant', () => {
    expect(gapIds(makeBusiness({ category: 'restaurant' }))).not.toContain('staff_presentation');
  });

  it('offers an interior gap to a venue customers sit in', () => {
    expect(gapIds(makeBusiness({ category: 'cafe' }))).toContain('interior_presence');
  });
});

describe('detail score', () => {
  it('is low for a bare listing', () => {
    expect(analysePresence(makeBusiness()).detailScore).toBeLessThan(0.4);
  });

  it('rises as more is recorded, and never exceeds 1', () => {
    const rich = makeBusiness({
      phone: '+91 44 1234 5678',
      website: 'https://example.com',
      email: 'hi@example.com',
      openingHours: 'Mo-Su 09:00-22:00',
      cuisine: 'indian',
      brand: 'Example',
      rawTags: {
        phone: '+91 44 1234 5678',
        website: 'https://example.com',
        email: 'hi@example.com',
        opening_hours: 'Mo-Su 09:00-22:00',
        'addr:street': 'Test Street',
        'addr:housenumber': '1',
        'addr:city': 'Chennai',
        cuisine: 'indian',
        brand: 'Example',
        image: 'https://example.com/p.jpg',
      },
    });

    const report = analysePresence(rich);
    expect(report.detailScore).toBeGreaterThan(analysePresence(makeBusiness()).detailScore);
    expect(report.detailScore).toBeLessThanOrEqual(1);
  });

  it('flags a sparse listing as hard to discover', () => {
    expect(gapIds(makeBusiness())).toContain('discoverability');
  });
});

describe('creator channels are analysed on their own terms', () => {
  const channel = (tags: Record<string, string>) =>
    makeBusiness({
      externalId: 'youtube:channel/UC123',
      source: 'youtube',
      category: 'creator_food',
      latitude: null,
      longitude: null,
      rawTags: {
        subscribers: '12000',
        videoCount: '10',
        hasBanner: 'no',
        publishedAt: '2020-01-01T00:00:00Z',
        linkCount: '0',
        description: 'short',
        ...tags,
      },
    });

  it('flags a channel that publishes rarely for its age', () => {
    // 10 videos since 2020 is well under two a month.
    expect(gapIds(channel({}))).toContain('creator_low_output');
  });

  it('does not flag a channel that publishes often', () => {
    expect(gapIds(channel({ videoCount: '900' }))).not.toContain('creator_low_output');
  });

  it('flags a missing channel banner', () => {
    expect(gapIds(channel({}))).toContain('creator_no_branding');
  });

  it('does not apply creator gaps to a physical business', () => {
    const ids = gapIds(makeBusiness({ category: 'restaurant' }));
    expect(ids.filter((id) => id.startsWith('creator_'))).toEqual([]);
  });
});
