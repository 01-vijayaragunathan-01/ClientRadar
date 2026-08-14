// ─── YouTube creator discovery provider ───────────────────────────────────────
// Finds small and mid-sized channels a freelancer could realistically work
// with, using the official YouTube Data API v3.
//
// Quota is the binding constraint, not rate limits. A free key gets 10,000
// units a day; `search.list` costs 100 units per call while `channels.list`
// costs 1, so this makes exactly one search and then batches every channel
// lookup into a single request. That keeps a discovery run at ~101 units,
// giving roughly 95 searches a day.
//
// Implements the same BusinessDiscoveryProvider surface as OpenStreetMap, so
// scoring, de-duplication, statuses and the UI need no knowledge of where a
// lead came from.

import { CREATOR_BY_ID } from '../../constants/creators';
import { env } from '../../config/env';
import { AppError } from '../../utils/errors';
import type { DiscoveredBusiness, DiscoveryCriteria, GeoArea } from './types';

const SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';
const CHANNELS_URL = 'https://www.googleapis.com/youtube/v3/channels';

/**
 * Channels outside this band are filtered out. Below the floor there is rarely
 * a budget; above the ceiling a creator almost certainly already has an editor
 * and a designer on retainer, so the pitch lands badly either way.
 */
const MIN_SUBSCRIBERS = 1_000;
const MAX_SUBSCRIBERS = 500_000;

interface SearchResponse {
  items?: { snippet?: { channelId?: string } }[];
  error?: { message?: string; errors?: { reason?: string }[] };
}

interface ChannelResponse {
  items?: {
    id: string;
    snippet?: {
      title?: string;
      description?: string;
      country?: string;
      publishedAt?: string;
      customUrl?: string;
    };
    statistics?: {
      subscriberCount?: string;
      videoCount?: string;
      viewCount?: string;
      hiddenSubscriberCount?: boolean;
    };
    brandingSettings?: { image?: { bannerExternalUrl?: string } };
  }[];
  error?: { message?: string; errors?: { reason?: string }[] };
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const body = (await response.json()) as T & {
    error?: { message?: string; errors?: { reason?: string }[] };
  };

  if (!response.ok) {
    const reason = body.error?.errors?.[0]?.reason;

    // Quota exhaustion is the one failure a user can act on, so it gets its
    // own message rather than a generic upstream error.
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
      throw new AppError(
        503,
        'INTERNAL_ERROR',
        'The YouTube daily quota is used up. It resets at midnight Pacific time.'
      );
    }

    if (reason === 'keyInvalid' || response.status === 400) {
      throw new AppError(
        503,
        'INTERNAL_ERROR',
        'The YouTube API key was rejected. Check YOUTUBE_API_KEY and that the YouTube Data API v3 is enabled.'
      );
    }

    throw new AppError(
      503,
      'INTERNAL_ERROR',
      `YouTube API returned ${response.status}: ${body.error?.message ?? 'unknown error'}`
    );
  }

  return body;
}

