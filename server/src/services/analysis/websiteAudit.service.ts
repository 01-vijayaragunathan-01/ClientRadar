// ─── Website audit ────────────────────────────────────────────────────────────
// For businesses that DO have a website, "they have one" is not a useful answer
// to a freelancer. This fetches the homepage once and reports concrete,
// checkable weaknesses: no HTTPS, not mobile-friendly, slow, thin, missing
// metadata, or a social page standing in for a real site.
//
// Scope is deliberately narrow and polite: one GET of the homepage, a hard
// timeout, a capped read, no crawling of any other page, and an identifying
// User-Agent. Every finding is something a browser would see on the first hit.

export type WebsiteStatus = 'ok' | 'unreachable' | 'not_checked';

export interface WebsiteIssue {
  id: string;
  label: string;
  /** Higher means a stronger reason to pitch a rebuild. */
  weight: number;
  /** Provider services that fix this weakness — the same ids the gap
   *  catalogue uses, so a weak site is sellable to the right freelancer. */
  services: string[];
}

export interface WebsiteAudit {
  status: WebsiteStatus;
  issues: WebsiteIssue[];
  responseMs: number | null;
  finalUrl: string | null;
  /** Contact details published on the business's own homepage. Many listings
   *  carry no phone or email while the site itself shows both. */
  emails: string[];
  phones: string[];
  /** A contact/about page found in the homepage navigation. */
  contactPage: string | null;
  socials: string[];
}

const USER_AGENT =
  'ClientRadar/1.0 (website presence check; https://github.com/clientradar)';

const TIMEOUT_MS = 8000;
/** Enough of the document to see <head>; we never need the whole page. */
const MAX_BYTES = 120_000;

const SOCIAL_HOSTS = [
  'facebook.com',
  'instagram.com',
  'linktr.ee',
  'wa.me',
  'business.site',
  'wixsite.com',
  'blogspot.com',
  'wordpress.com',
];

export const WEBSITE_ISSUES: Record<string, WebsiteIssue> = {
  no_https: {
    id: 'no_https',
    label: 'Website does not use HTTPS',
    weight: 9,
    services: ['website_dev', 'digital_strategy'],
  },
  unreachable: {
    id: 'unreachable',
    label: 'Website did not load when checked',
    weight: 10,
    services: ['website_dev', 'landing_page', 'digital_strategy'],
  },
  social_only: {
    id: 'social_only',
    label: 'Uses a social or builder page instead of an independent website',
    weight: 8,
    services: ['website_dev', 'landing_page', 'ui_ux', 'ecommerce'],
  },
  not_mobile_friendly: {
    id: 'not_mobile_friendly',
    label: 'No mobile viewport set — likely not mobile friendly',
    weight: 9,
    services: ['website_dev', 'ui_ux', 'mobile_app'],
  },
  slow: {
    id: 'slow',
    label: 'Homepage took over 3 seconds to respond',
    weight: 7,
    services: ['website_dev', 'seo'],
  },
  no_title: {
    id: 'no_title',
    label: 'Missing or empty page title',
    weight: 6,
    services: ['seo', 'content_writing'],
  },
  no_description: {
    id: 'no_description',
    label: 'No meta description — weak search result preview',
    weight: 5,
    services: ['seo', 'content_writing'],
  },
  no_social_preview: {
    id: 'no_social_preview',
    label: 'No Open Graph tags — link previews render blank when shared',
    weight: 4,
    services: ['seo', 'social_media', 'content_writing', 'branding'],
  },
  thin_content: {
    id: 'thin_content',
    label: 'Very little content on the homepage',
    weight: 5,
    services: ['content_writing', 'seo', 'ui_ux'],
  },
  no_analytics: {
    id: 'no_analytics',
    label: 'No analytics detected',
    weight: 3,
    services: ['digital_strategy', 'seo', 'google_ads'],
  },
};

function isSocialOnly(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return SOCIAL_HOSTS.some((social) => host === social || host.endsWith(`.${social}`));
  } catch {
    return false;
  }
}

/** Reads at most MAX_BYTES so a huge or streaming page cannot stall the run. */
async function readCapped(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';

  const decoder = new TextDecoder();
  let html = '';
  let received = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (received >= MAX_BYTES) break;
    }
  } finally {
    // Releasing early is what actually stops the transfer once we have enough.
    await reader.cancel().catch(() => undefined);
  }

  return html;
}

/** Assets and tracking pixels that look like emails but are not contacts. */
const EMAIL_NOISE = /\.(png|jpg|jpeg|gif|svg|webp|css|js|woff2?)$/i;

/**
 * Pulls contact details the business has published on its own homepage:
 * mailto:/tel: links first, then plain-text addresses. This is the same
 * information a visitor sees on the page.
 */
