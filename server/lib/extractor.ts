import * as cheerio from 'cheerio';
import { parseRecipeFromText } from '../../shared/culinaryEngine.js';
import {
  detectPlatformFromUrl,
  PLATFORM_META,
  QUICK_DEMO_SAMPLES,
} from '../../shared/platforms.js';
import type {
  AIProvider,
  ImportRequestPayload,
  ImportResponsePayload,
  SocialPlatform,
} from '../../shared/types.js';
import { extractWithOptionalAI } from './aiProvider.js';
import { extractJsonLdRecipe } from './jsonLd.js';
import { assertSafePublicUrl, safeFetchText } from './ssrf.js';
import { extractYouTubeFromHtml, extractYouTubeVideoId } from './youtube.js';
import { tryYtDlpMetadata } from './ytdlp.js';

interface OEmbedData {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
  html?: string;
}

const LOGIN_WALL_PATTERNS: RegExp[] = [
  /log\s*in\s*to\s*instagram/i,
  /inicia\s+sesi[oó]n\s+en\s+instagram/i,
  /iniciar\s+sesi[oó]n\s*[•·|-]\s*instagram/i,
  /log\s+into\s+facebook/i,
  /inicia\s+sesi[oó]n\s+en\s+facebook/i,
  /you\s+must\s+log\s+in\s+to\s+continue/i,
  /debes\s+iniciar\s+sesi[oó]n\s+para\s+continuar/i,
  /sign\s+in\s+to\s+x/i,
  /something\s+went\s+wrong,\s+but\s+don['’]t\s+fret/i,
];

function stripHtmlTags(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getOEmbedEndpoint(platform: SocialPlatform, targetUrl: string): string | null {
  const encoded = encodeURIComponent(targetUrl);
  switch (platform) {
    case 'youtube':
      return `https://www.youtube.com/oembed?url=${encoded}&format=json`;
    case 'tiktok':
      return `https://www.tiktok.com/oembed?url=${encoded}`;
    case 'x':
      return `https://publish.twitter.com/oembed?url=${encoded}&omit_script=true`;
    default:
      return null;
  }
}

async function fetchOEmbed(url: string): Promise<OEmbedData | null> {
  try {
    const res = await safeFetchText(url, {
      timeoutMs: 6000,
      maxBytes: 250_000,
      headers: { Accept: 'application/json' },
    });
    if (res.status !== 200 || !res.body) return null;
    return JSON.parse(res.body) as OEmbedData;
  } catch {
    return null;
  }
}

function extractOpenGraph(html: string) {
  const $ = cheerio.load(html);
  const pickMeta = (selectors: string[]): string | undefined => {
    for (const sel of selectors) {
      const val = $(sel).attr('content')?.trim();
      if (val) return val;
    }
    return undefined;
  };

  const title =
    pickMeta(['meta[property="og:title"]', 'meta[name="twitter:title"]']) ||
    $('title').first().text().trim() ||
    undefined;

  const description = pickMeta([
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
    'meta[name="description"]',
  ]);

  const imageUrl = pickMeta([
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image"]',
    'meta[name="twitter:image"]',
  ]);

  const authorName = pickMeta([
    'meta[name="author"]',
    'meta[property="article:author"]',
    'meta[property="og:site_name"]',
  ]);

  const oembedHref = $('link[type="application/json+oembed"]').attr('href')?.trim();

  // Extract main readable article text for cooking blogs lacking JSON-LD
  $('script, style, nav, footer, header, aside, form, noscript').remove();
  const articleEl = $('article, main, [class*="recipe"], [id*="recipe"]').first();
  const bodyText = (articleEl.length ? articleEl.text() : $('body').text())
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { title, description, imageUrl, authorName, oembedHref, bodyText };
}

function looksLikeLoginWall(text: string): boolean {
  const sample = text.slice(0, 1500);
  return LOGIN_WALL_PATTERNS.some((re) => re.test(sample));
}

function isRecipeMeaningful(ingredientsCount: number, stepsCount: number): boolean {
  return ingredientsCount >= 2 || stepsCount >= 2 || (ingredientsCount >= 1 && stepsCount >= 1);
}

export async function runRecipeExtraction(
  payload: ImportRequestPayload
): Promise<ImportResponsePayload> {
  const aiProvider: AIProvider = payload.aiSettings?.provider ?? 'local';

  // 0. Quick 1-click Demo Mode (guaranteed reliable showcase using the real culinary engine)
  if (payload.demoId) {
    const sample = QUICK_DEMO_SAMPLES.find((d) => d.id === payload.demoId);
    if (!sample) {
      return {
        ok: false,
        platform: 'blog',
        extractionLayers: [],
        error: 'Ejemplo de demostración no encontrado.',
      };
    }

    const aiDraft = await extractWithOptionalAI({
      rawText: sample.rawText,
      titleHint: sample.label,
      imageUrl: sample.imageUrl,
      sourceUrl: sample.url,
      platform: sample.platform,
      authorName: sample.authorName,
      provider: aiProvider,
      apiKey: payload.aiSettings?.apiKey,
      model: payload.aiSettings?.model,
    });

    const recipe =
      aiDraft ||
      parseRecipeFromText(sample.rawText, {
        imageUrl: sample.imageUrl,
        sourceUrl: sample.url,
        platform: sample.platform,
        authorName: sample.authorName,
        extractionMethod: `Demo 1-clic (${sample.badge}) + Motor culinario local`,
      });

    return {
      ok: true,
      platform: sample.platform,
      extractionLayers: [
        `Ejemplo rápido (${sample.badge})`,
        aiDraft ? `IA (${aiProvider})` : 'Motor culinario local gratuito',
      ],
      usedAI: aiDraft ? aiProvider : 'local',
      recipe,
    };
  }

  // 1. Direct pasted text (manual paste OR anti-block assistant submission)
  if (payload.pastedText && payload.pastedText.trim().length > 0) {
    const platform: SocialPlatform =
      payload.platformOverride ||
      (payload.url ? detectPlatformFromUrl(payload.url) : 'manual');

    const aiDraft = await extractWithOptionalAI({
      rawText: payload.pastedText,
      titleHint: payload.titleOverride,
      imageUrl: payload.imageUrlOverride,
      sourceUrl: payload.url || '',
      platform,
      provider: aiProvider,
      apiKey: payload.aiSettings?.apiKey,
      model: payload.aiSettings?.model,
    });

    const recipe =
      aiDraft ||
      parseRecipeFromText(payload.pastedText, {
        titleOverride: payload.titleOverride,
        imageUrl: payload.imageUrlOverride,
        sourceUrl: payload.url || '',
        platform,
        extractionMethod: 'Asistente de texto + Motor culinario local',
      });

    return {
      ok: true,
      platform,
      extractionLayers: [
        'Texto pegado manualmente',
        aiDraft ? `IA (${aiProvider})` : 'Motor culinario local gratuito',
      ],
      usedAI: aiDraft ? aiProvider : 'local',
      recipe,
    };
  }

  // 2. URL Multi-layer Extraction
  const rawUrl = payload.url?.trim() || '';
  if (!rawUrl) {
    return {
      ok: false,
      platform: 'blog',
      extractionLayers: [],
      error: 'Pega un enlace de receta o escribe la descripción para comenzar.',
    };
  }

  const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const platform = detectPlatformFromUrl(normalizedUrl);
  const layers: string[] = [];

  // SSRF validation first
  let validatedUrl: URL;
  try {
    validatedUrl = await assertSafePublicUrl(normalizedUrl);
  } catch (err) {
    return {
      ok: false,
      platform,
      extractionLayers: ['Protección SSRF'],
      error: err instanceof Error ? err.message : 'Enlace bloqueado por seguridad.',
    };
  }

  let bestTitle: string | undefined;
  let bestDescription: string | undefined;
  let bestImage: string | undefined;
  let bestAuthor: string | undefined;
  const collectedTextBlocks: string[] = [];
  let sawBlockedResponse = false;

  // Layer A: Platform oEmbed
  const oembedUrl = getOEmbedEndpoint(platform, validatedUrl.toString());
  if (oembedUrl) {
    const oembed = await fetchOEmbed(oembedUrl);
    if (oembed) {
      layers.push('oEmbed');
      bestTitle = oembed.title || bestTitle;
      bestAuthor = oembed.author_name || bestAuthor;
      bestImage = oembed.thumbnail_url || bestImage;
      if (oembed.html) {
        const cleanOembedText = stripHtmlTags(oembed.html);
        if (cleanOembedText.length > 25) {
          collectedTextBlocks.push(cleanOembedText);
        }
      }
    }
  }

  // Layer B: HTML Fetch + OpenGraph + schema.org/Recipe JSON-LD + YouTube captions
  let fetchedHtml = '';
  try {
    const htmlRes = await safeFetchText(validatedUrl.toString(), {
      timeoutMs: 11000,
      maxBytes: 2_500_000,
    });

    if (htmlRes.status === 401 || htmlRes.status === 403 || htmlRes.status === 429) {
      sawBlockedResponse = true;
    }

    if (htmlRes.body) {
      fetchedHtml = htmlRes.body;

      // Check JSON-LD schema.org/Recipe first (highest structured precision!)
      const jsonLdRecipe = extractJsonLdRecipe(fetchedHtml, htmlRes.finalUrl, platform);
      if (jsonLdRecipe && isRecipeMeaningful(jsonLdRecipe.ingredients.length, jsonLdRecipe.steps.length)) {
        layers.push('schema.org/Recipe (JSON-LD)');
        return {
          ok: true,
          platform,
          extractionLayers: layers,
          usedAI: 'local',
          recipe: {
            ...jsonLdRecipe,
            imageUrl: jsonLdRecipe.imageUrl || bestImage || '/images/recipes/shakshuka-mediterranea.jpg',
            authorName: jsonLdRecipe.authorName || bestAuthor,
          },
        };
      }

      // OpenGraph & Meta tags
      const og = extractOpenGraph(fetchedHtml);
      if (og.title || og.description || og.imageUrl) {
        layers.push('OpenGraph');
      }
      bestTitle = bestTitle || og.title;
      bestDescription = bestDescription || og.description;
      bestImage = bestImage || og.imageUrl;
      bestAuthor = bestAuthor || og.authorName;

      if (looksLikeLoginWall(`${og.title || ''} ${og.description || ''} ${og.bodyText.slice(0, 600)}`)) {
        sawBlockedResponse = true;
      } else {
        if (og.description && og.description.length > 35) {
          collectedTextBlocks.push(og.description);
        }
        if (platform === 'blog' && og.bodyText.length > 120) {
          collectedTextBlocks.push(og.bodyText.slice(0, 8000));
        }
      }

      // Generic oEmbed discovery link inside HTML
      if (og.oembedHref && !oembedUrl) {
        const discovered = await fetchOEmbed(new URL(og.oembedHref, htmlRes.finalUrl).toString());
        if (discovered) {
          layers.push('oEmbed (descubierto)');
          bestTitle = bestTitle || discovered.title;
          bestImage = bestImage || discovered.thumbnail_url;
          bestAuthor = bestAuthor || discovered.author_name;
        }
      }

      // Layer C: YouTube description + subtitles/captions
      if (platform === 'youtube' || extractYouTubeVideoId(validatedUrl.toString())) {
        const yt = await extractYouTubeFromHtml(fetchedHtml);
        if (yt) {
          layers.push(yt.captionsText ? 'YouTube (descripción + subtítulos)' : 'YouTube (descripción)');
          bestTitle = yt.title || bestTitle;
          bestAuthor = yt.authorName || bestAuthor;
          bestImage = yt.thumbnailUrl || bestImage;
          if (yt.description) collectedTextBlocks.unshift(yt.description);
          if (yt.captionsText) collectedTextBlocks.push(yt.captionsText);
        }
      }
    }
  } catch {
    sawBlockedResponse = true;
  }

  // Layer D: Optional yt-dlp fallback for video platforms when text is sparse
  const combinedSoFar = collectedTextBlocks.join('\n\n').trim();
  const needsYtDlp =
    ['instagram', 'tiktok', 'facebook', 'youtube', 'x'].includes(platform) &&
    combinedSoFar.length < 180;

  if (needsYtDlp) {
    const ytdlp = await tryYtDlpMetadata(validatedUrl.toString());
    if (ytdlp) {
      layers.push('yt-dlp');
      bestTitle = ytdlp.title || bestTitle;
      bestAuthor = ytdlp.uploader || bestAuthor;
      bestImage = ytdlp.thumbnail || bestImage;
      if (ytdlp.description) {
        collectedTextBlocks.unshift(ytdlp.description);
      }
    }
  }

  const finalRawText = collectedTextBlocks.join('\n\n').trim();

  // Try AI enhancement if configured, otherwise free local culinary engine
  if (finalRawText.length >= 40) {
    const aiDraft = await extractWithOptionalAI({
      rawText: finalRawText,
      titleHint: bestTitle,
      imageUrl: bestImage,
      sourceUrl: validatedUrl.toString(),
      platform,
      authorName: bestAuthor,
      provider: aiProvider,
      apiKey: payload.aiSettings?.apiKey,
      model: payload.aiSettings?.model,
    });

    const parsedDraft =
      aiDraft ||
      parseRecipeFromText(finalRawText, {
        titleOverride: bestTitle,
        imageUrl: bestImage,
        sourceUrl: validatedUrl.toString(),
        platform,
        authorName: bestAuthor,
        extractionMethod: `${layers.join(' + ') || 'Extractor web'} + Motor culinario local`,
      });

    if (isRecipeMeaningful(parsedDraft.ingredients.length, parsedDraft.steps.length)) {
      layers.push(aiDraft ? `IA (${aiProvider})` : 'Motor culinario local');
      return {
        ok: true,
        platform,
        extractionLayers: layers,
        usedAI: aiDraft ? aiProvider : 'local',
        recipe: parsedDraft,
      };
    }
  }

  // Layer E: Anti-block assistant trigger
  const platformName = PLATFORM_META[platform].label;
  const blockedReason = sawBlockedResponse
    ? `${platformName} solicita iniciar sesión o bloqueó la lectura automática de esta publicación.`
    : `No pudimos leer los ingredientes completos desde ${platformName} (a menudo están solo en la descripción del post o dentro del vídeo).`;

  return {
    ok: false,
    blocked: true,
    blockedReason,
    platform,
    extractionLayers: layers,
    partialMeta: {
      title: bestTitle && !looksLikeLoginWall(bestTitle) ? bestTitle : undefined,
      description:
        bestDescription && !looksLikeLoginWall(bestDescription) ? bestDescription : undefined,
      imageUrl: bestImage,
      authorName: bestAuthor,
      sourceUrl: validatedUrl.toString(),
    },
  };
}
