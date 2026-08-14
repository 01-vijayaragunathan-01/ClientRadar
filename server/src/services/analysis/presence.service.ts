// ─── Digital presence analysis ────────────────────────────────────────────────
// Turns a raw business record into a three-state signal map and the list of
// gaps that follow from it.
//
// The three states matter. A tag that is absent from OpenStreetMap means nobody
// has mapped it — not that the business lacks the thing. Everything downstream
// is worded to respect that, so a provider never walks into a call claiming a
// restaurant has no website when it simply is not tagged.

import { GAP_DEFINITIONS, type GapDefinition } from '../../constants/gaps';
import type { DiscoveredBusiness } from '../discovery/types';

export type SignalStatus = 'detected' | 'not_detected' | 'unknown';

export interface PresenceReport {
  signals: Record<string, SignalStatus>;
  /** Gaps that apply to this business, richest-first. */
  gaps: GapDefinition[];
  /** 0-1: how completely this business is described upstream. */
  detailScore: number;
}

/** Tag keys that indicate a business is actively maintained by someone. */
const DETAIL_TAGS = [
  'phone',
  'contact:phone',
  'website',
  'contact:website',
  'email',
  'contact:email',
  'opening_hours',
  'addr:street',
  'addr:housenumber',
  'addr:city',
  'cuisine',
  'brand',
  'image',
  'wheelchair',
  'takeaway',
  'delivery',
  'outdoor_seating',
  'internet_access',
];

function has(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Gaps derived from channel statistics rather than map tags.
 *
 * Upload rate is the signal that matters: a channel with a real audience that
 * publishes rarely is almost always constrained by edit time, which is exactly
 * what a video editor sells. Everything here comes from figures YouTube
 * publishes on the channel itself — nothing is inferred about the person.
 */
function creatorGaps(business: DiscoveredBusiness): Record<string, boolean> {
  const tags = business.rawTags ?? {};
  if (!business.category.startsWith('creator_')) return {};

  const subscribers = Number(tags.subscribers ?? 0);
  const videoCount = Number(tags.videoCount ?? 0);
  const description = tags.description ?? '';

  const publishedAt = tags.publishedAt ? new Date(tags.publishedAt) : null;
  const ageMonths =
    publishedAt && !Number.isNaN(publishedAt.getTime())
      ? Math.max(1, (Date.now() - publishedAt.getTime()) / (1000 * 60 * 60 * 24 * 30))
      : null;

  // Fewer than roughly two uploads a month, on a channel old enough for that
  // to be a pattern rather than a slow start.
  const uploadsPerMonth = ageMonths ? videoCount / ageMonths : null;

  return {
    creator_low_output: uploadsPerMonth !== null && ageMonths! >= 6 && uploadsPerMonth < 2,
    creator_no_branding: tags.hasBanner !== 'yes',
    creator_no_website: !business.website,
    // A channel with a substantial library but almost no links is usually not
    // running shorts or cross-posting anywhere.
    creator_no_shorts: videoCount > 0 && Number(tags.linkCount ?? 0) === 0,
    creator_thin_about: description.trim().length < 120,
    creator_no_merch: subscribers >= 10_000 && !business.website,
  };
}

export function analysePresence(business: DiscoveredBusiness): PresenceReport {
  const tags = business.rawTags ?? {};

  const hasWebsite = has(business.website);
  const hasInstagram = has(business.instagram);
  const hasFacebook = has(business.facebook);
  const hasPhone = has(business.phone);
  const hasEmail = has(business.email);
  const hasHours = has(business.openingHours);
  const hasPhoto = has(tags.image) || has(tags['image:url']);
  const hasBrand = has(business.brand);

  // Ordering and booking are only ever *positively* detected: OSM has an
  // explicit tag for delivery/takeaway and for reservations. Their absence is
  // genuinely unknown rather than a confirmed no, but a missing website makes
  // it safe to say no online path was found.
  const orderingTagged = tags.delivery === 'yes' || tags.takeaway === 'yes';
  const bookingTagged = tags.reservation === 'yes' || has(tags['contact:booking']);

  const detailPresent = DETAIL_TAGS.filter((tag) => has(tags[tag])).length;
  const detailScore = Math.min(1, detailPresent / 8);

  const signals: Record<string, SignalStatus> = {
    website: hasWebsite ? 'detected' : 'not_detected',
    phone: hasPhone ? 'detected' : 'not_detected',
    email: hasEmail ? 'detected' : 'not_detected',
    instagram: hasInstagram ? 'detected' : 'not_detected',
    facebook: hasFacebook ? 'detected' : 'not_detected',
    openingHours: hasHours ? 'detected' : 'not_detected',
    photos: hasPhoto ? 'detected' : 'not_detected',
    // Without a website there is no online path to order or book through, so
    // "not detected" is defensible. With one, we genuinely cannot tell from
    // map data alone.
    onlineOrdering: orderingTagged ? 'detected' : hasWebsite ? 'unknown' : 'not_detected',
    booking: bookingTagged ? 'detected' : hasWebsite ? 'unknown' : 'not_detected',
    brand: hasBrand ? 'detected' : 'unknown',
  };

  // Several gaps below key off the same missing `image` tag. That is deliberate
  // rather than duplication: what a missing photograph *means* depends on the
  // business and on who is selling. For a salon it is an absent team portrait,
  // for a boutique it is unphotographed stock, for a café it is an unseen
  // interior. Each is scoped by category in the gap catalogue and maps to a
  // different trade, which is what stops every provider being shown the same
  // web-shaped opportunity.
  const gapPresent: Record<string, boolean> = {
    website: !hasWebsite,
    online_ordering: signals.onlineOrdering === 'not_detected',
    booking: signals.booking === 'not_detected',
    social_presence: !hasInstagram && !hasFacebook,
    instagram: !hasInstagram,
    photos: !hasPhoto,
    branding: !hasBrand && !hasWebsite,
    email: !hasEmail,
    opening_hours: !hasHours,
    discoverability: detailScore < 0.4,

    // Sells physical goods, but nothing shows how they are presented.
    packaging: !hasPhoto,
    // No website and no imagery means the menu is not visible anywhere online.
    menu_presentation: !hasWebsite && !hasPhoto,
    // A space customers sit in, with no interior shown.
    interior_presence: !hasPhoto,
    // Client-facing staff, with no team imagery.
    staff_presentation: !hasPhoto,
    // Looks like a going concern — enough detail recorded, and either a brand
    // or published hours — but has no online storefront to sell anything
    // branded through.
    merchandise: detailScore >= 0.4 && (hasBrand || hasHours) && !hasWebsite,

    ...creatorGaps(business),
  };

  const gaps = GAP_DEFINITIONS.filter((gap) => {
    if (!gapPresent[gap.id]) return false;
    if (gap.onlyCategories && !gap.onlyCategories.includes(business.category)) return false;
    return true;
  }).sort((a, b) => b.weight - a.weight);

  return { signals, gaps, detailScore };
}
