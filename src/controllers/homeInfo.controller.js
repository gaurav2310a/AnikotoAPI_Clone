/*
 * AniKotoAPI — homeInfo.controller.js
 * Controller for the aggregate homepage data endpoint.
 */

import { extractHomeInfo } from "../extractors/homeInfo.extractor.js";
import { getCache, setCache, TTL } from "../helper/cache.helper.js";

const getHomeInfo = async (req, res, next) => {
  try {
    const cacheKey = "home";
    const cached = getCache(cacheKey);

    // Older cached homepage payloads may have an empty spotlight array.
    // Treat those as stale so the updated shared spotlight extractor runs.
    if (
      cached &&
      Array.isArray(cached.spotlights) &&
      cached.spotlights.length > 0
    ) {
      return res.json({ success: true, results: cached });
    }

    const data = await extractHomeInfo();

    // Do not cache an incomplete homepage response with no spotlights.
    if (Array.isArray(data?.spotlights) && data.spotlights.length > 0) {
      setCache(cacheKey, data, TTL.home);
    }

    return res.json({ success: true, results: data });
  } catch (error) {
    return next(error);
  }
};

export { getHomeInfo };
