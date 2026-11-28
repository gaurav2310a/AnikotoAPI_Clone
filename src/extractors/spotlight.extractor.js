/*
 * AniKotoAPI — spotlight.extractor.js
 * Extracts featured anime from the homepage hero/spotlight carousel.
 */

import * as cheerio from "cheerio";
import { fetchWithMirror } from "../helper/mirror.helper.js";

const extractSpotlight = async () => {
  const { data } = await fetchWithMirror("/home");
  const $ = cheerio.load(data);
  const spotlights = [];
  const seen = new Set();

  const cardSelector = [
    "#hotest .swiper-slide.item",
    "#hotest .swiper-slide",
    ".deslide-item",
    ".deslide",
    ".spotlight-item",
    ".swiper-slide.item",
    ".swiper-slide",
    "article"
  ].join(", ");

  // Collect known carousel cards AND cards discovered from every watch link.
  // Do not use the presence of unrelated Swiper carousels to suppress fallback:
  // the homepage also uses Swiper for non-spotlight sections.
  const candidates = new Set($(cardSelector).toArray());

  $('a[href*="/watch/"]').each((_, anchor) => {
    const link = $(anchor);
    let node = link.parent();
    let best = null;
    let bestScore = -1;

    // Walk up the DOM and select the smallest ancestor that contains both
    // meaningful title content and an image/background poster.
    for (let depth = 0; depth < 9 && node.length; depth++, node = node.parent()) {
      const hasTitle = node.find(
        ".desi-head-title, .desi-title, .d-title, h1, h2, h3, .title, .name"
      ).filter((__, el) => $(el).text().trim()).length > 0;
      const hasImage = node.find("img, [style*='background-image'], [data-src]").length > 0;
      const hasWatchLink = node.find('a[href*="/watch/"]').length > 0;
      const score = (hasTitle ? 3 : 0) + (hasImage ? 2 : 0) + (hasWatchLink ? 1 : 0);

      if (score > bestScore) {
        best = node.get(0);
        bestScore = score;
      }
      if (hasTitle && hasImage) {
        best = node.get(0);
        break;
      }
    }

    if (best) candidates.add(best);
  });

  const getText = (card, selectors) => {
    for (const selector of selectors.split(",")) {
      const value = card.find(selector.trim()).first().text().trim();
      if (value) return value;
    }
    return "";
  };

  const getPoster = (card) => {
    const image = card.find("img").first();
    const imageUrl =
      image.attr("data-src") ||
      image.attr("data-lazy-src") ||
      image.attr("data-original") ||
      image.attr("data-image") ||
      image.attr("src") ||
      "";

    if (imageUrl) return imageUrl;

    const posterNode = card.find(
      ".desi-image, .desi-bg, .film-poster, .poster, .image, [style*='background-image']"
    ).filter((_, el) => /background-image/i.test($(el).attr("style") || "")).first();

    const style = posterNode.attr("style") || "";
    return style.match(/url\(['"]?(.*?)['"]?\)/i)?.[1] || "";
  };

  for (const element of candidates) {
    const card = $(element);
    const link = card.find('a[href*="/watch/"]').first();
    const href = link.attr("href") || "";
    const match = href.match(/\/watch\/([^/?#]+)/i);
    const slug = match?.[1] || "";

    if (!slug || seen.has(slug)) continue;

    const title =
      getText(card, ".desi-head-title, .desi-title, .d-title, h1, h2, h3, .title, .name") ||
      link.attr("title") ||
      link.attr("aria-label") ||
      "";

    const japaneseTitle =
      card.find("[data-jp]").first().attr("data-jp") ||
      card.find("[data-original-title]").first().attr("data-original-title") ||
      "";

    const poster = getPoster(card);
    if (!title && !poster) continue;

    const description = getText(card, ".desi-description, .desi-description p, .description, .desc, .synopsis");
    const rating = getText(card, ".rating, [class*='rating']");
    const quality = getText(card, ".quality, [class*='quality']") || "HD";
    const sub = parseInt(getText(card, ".ep-status.sub span, .sub, [class*='sub']"), 10) || 0;
    const dub = parseInt(getText(card, ".ep-status.dub span, .dub, [class*='dub']"), 10) || 0;
    const date = getText(card, ".date, [class*='date']");

    seen.add(slug);
    spotlights.push({
      slug,
      poster,
      title,
      japaneseTitle,
      description,
      rating,
      quality,
      sub,
      dub,
      date
    });
  }

  return spotlights;
};

export { extractSpotlight };
