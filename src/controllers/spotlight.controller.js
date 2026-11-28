/*
 * AniKotoAPI — spotlight.controller.js
 * Controller for the homepage spotlight carousel.
 */

import { extractSpotlight } from "../extractors/spotlight.extractor.js";
import { getCache, setCache, TTL } from "../helper/cache.helper.js";

const getSpotlight = async (req, res, next) => {
  try {
    const cacheKey = "spotlight";
    const cached = getCache(cacheKey);

    // Only serve a populated cache. Empty extraction results are not cached,
    // so a temporary upstream markup/network issue cannot persist for 10 min.
    if (Array.isArray(cached) && cached.length > 0) {
      return res.json({ success: true, results: cached });
    }

    const data = await extractSpotlight();

    if (Array.isArray(data) && data.length > 0) {
      setCache(cacheKey, data, TTL.spotlight);
    }

    return res.json({ success: true, results: data });
  } catch (error) {
    return next(error);
  }
};

export { getSpotlight };
