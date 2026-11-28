/*
 * AniKotoAPI — spotlight.extractor.js
 * Extracts featured anime from the homepage spotlight carousel.
 */

import * as cheerio from "cheerio";
import { fetchWithMirror } from "../helper/mirror.helper.js";

const extractSpotlight = async () => {
  const { data } = await fetchWithMirror("/home");
  const $ = cheerio.load(data);
  const spotlights = [];
  const seen = new Set();

  // The source site has changed its carousel markup over time. Start with
  // known carousel containers, then fall back to watch links inside slides.
  const cards = $(
    "#hotest .swiper-slide.item, #hotest .swiper-slide, " +
    ".swiper-slide.item, .swiper-slide, .spotlight-item, article"
  );

  const candidates = cards.length
    ? cards.toArray()
    : $('a[href*="/watch/"]').toArray().map((link) =>
        $(link).closest(".item, article, li, [class*='slide']").get(0) || $(link).parent().get(0)
      );

  for (const element of candidates) {
    const card = $(element);
    const link = card.find('a[href*="/watch/"]').first();
    const href = link.attr("href") || "";
    const match = href.match(/\/watch\/([^/?#]+)/);
    const slug = match?.[1] || "";
    if (!slug || seen.has(slug)) continue;

    const titleNode = card.find(
      "h1, h2.title, h2, h3, .title, .name, [data-jp]"
    ).filter((_, node) => $(node).text().trim()).first();

    const title = (
      titleNode.text().trim() ||
      link.attr("title") ||
      link.attr("aria-label") ||
      ""
    );
    const japaneseTitle =
      titleNode.attr("data-jp") ||
      card.find("[data-jp]").first().attr("data-jp") ||
      "";

    const image = card.find("img").first();
    const imageStyle =
      card.find(".image div[style], [style*='background-image']").first().attr("style") || "";
    const stylePoster = imageStyle.match(/url\((?:['"])?(.*?)(?:['"])?\)/i)?.[1] || "";
    const poster =
      image.attr("data-src") ||
      image.attr("data-lazy-src") ||
      image.attr("data-original") ||
      image.attr("src") ||
      stylePoster ||
      "";

    const text = (selector) => card.find(selector).first().text().trim();
    const description = text(".desc, .description, .synopsis");
    const rating = text("i.rating, .rating, [class*='rating']");
    const quality = text("i.quality, .quality, [class*='quality']") || "HD";
    const sub = parseInt(text("i.sub, .sub, [class*='sub']"), 10) || 0;
    const dub = parseInt(text("i.dub, .dub, [class*='dub']"), 10) || 0;
    const date = text("i.date, .date, [class*='date']");

    // Avoid returning unrelated carousel/navigation slides.
    if (!title && !poster) continue;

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
      date,
    });
  }

  return spotlights;
};

export { extractSpotlight };
