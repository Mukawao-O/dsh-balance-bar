/**
 * Session cost projection for dsh-balance-project-bar.
 *
 * Estimates spend from the usage reported by model calls in one session log.
 * Each call is priced with the price table of the provider that served it:
 * - qianwenaiapi: per-model list prices from ./prices.js (Qianwen AI Platform).
 * - deepseek-official / deepseek-account: DeepSeek official CNY prices from
 *   ./deepseek-official-prices.js.
 * Calls made under another provider stay unpriced.
 *
 * Peak rules:
 * - Qianwen DeepSeek prices: busy is Beijing time 08:00-22:00, off-peak is
 *   22:00-08:00.
 * - DeepSeek official prices: peak is Beijing time Monday-Friday 09:00-12:00
 *   and 14:00-18:00 excluding Chinese public holidays; other times are off-peak.
 *
 * Context-cache hit prices use each provider's documented ratio; explicit
 * cache creation (cacheWriteTokens) is approximated at the standard input
 * price. The helper is dependency-free: the projection service only calls
 * `.parse()` on the state and view schemas at runtime.
 */

import { MODEL_PRICES } from './prices.js'
import { DEEPSEEK_OFFICIAL_MODEL_ALIASES, DEEPSEEK_OFFICIAL_PRICES } from './deepseek-official-prices.js'

const OFFICIAL_PROVIDERS = new Set(['deepseek-official', 'deepseek-account'])
const QIANWEN_PROVIDER = 'qianwenaiapi'

// Chinese public holidays in 2026 that fall on Monday-Friday. Weekends are
// already off-peak; later years fall back to the weekday/weekend rule because
// their official schedules are not listed here.
const HOLIDAYS_2026 = new Set([
  '2026-01-01',
  '2026-01-02',
  '2026-02-16',
  '2026-02-17',
  '2026-02-18',
  '2026-02-19',
  '2026-02-20',
  '2026-02-23',
  '2026-04-06',
  '2026-05-01',
  '2026-05-04',
  '2026-05-05',
  '2026-06-19',
  '2026-09-25',
  '2026-10-01',
  '2026-10-02',
  '2026-10-05',
  '2026-10-06',
  '2026-10-07',
])

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNonNegative(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function beijingTime(time) {
  if (typeof time !== 'number' || !Number.isFinite(time)) return null
  // Add eight hours, then read UTC fields as Beijing wall-clock fields.
  return new Date(time + 8 * 3600_000)
}

function isQianwenBusyTime(time) {
  const beijing = beijingTime(time)
  if (beijing === null) return false
  const hour = beijing.getUTCHours()
  return hour >= 8 && hour < 22
}

function isOfficialPeakTime(time) {
  const beijing = beijingTime(time)
  if (beijing === null) return false
  const day = beijing.getUTCDay()
  if (day === 0 || day === 6) return false
  const date = `${beijing.getUTCFullYear()}-${String(beijing.getUTCMonth() + 1).padStart(2, '0')}-${String(beijing.getUTCDate()).padStart(2, '0')}`
  if (HOLIDAYS_2026.has(date)) return false
  const hour = beijing.getUTCHours()
  return (hour >= 9 && hour < 12) || (hour >= 14 && hour < 18)
}

function bucketsOf(usage) {
  if (!isObject(usage)) return null
  const token = (value) => (isFiniteNonNegative(value) ? value : 0)
  return {
    uncachedInputTokens: token(usage.inputTokens),
    outputTokens: token(usage.outputTokens),
    cacheReadTokens: token(usage.cacheReadTokens),
    cacheWriteTokens: token(usage.cacheWriteTokens),
  }
}

function usageFromEvent(event) {
  if (!event || !isObject(event.data)) return null
  if (event.type === 'assistant/message' && event.data.usage !== undefined) {
    return bucketsOf(event.data.usage)
  }
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return null
  const stream = event.data.stream
  if (!Array.isArray(stream)) return null
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record && record.type === 'chunk' && record.chunk && record.chunk.type === 'usage') {
      return bucketsOf(record.chunk.usage)
    }
  }
  return null
}

function sourceFromEvent(event) {
  if (event && event.type === 'assistant/message' && isObject(event.data)) {
    const source = event.data.message && event.data.message.source
    if (source && typeof source === 'object') return source
  }
  return null
}

function modelFromEvent(event, fallback) {
  const source = sourceFromEvent(event)
  if (source && typeof source.model === 'string' && source.model.length > 0) return source.model
  return fallback
}

function providerFromEvent(event, fallback) {
  const source = sourceFromEvent(event)
  if (source && typeof source.provider === 'string' && source.provider.length > 0) return source.provider
  return fallback
}

