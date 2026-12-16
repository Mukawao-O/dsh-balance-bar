/**
 * DeepSeek official API list prices, checked 2026-12-15 on
 * https://api-docs.deepseek.com/zh-cn/quick_start/pricing/
 *
 * CNY per 1M tokens. Peak windows are Beijing time Monday-Friday
 * 09:00-12:00 and 14:00-18:00, excluding Chinese public holidays; all other
 * times are off-peak at half price. Cache-hit prices are represented as a
 * fraction of the matching period's cache-miss input price.
 */
export const DEEPSEEK_OFFICIAL_PRICES = {
  flash: {
    peak: {
      busy: { input: 2, output: 8 },
      offPeak: { input: 1, output: 4 },
    },
    cacheRatio: 0.02,
  },
  pro: {
    peak: {
      busy: { input: 9, output: 27 },
      offPeak: { input: 4.5, output: 13.5 },
    },
    cacheRatio: 1 / 30,
  },
}

/** Current and legacy official model names mapped to the price family. */
export const DEEPSEEK_OFFICIAL_MODEL_ALIASES = {
  'deepseek-flash': 'flash',
  'deepseek-v4-flash': 'flash',
  'deepseek-v4-flash-vision-exp': 'flash',
  'deepseek-v4.1-flash': 'flash',
  'deepseek-v4.1-flash-1214': 'flash',
  'deepseek-v4-pro': 'pro',
  'deepseek-v4-pro-0813': 'pro',
}
