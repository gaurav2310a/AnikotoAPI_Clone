/*
 * ======= • ======= • ======= • ======= • =======• =======
 * AniKotoAPI — homeInfo.extractor.js
 * Repository: https://github.com/gaurav2310a/AnikotoAPI_Clone
 *
 * @description
 *   Extracts homepage data from anikototv.to including spotlight carousel,
 *   trending anime, top airing list, and available genre filters.
 *
 * @exports
 *   extractHomeInfo
 *
 * @author  Gaurav
 * @license MIT
 * ======= • ======= • ======= • ======= • =======• =======
 */

import * as cheerio from "cheerio";
import { fetchWithMirror } from "../helper/mirror.helper.js";
import { extractSpotlight } from "./spotlight.extractor.js";

// ══════════════════════════════════════════════════════════════
// HOME INFO EXTRACTOR
// ══════════════════════════════════════════════════════════════

// ---- FEATURE: Extract full homepage data (spotlights, trending, top airing, genres) ----
/**
 * Fetches and parses the anikototv.to homepage to extract spotlight carousel,
 * recently updated trending anime, top airing of the day, and genre list.
 *
 * @returns {Promise<Object>} Object containing spotlights, trending, topAiring, and genres arrays
 *
 * @example
 *   const home = await extractHomeInfo();
 *   console.log(home.spotlights.length); // number of spotlight items
 */
const extractHomeInfo = async () => {
  try {
    const { data } = await fetchWithMirror("/home");
    const $ = cheerio.load(data);

    // Use the same maintained extractor as GET /api/spotlight.
    // This prevents the aggregate homepage endpoint from using stale selectors.
    const spotlights = await extractSpotlight();

    const trending = [];
    // NOTE: Dual selector — .section-updated = new layout, #recent-update = old layout
    $(".section-updated .item, #recent-update .item").each((i, el) => {
      const slug = $(el).find("a.name.d-title").attr("href")?.split("/watch/").pop() || "";
      const poster = $(el).find(".poster img").attr("src") || "";
      const title = $(el).find("a.name.d-title").text().trim() || "";
      const japaneseTitle = $(el).find("a.name.d-title").attr("data-jp") || "";
      const sub = parseInt($(el).find(".ep-status.sub span").text().trim()) || 0;
      const dub = parseInt($(el).find(".ep-status.dub span").text().trim()) || 0;
      const total = parseInt($(el).find(".ep-status.total span").text().trim()) || 0;
      const type = $(el).find(".meta .inner .right").text().trim() || "";

      if (slug) {
        trending.push({
          slug,
          poster,
          title,
          japaneseTitle,
          sub,
          dub,
          total,
          type
        });
      }
    });

    const topAiring = [];
    $("#top-anime .tab-content[data-name='day'] a.item").each((i, el) => {
      const slug = $(el).attr("href")?.split("/watch/").pop() || "";
      const poster = $(el).find(".poster img").attr("src") || "";
      const title = $(el).find(".name").text().trim() || "";
      const sub = parseInt($(el).find(".ep-status.sub span").text().trim()) || 0;
      const dub = parseInt($(el).find(".ep-status.dub span").text().trim()) || 0;
      const type = $(el).find(".type").text().trim() || "";

      if (slug) {
        topAiring.push({ slug, poster, title, sub, dub, type });
      }
    });

    const genres = [];
    $("#menu ul.c4 li a").each((i, el) => {
      const genre = $(el).text().trim();
      const href = $(el).attr("href") || "";
      if (genre && href.includes("/genre/")) {
        genres.push(genre);
      }
    });

    return {
      spotlights,
      trending,
      topAiring,
      genres
    };
  } catch (error) {
    throw error;
  }
};

export { extractHomeInfo };

// ══════════════════════════════════════════════════════════════ END: homeInfo.extractor.js