function extractContacts(html: string, baseUrl: string): {
  emails: string[];
  phones: string[];
  contactPage: string | null;
  socials: string[];
} {
  const emails = new Set<string>();
  const phones = new Set<string>();
  const socials = new Set<string>();

  for (const match of html.matchAll(/mailto:([^"'?\s>]+)/gi)) {
    const value = decodeURIComponent(match[1]).trim().toLowerCase();
    if (value.includes('@') && !EMAIL_NOISE.test(value)) emails.add(value);
  }

  for (const match of html.matchAll(/tel:([+\d][\d\s()\-.]{5,24})/gi)) {
    phones.add(match[1].replace(/\s+/g, ' ').trim());
  }

  // Plain-text addresses, for sites that print the address instead of linking.
  for (const match of html.matchAll(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g)) {
    const value = match[0].toLowerCase();
    if (!EMAIL_NOISE.test(value) && !value.startsWith('example@')) emails.add(value);
  }

  for (const match of html.matchAll(
    /https?:\/\/(?:www\.)?(?:instagram|facebook|linkedin|twitter|x)\.com\/[^"'\s>]+/gi
  )) {
    socials.add(match[0]);
  }

  // A contact page is the most reliable route when no address is on the home page.
  let contactPage: string | null = null;
  const contactHref = /href=["']([^"']*(?:contact|kontakt|contacto|reach-us|about)[^"']*)["']/i.exec(
    html
  );
  if (contactHref) {
    try {
      contactPage = new URL(contactHref[1], baseUrl).toString();
    } catch {
      contactPage = null;
    }
  }

  return {
    // Capped: a page listing dozens of addresses is a directory, not a lead.
    emails: [...emails].slice(0, 3),
    phones: [...phones].slice(0, 3),
    contactPage,
    socials: [...socials].slice(0, 4),
  };
}

export async function auditWebsite(rawUrl: string): Promise<WebsiteAudit> {
  const issues: WebsiteIssue[] = [];

  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

  if (isSocialOnly(url)) issues.push(WEBSITE_ISSUES.social_only);
  if (url.toLowerCase().startsWith('http://')) issues.push(WEBSITE_ISSUES.no_https);

  const started = Date.now();

  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const responseMs = Date.now() - started;

    if (!response.ok) {
      return {
        status: 'unreachable',
        issues: [...issues, WEBSITE_ISSUES.unreachable],
        responseMs,
        finalUrl: response.url || url,
        emails: [],
        phones: [],
        contactPage: null,
        socials: [],
      };
    }

    // A redirect from https to http still means the served site is insecure.
    if (response.url.toLowerCase().startsWith('http://') && !issues.includes(WEBSITE_ISSUES.no_https)) {
      issues.push(WEBSITE_ISSUES.no_https);
    }

    const html = await readCapped(response);
    const head = html.slice(0, MAX_BYTES);

    if (responseMs > 3000) issues.push(WEBSITE_ISSUES.slow);

    if (!/<meta[^>]+name=["']viewport["']/i.test(head)) {
      issues.push(WEBSITE_ISSUES.not_mobile_friendly);
    }

    const title = /<title[^>]*>([\s\S]{0,300}?)<\/title>/i.exec(head)?.[1]?.trim();
    if (!title) issues.push(WEBSITE_ISSUES.no_title);

    if (!/<meta[^>]+name=["']description["']/i.test(head)) {
      issues.push(WEBSITE_ISSUES.no_description);
    }

    if (!/<meta[^>]+property=["']og:/i.test(head)) {
      issues.push(WEBSITE_ISSUES.no_social_preview);
    }

    // Strip markup to approximate how much the visitor actually reads.
    const text = head
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (text.length < 500) issues.push(WEBSITE_ISSUES.thin_content);

    if (!/gtag\(|googletagmanager|google-analytics|plausible|umami|matomo/i.test(head)) {
      issues.push(WEBSITE_ISSUES.no_analytics);
    }

    const contacts = extractContacts(head, response.url || url);

    return {
      status: 'ok',
      issues,
      responseMs,
      finalUrl: response.url || url,
      ...contacts,
    };
  } catch {
    // DNS failure, TLS error, timeout, connection refused. From a prospect's
    // point of view these are all the same thing: the site does not load.
    return {
      status: 'unreachable',
      issues: [...issues, WEBSITE_ISSUES.unreachable],
      responseMs: Date.now() - started,
      finalUrl: url,
      emails: [],
      phones: [],
      contactPage: null,
      socials: [],
    };
  }
}

/**
 * Audits several sites with bounded concurrency. Discovery selects at most a
 * few dozen leads, and firing them all at once would be both slow and rude.
 */
export async function auditWebsites(
  urls: { key: string; url: string }[],
  concurrency = 5
): Promise<Map<string, WebsiteAudit>> {
  const results = new Map<string, WebsiteAudit>();
  const queue = [...urls];

  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    for (;;) {
      const next = queue.shift();
      if (!next) return;
      results.set(next.key, await auditWebsite(next.url));
    }
  });

  await Promise.all(workers);
  return results;
}