/** Contact details creators routinely publish in their channel description. */
function extractFromDescription(description: string): {
  emails: string[];
  links: string[];
  instagram: string | null;
} {
  const emails = [
    ...new Set(
      [...description.matchAll(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g)]
        .map((m) => m[0].toLowerCase())
        .filter((e) => !/\.(png|jpg|jpeg|gif)$/i.test(e))
    ),
  ].slice(0, 2);

  const links = [
    ...new Set([...description.matchAll(/https?:\/\/[^\s)"']+/g)].map((m) => m[0])),
  ].slice(0, 6);

  const instagram =
    links.find((l) => /instagram\.com/i.test(l)) ??
    (/(?:^|\s)@([A-Za-z0-9._]{3,30})/.exec(description)
      ? `https://instagram.com/${/(?:^|\s)@([A-Za-z0-9._]{3,30})/.exec(description)![1]}`
      : null);

  return { emails, links, instagram };
}

/** A link that is the creator's own site rather than another social profile. */
function pickOwnWebsite(links: string[]): string | null {
  const SOCIAL = /(youtube|youtu\.be|instagram|facebook|twitter|x\.com|tiktok|linkedin|patreon|discord|spotify|linktr\.ee|bit\.ly|amzn|amazon)/i;
  return links.find((l) => !SOCIAL.test(l)) ?? null;
}

export class YouTubeCreatorProvider {
  readonly name = 'youtube';

  /**
   * Creators have no premises. The "area" is treated as a country hint for
   * YouTube's regionCode, and the returned GeoArea carries no coordinates so
   * nothing downstream computes a distance.
   */
  async resolveArea(area: string): Promise<GeoArea | null> {
    return {
      displayName: area,
      city: '',
      country: area,
      countryCode: '',
      latitude: 0,
      longitude: 0,
      boundingBox: { south: 0, west: 0, north: 0, east: 0 },
    };
  }

  async discover(criteria: DiscoveryCriteria, geo: GeoArea): Promise<DiscoveredBusiness[]> {
    if (!env.youtubeEnabled) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Creator search needs a YouTube API key. Add YOUTUBE_API_KEY to the server environment.'
      );
    }

    const category = CREATOR_BY_ID.get(criteria.category);
    if (!category) {
      throw new AppError(400, 'VALIDATION_ERROR', `Unknown creator niche: ${criteria.category}`);
    }

    const search = new URLSearchParams({
      key: env.YOUTUBE_API_KEY!,
      part: 'snippet',
      type: 'channel',
      q: category.query,
      maxResults: String(Math.min(50, Math.max(10, criteria.limit))),
      order: 'relevance',
    });

    // A two-letter code narrows results to a country; anything else is left off
    // rather than sent as a bad parameter.
    const regionCode = this.toRegionCode(geo.countryCode || criteria.area);
    if (regionCode) search.set('regionCode', regionCode);

    const found = await fetchJson<SearchResponse>(`${SEARCH_URL}?${search.toString()}`);

    const channelIds = [
      ...new Set(
        (found.items ?? [])
          .map((item) => item.snippet?.channelId)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    if (channelIds.length === 0) return [];

    // One batched lookup for every channel: 1 unit instead of N.
    const details = new URLSearchParams({
      key: env.YOUTUBE_API_KEY!,
      part: 'snippet,statistics,brandingSettings',
      id: channelIds.slice(0, 50).join(','),
      maxResults: '50',
    });

    const channels = await fetchJson<ChannelResponse>(`${CHANNELS_URL}?${details.toString()}`);

    return (channels.items ?? [])
      .map((channel) => this.toCreator(channel, category.id, category.label))
      .filter((c): c is DiscoveredBusiness => c !== null);
  }

  /** Accepts "IN", "India", or a country name and returns an ISO-3166 code. */
  private toRegionCode(input: string): string | null {
    const value = input.trim();
    if (/^[A-Za-z]{2}$/.test(value)) return value.toUpperCase();

    const known: Record<string, string> = {
      india: 'IN',
      'united states': 'US',
      usa: 'US',
      'united kingdom': 'GB',
      uk: 'GB',
      canada: 'CA',
      australia: 'AU',
      germany: 'DE',
      france: 'FR',
      singapore: 'SG',
      'united arab emirates': 'AE',
      uae: 'AE',
    };

    return known[value.toLowerCase()] ?? null;
  }

  private toCreator(
    channel: NonNullable<ChannelResponse['items']>[number],
    categoryId: string,
    categoryLabel: string
  ): DiscoveredBusiness | null {
    const name = channel.snippet?.title?.trim();
    if (!name) return null;

    // A hidden subscriber count cannot be filtered on, so those channels are
    // skipped rather than guessed at.
    if (channel.statistics?.hiddenSubscriberCount) return null;

    const subscribers = Number(channel.statistics?.subscriberCount ?? 0);
    if (!Number.isFinite(subscribers)) return null;
    if (subscribers < MIN_SUBSCRIBERS || subscribers > MAX_SUBSCRIBERS) return null;

    const description = channel.snippet?.description ?? '';
    const { emails, links, instagram } = extractFromDescription(description);

    const videoCount = Number(channel.statistics?.videoCount ?? 0);
    const viewCount = Number(channel.statistics?.viewCount ?? 0);
    const banner = channel.brandingSettings?.image?.bannerExternalUrl ?? '';

    const channelUrl = channel.snippet?.customUrl
      ? `https://www.youtube.com/${channel.snippet.customUrl}`
      : `https://www.youtube.com/channel/${channel.id}`;

    return {
      externalId: `youtube:channel/${channel.id}`,
      source: this.name,
      name,
      category: categoryId,
      categoryLabel,
      address: '',
      city: '',
      area: '',
      country: channel.snippet?.country ?? '',
      countryCode: (channel.snippet?.country ?? '').toLowerCase(),
      currency: '',
      // Deliberately null: a creator has no premises, and inventing a
      // coordinate would corrupt every distance the engine computes.
      latitude: null,
      longitude: null,
      audienceSize: subscribers,
      phone: null,
      email: emails[0] ?? null,
      website: pickOwnWebsite(links),
      operator: null,
      facebook: links.find((l) => /facebook\.com/i.test(l)) ?? null,
      instagram,
      openingHours: null,
      cuisine: null,
      brand: null,
      // Everything the gap rules need, kept as strings to match the tag bag
      // shape the OSM provider produces.
      rawTags: {
        channelUrl,
        subscribers: String(subscribers),
        videoCount: String(videoCount),
        viewCount: String(viewCount),
        hasBanner: banner ? 'yes' : 'no',
        description: description.slice(0, 400),
        publishedAt: channel.snippet?.publishedAt ?? '',
        linkCount: String(links.length),
      },
      sourceUpdatedAt: null,
    };
  }
}
