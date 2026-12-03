import { safeFetchText } from './ssrf.js';

export interface YouTubeExtractionResult {
  title?: string;
  description?: string;
  authorName?: string;
  thumbnailUrl?: string;
  captionsText?: string;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id || null;
    }
    if (host.endsWith('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const shorts = parsed.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/);
      if (shorts) return shorts[1];
    }
  } catch {
    return null;
  }
  return null;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBalancedJson(source: string, marker: string): Record<string, unknown> | null {
  const idx = source.indexOf(marker);
  if (idx === -1) return null;

  const start = source.indexOf('{', idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        const jsonSlice = source.slice(start, i + 1);
        try {
          return JSON.parse(jsonSlice) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

export async function extractYouTubeFromHtml(html: string): Promise<YouTubeExtractionResult | null> {
  const player =
    extractBalancedJson(html, 'ytInitialPlayerResponse =') ||
    extractBalancedJson(html, 'var ytInitialPlayerResponse =');

  if (!player) return null;

  const videoDetails = (player.videoDetails ?? {}) as Record<string, unknown>;
  const title = typeof videoDetails.title === 'string' ? videoDetails.title : undefined;
  const description =
    typeof videoDetails.shortDescription === 'string' ? videoDetails.shortDescription : undefined;
  const authorName = typeof videoDetails.author === 'string' ? videoDetails.author : undefined;

  let thumbnailUrl: string | undefined;
  const thumbs = (videoDetails.thumbnail as { thumbnails?: Array<{ url?: string }> } | undefined)
    ?.thumbnails;
  if (Array.isArray(thumbs) && thumbs.length > 0) {
    thumbnailUrl = thumbs[thumbs.length - 1]?.url;
  }

  let captionsText: string | undefined;
  const captionsObj = player.captions as
    | {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: Array<{ baseUrl?: string; languageCode?: string; kind?: string }>;
        };
      }
    | undefined;

  const tracks = captionsObj?.playerCaptionsTracklistRenderer?.captionTracks;
  if (Array.isArray(tracks) && tracks.length > 0) {
    // Prefer Spanish manual -> Spanish auto -> English -> first available
    const preferred =
      tracks.find((t) => t.languageCode?.startsWith('es') && t.kind !== 'asr') ||
      tracks.find((t) => t.languageCode?.startsWith('es')) ||
      tracks.find((t) => t.languageCode?.startsWith('en') && t.kind !== 'asr') ||
      tracks[0];

    if (preferred?.baseUrl) {
      try {
        const capRes = await safeFetchText(preferred.baseUrl, { timeoutMs: 6000, maxBytes: 500_000 });
        if (capRes.status === 200 && capRes.body) {
          const matches = [...capRes.body.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)];
          const joined = matches
            .map((m) => decodeXmlEntities(m[1]))
            .filter(Boolean)
            .join(' ');
          if (joined.length > 30) {
            captionsText = joined.slice(0, 6000);
          }
        }
      } catch {
        // Ignore caption fetch error; description still works
      }
    }
  }

  return { title, description, authorName, thumbnailUrl, captionsText };
}