function lookupQianwenPrice(model, fallback) {
  for (const candidate of [model, fallback]) {
    if (typeof candidate !== 'string' || candidate.length === 0) continue
    if (Object.hasOwn(MODEL_PRICES, candidate)) return MODEL_PRICES[candidate]
    // Some adapters include a provider prefix on an otherwise exact model id.
    // Keep slash-containing ids such as "kimi/kimi-k3" exact first above.
    if (candidate.includes('/')) {
      const short = candidate.slice(candidate.lastIndexOf('/') + 1)
      if (Object.hasOwn(MODEL_PRICES, short)) return MODEL_PRICES[short]
    }
  }
  return null
}

function lookupOfficialPrice(model, fallback) {
  for (const candidate of [model, fallback]) {
    if (typeof candidate !== 'string' || candidate.length === 0) continue
    const lower = candidate.toLowerCase()
    let family = DEEPSEEK_OFFICIAL_MODEL_ALIASES[lower]
    if (family === undefined && lower.includes('/')) {
      family = DEEPSEEK_OFFICIAL_MODEL_ALIASES[lower.slice(lower.lastIndexOf('/') + 1)]
    }
    if (family !== undefined) return DEEPSEEK_OFFICIAL_PRICES[family]
  }
  return null
}

function isOfficialProvider(provider) {
  return OFFICIAL_PROVIDERS.has(provider)
}

function normalizePriceRule(provider, model, table, rule) {
  const ratio = typeof rule.cacheRatio === 'number' ? rule.cacheRatio : 0.2
  const explicitCacheHit = typeof rule.cacheHit === 'number' ? rule.cacheHit : null
  const point = (input, output) => ({
    input,
    output,
    cacheHit: Number((explicitCacheHit !== null ? explicitCacheHit : input * ratio).toFixed(10)),
  })
  const base = {
    provider,
    model,
    table,
    currency: 'CNY',
    unit: 1_000_000,
    cacheRatio: explicitCacheHit === null ? ratio : null,
  }
  if (rule.peak !== undefined) {
    return {
      ...base,
      flat: null,
      tiers: null,
      peak: {
        busy: point(rule.peak.busy.input, rule.peak.busy.output),
        offPeak: point(rule.peak.offPeak.input, rule.peak.offPeak.output),
      },
    }
  }
  if (rule.tiers !== undefined) {
    return {
      ...base,
      flat: null,
      peak: null,
      tiers: rule.tiers.map((tier) => ({
        maxInput: tier.maxInput,
        ...point(tier.input, tier.output),
      })),
    }
  }
  return {
    ...base,
    peak: null,
    tiers: null,
    flat: point(rule.input, rule.output),
  }
}

/**
 * Describe the list-price rule for one provider/model, or null when the
 * provider or model has no recorded price. The object is plain JSON and uses
 * CNY per 1M tokens.
 */
export function describePriceRule(provider, model) {
  if (isOfficialProvider(provider)) {
    const rule = lookupOfficialPrice(model, null)
    return rule === null ? null : normalizePriceRule(provider, model, 'official', rule)
  }
  if (provider === QIANWEN_PROVIDER) {
    const rule = lookupQianwenPrice(model, null)
    return rule === null ? null : normalizePriceRule(provider, model, 'qianwen', rule)
  }
  return null
}

/**
 * Price one usage sample.
 * @returns CNY amount, or null when the rule is unavailable.
 */
function costForUsage(usage, rule, time, isPeakTime) {
  if (rule === null) return null

  const totalInput = usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
  let tier = rule
  if (rule.tiers !== undefined) {
    tier = rule.tiers.find((candidate) => totalInput <= candidate.maxInput) ?? rule.tiers[rule.tiers.length - 1]
  }

  let input
  let output
  if (rule.peak !== undefined) {
    const period = isPeakTime(time) ? rule.peak.busy : rule.peak.offPeak
    input = period.input
    output = period.output
  } else {
    input = tier.input
    output = tier.output
  }

  const cacheHit = rule.cacheHit !== undefined
    ? rule.cacheHit
    : input * (rule.cacheRatio ?? 0.2)

  return (
    usage.uncachedInputTokens * input
    + usage.cacheReadTokens * cacheHit
    + usage.cacheWriteTokens * input
    + usage.outputTokens * output
  ) / 1_000_000
}

