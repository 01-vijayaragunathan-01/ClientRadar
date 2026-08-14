// ─── Contact channels ─────────────────────────────────────────────────────────
// Map listings often carry no phone and no email — especially outside India,
// where many places are mapped by volunteers who record only a name and a
// location. A lead with no route to the owner is not a lead, so this assembles
// every legitimate way to make contact and is explicit about which are direct
// and which require a lookup.

export type ChannelKind = 'phone' | 'email' | 'website' | 'social' | 'lookup' | 'map';

export interface ContactChannel {
  kind: ChannelKind;
  label: string;
  value: string;
  /** A URL the provider can open. */
  url: string;
  /** True when this reaches the business directly, false when it is a search
   *  the provider still has to work through. */
  direct: boolean;
  /** Where the detail came from, so nothing looks invented. */
  source: 'listing' | 'website' | 'derived';
}

export interface ContactInput {
  name: string;
  city: string;
  country: string;
  address: string;
  /** Null for creators and anything else without a physical location. */
  latitude: number | null;
  longitude: number | null;
  externalId: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  siteEmails: string[];
  sitePhones: string[];
  contactPage: string | null;
  siteSocials: string[];
  /** Creator platform URL, when the lead is a channel rather than a place. */
  channelUrl?: string | null;
}

const telHref = (value: string) => `tel:${value.replace(/[^\d+]/g, '')}`;

export function buildContactChannels(input: ContactInput): ContactChannel[] {
  const channels: ContactChannel[] = [];
  const seen = new Set<string>();

  const add = (channel: ContactChannel) => {
    const key = `${channel.kind}:${channel.value.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    channels.push(channel);
  };

  // 1. Straight from the listing.
  if (input.phone) {
    add({
      kind: 'phone',
      label: 'Phone',
      value: input.phone,
      url: telHref(input.phone),
      direct: true,
      source: 'listing',
    });
  }

  if (input.email) {
    add({
      kind: 'email',
      label: 'Email',
      value: input.email,
      url: `mailto:${input.email}`,
      direct: true,
      source: 'listing',
    });
  }

  // 2. Scraped from nothing — read off the business's own homepage, which is
  //    where most international businesses actually publish their details.
  for (const email of input.siteEmails) {
    add({
      kind: 'email',
      label: 'Email from website',
      value: email,
      url: `mailto:${email}`,
      direct: true,
      source: 'website',
    });
  }

  for (const phone of input.sitePhones) {
    add({
      kind: 'phone',
      label: 'Phone from website',
      value: phone,
      url: telHref(phone),
      direct: true,
      source: 'website',
    });
  }

  if (input.contactPage) {
    add({
      kind: 'website',
      label: 'Contact page',
      value: input.contactPage.replace(/^https?:\/\//, ''),
      url: input.contactPage,
      direct: true,
      source: 'website',
    });
  }

  if (input.website) {
    add({
      kind: 'website',
      label: 'Website',
      value: input.website.replace(/^https?:\/\//, ''),
      url: input.website,
      direct: true,
      source: 'listing',
    });
  }

  // 3. Social profiles — often the fastest reply for small businesses.
  for (const [value, label] of [
    [input.instagram, 'Instagram'],
    [input.facebook, 'Facebook'],
  ] as const) {
    if (value) {
      add({
        kind: 'social',
        label,
        value: value.replace(/^https?:\/\//, ''),
        url: value,
        direct: true,
        source: 'listing',
      });
    }
  }

  for (const social of input.siteSocials) {
    const host = /https?:\/\/(?:www\.)?([^./]+)\./.exec(social)?.[1] ?? 'Profile';
    add({
      kind: 'social',
      label: host.charAt(0).toUpperCase() + host.slice(1),
      value: social.replace(/^https?:\/\//, ''),
      url: social,
      direct: true,
      source: 'website',
    });
  }

  // 4. Fallbacks, chosen to match what the lead actually is. A map link is
  //    useless for a YouTube channel, and a channel link is useless for a café.
  const isCreator = input.externalId.startsWith('youtube:');

  const query = encodeURIComponent(
    [input.name, input.address || input.city, input.country].filter(Boolean).join(', ')
  );

  if (isCreator) {
    const channelUrl = input.channelUrl ?? `https://www.youtube.com/${input.externalId.replace('youtube:', '')}`;

    add({
      kind: 'social',
      label: 'YouTube channel',
      value: channelUrl.replace(/^https?:\/\/(www\.)?/, ''),
      // The About tab is where creators publish business enquiry addresses.
      url: `${channelUrl}/about`,
      direct: true,
      source: 'listing',
    });

    add({
      kind: 'lookup',
      label: 'Search for a business email',
      value: `${input.name} business enquiries`,
      url: `https://duckduckgo.com/?q=${encodeURIComponent(input.name)}+business+enquiries+email`,
      direct: false,
      source: 'derived',
    });

    return channels;
  }

  // These do not reach anyone by themselves, but they are the honest answer to
  // "there is no phone number": go and look it up, here is exactly where.
  add({
    kind: 'map',
    label: 'Find on Google Maps',
    value: 'Listing may show a phone number',
    url: `https://www.google.com/maps/search/?api=1&query=${query}`,
    direct: false,
    source: 'derived',
  });

  add({
    kind: 'lookup',
    label: 'Search the web',
    value: `${input.name}${input.city ? `, ${input.city}` : ''}`,
    url: `https://duckduckgo.com/?q=${query}+contact`,
    direct: false,
    source: 'derived',
  });

  add({
    kind: 'map',
    label: 'Verify on OpenStreetMap',
    value: 'Source of this record',
    url: `https://www.openstreetmap.org/${input.externalId.replace('osm:', '')}`,
    direct: false,
    source: 'derived',
  });

  return channels;
}

/** True when at least one channel reaches the business without a lookup. */
export function hasDirectContact(channels: ContactChannel[]): boolean {
  return channels.some((c) => c.direct);
}