function contributionFor(usage, provider, model, fallbackProvider, fallbackModel, time) {
  const effectiveProvider = provider || fallbackProvider
  if (isOfficialProvider(effectiveProvider)) {
    const rule = lookupOfficialPrice(model, fallbackModel)
    const cny = costForUsage(usage, rule, time, isOfficialPeakTime)
    return cny === null ? { cny: 0, unpriced: true } : { cny, unpriced: false }
  }
  if (effectiveProvider === QIANWEN_PROVIDER) {
    const rule = lookupQianwenPrice(model, fallbackModel)
    const cny = costForUsage(usage, rule, time, isQianwenBusyTime)
    return cny === null ? { cny: 0, unpriced: true } : { cny, unpriced: false }
  }
  return { cny: 0, unpriced: true }
}

function initialState() {
  return {
    costCny: 0,
    view: { cny: 0, unpriced: false, provider: null, model: null },
    currentProvider: null,
    currentModel: null,
    unpricedSamples: 0,
    last: null,
  }
}

function validLast(value) {
  return value === null || (
    isObject(value)
    && typeof value.turn === 'number'
    && typeof value.step === 'number'
    && isFiniteNonNegative(value.cny)
    && typeof value.unpriced === 'boolean'
  )
}

function validState(value) {
  return isObject(value)
    && isFiniteNonNegative(value.costCny)
    && isObject(value.view)
    && isFiniteNonNegative(value.view.cny)
    && typeof value.view.unpriced === 'boolean'
    && (value.view.provider === null || typeof value.view.provider === 'string')
    && (value.view.model === null || typeof value.view.model === 'string')
    && (value.currentProvider === null || typeof value.currentProvider === 'string')
    && (value.currentModel === null || typeof value.currentModel === 'string')
    && Number.isInteger(value.unpricedSamples)
    && value.unpricedSamples >= 0
    && validLast(value.last)
}

const costStateSchema = {
  parse(value) {
    if (!validState(value)) throw new Error('dshBalanceProjectBarCost: invalid state')
    return value
  },
}

const costViewSchema = {
  parse(value) {
    if (!isObject(value)
      || !isFiniteNonNegative(value.cny)
      || typeof value.unpriced !== 'boolean'
      || !(value.provider === null || typeof value.provider === 'string')
      || !(value.model === null || typeof value.model === 'string')) {
      throw new Error('dshBalanceProjectBarCost: invalid view')
    }
    return value
  },
}

/** Session projection that estimates the current conversation's spend. */
export const costProjectionDefinition = {
  key: 'dshBalanceProjectBarCost',
  stateVersion: 3,
  stateSchema: costStateSchema,
  init: () => initialState(),
  apply: (state, event) => {
    if (event.type === 'request/header') {
      const config = event.data?.header?.config
      const provider = typeof config?.provider === 'string' && config.provider.length > 0
        ? config.provider
        : state.currentProvider
      const model = typeof config?.model === 'string' && config.model.length > 0
        ? config.model
        : state.currentModel
      if (provider === state.currentProvider && model === state.currentModel) return state
      return {
        ...state,
        currentProvider: provider,
        currentModel: model,
        view: { ...state.view, provider, model },
      }
    }

    if (event.type === 'llm/retry-started') {
      const last = state.last
      if (last !== null && last.turn === event.data?.turn && last.step === event.data?.step) {
        return { ...state, last: null }
      }
      return state
    }

    if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return state

    const usage = usageFromEvent(event)
    if (usage === null) return state

    const turn = typeof event.data?.turn === 'number' ? event.data.turn : -1
    const step = typeof event.data?.step === 'number' ? event.data.step : -1
    const provider = providerFromEvent(event, state.currentProvider)
    const model = modelFromEvent(event, state.currentModel)
    const contribution = contributionFor(
      usage,
      provider,
      model,
      state.currentProvider,
      state.currentModel,
      event.time,
    )
    const previous = state.last !== null
      && state.last.turn === turn
      && state.last.step === step
      ? state.last
      : null

    const costCny = Math.max(0, state.costCny - (previous?.cny ?? 0) + contribution.cny)
    const unpricedSamples = Math.max(
      0,
      state.unpricedSamples - (previous?.unpriced ? 1 : 0) + (contribution.unpriced ? 1 : 0),
    )
    const unpriced = unpricedSamples > 0
    const changed = costCny !== state.costCny
      || unpriced !== state.view.unpriced
      || provider !== state.view.provider
      || model !== state.view.model
    const view = changed ? { cny: costCny, unpriced, provider, model } : state.view

    return {
      ...state,
      costCny,
      view,
      currentProvider: provider,
      currentModel: model,
      unpricedSamples,
      last: { turn, step, cny: contribution.cny, unpriced: contribution.unpriced },
    }
  },
  wire: {
    viewSchema: costViewSchema,
    view: (state) => state.view,
    summary: false,
  },
}
