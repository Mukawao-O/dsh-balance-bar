/**
 * Host half of dsh-balance-project-bar.
 *
 * Reads the account balance of the current model provider:
 * - qianwenaiapi: official Qianwen AI Platform CLI (management login).
 * - deepseek-official: DeepSeek official /user/balance via DEEPSEEK_API_KEY.
 * It serves the result to the Web client on an authenticated same-origin route
 * and registers the session-cost projection.
 */

import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { costProjectionDefinition, describePriceRule } from './cost.js'

const CACHE_TTL_MS = 30_000
const FORCE_COOLDOWN_MS = 2_000
const CLI_TIMEOUT_MS = 20_000
const DEEPSEEK_REQUEST_TIMEOUT_MS = 10_000
const CLI_MODULE_PATH = ['node_modules', '@qianwenai', 'qianwen-cli', 'dist', 'bin', 'qianwen.js']
const DEEPSEEK_BALANCE_URL = 'https://api.deepseek.com/user/balance'
const QIANWEN_PROVIDER = 'qianwenaiapi'
const DEEPSEEK_PROVIDER = 'deepseek-official'
const SUPPORTED_PROVIDERS = new Set([QIANWEN_PROVIDER, DEEPSEEK_PROVIDER])
const PRICING_PROVIDERS = new Set([QIANWEN_PROVIDER, DEEPSEEK_PROVIDER, 'deepseek-account'])

export const inject = ['webServer', 'sessionProjections']

function resolveQianwenCli() {
  const candidates = []
  if (process.env.QIANWEN_CLI_PATH) candidates.push(process.env.QIANWEN_CLI_PATH)
  if (process.env.APPDATA) candidates.push(join(process.env.APPDATA, 'npm', ...CLI_MODULE_PATH))
  if (process.env.npm_config_prefix) {
    candidates.push(join(process.env.npm_config_prefix, 'lib', ...CLI_MODULE_PATH))
    candidates.push(join(process.env.npm_config_prefix, ...CLI_MODULE_PATH))
  }
  candidates.push(join(homedir(), '.npm-global', 'lib', ...CLI_MODULE_PATH))
  candidates.push(join('/usr/local/lib', ...CLI_MODULE_PATH))
  for (const candidate of candidates) {
    if (!candidate) continue
    try {
      if (existsSync(candidate)) return candidate
    } catch {
      // Ignore an invalid override and keep looking.
    }
  }
  return null
}

function runQianwenCli(args) {
  return new Promise((resolve) => {
    const cli = resolveQianwenCli()
    if (cli === null) {
      resolve({ ok: false, error: 'qianwen-cli-missing' })
      return
    }

    let child
    try {
      child = spawn(process.execPath, [cli, ...args], {
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch {
      resolve({ ok: false, error: 'qianwen-cli-failed' })
      return
    }

    let stdout = ''
    let stderr = ''
    let settled = false
    let timer = null
    const finish = (payload) => {
      if (settled) return
      settled = true
      if (timer !== null) clearTimeout(timer)
      resolve(payload)
    }
    timer = setTimeout(() => {
      try {
        child.kill()
      } catch {
        // The process may already have exited.
      }
      finish({ ok: false, error: 'qianwen-timeout' })
    }, CLI_TIMEOUT_MS)

    if (child.stdout) {
      child.stdout.setEncoding('utf8')
      child.stdout.on('data', (chunk) => {
        if (stdout.length < 1_000_000) stdout += chunk
      })
    }
    if (child.stderr) {
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk) => {
        if (stderr.length < 500_000) stderr += chunk
      })
    }
    child.on('error', () => finish({ ok: false, error: 'qianwen-cli-failed' }))
    child.on('close', (code) => {
      if (settled) return
      if (code !== 0) {
        const output = `${stdout}\n${stderr}`
        if (code === 2 || /AUTH_REQUIRED|not logged in|unauthori[sz]ed|authentication/i.test(output)) {
          finish({ ok: false, error: 'qianwen-auth-required' })
        } else {
          finish({ ok: false, error: 'qianwen-cli-failed' })
        }
        return
      }
      finish({ ok: true, stdout, stderr })
    })
  })
}

function parseJson(stdout) {
  try {
    return JSON.parse(String(stdout).replace(/^\uFEFF/, '').trim())
  } catch {
    return undefined
  }
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function fixedAmount(number) {
  return Number.isFinite(number) ? String(Number(number.toFixed(6))) : ''
}

async function queryQianwenBalance() {
  const [balanceResult, authResult, couponResult] = await Promise.all([
    runQianwenCli(['billing', 'balance', 'summary', '--format', 'json']),
    runQianwenCli(['auth', 'status', '--format', 'json']),
    // The Aliyun console "我的权益" ("Benefit") dashboard shows the remaining
    // balance of active vouchers; read the same account data through the CLI.
    runQianwenCli(['benefit', 'coupon', '--all', '--status', 'active', '--type', 'voucher', '--format', 'json']),
  ])

  const raw = balanceResult.ok ? parseJson(balanceResult.stdout) : undefined
  const balanceValid = raw !== null
    && typeof raw === 'object'
    && !Array.isArray(raw)
    && raw.availableAmount !== undefined
  const couponRaw = couponResult.ok ? parseJson(couponResult.stdout) : undefined
  const couponItems = couponRaw
    && typeof couponRaw === 'object'
    && Array.isArray(couponRaw.items)
    ? couponRaw.items
    : null

  if (!balanceValid && couponItems === null) {
    if (!balanceResult.ok) return balanceResult
    return { ok: false, error: 'qianwen-invalid-response' }
  }

  let accountId = null
  if (authResult.ok) {
    const auth = parseJson(authResult.stdout)
    if (auth && auth.authenticated === true && auth.user && typeof auth.user.aliyunId === 'string') {
      accountId = auth.user.aliyunId
    }
  }

  let currency = balanceValid && typeof raw.currency === 'string' && raw.currency.length > 0
    ? raw.currency
    : null
  if (!currency && couponItems !== null) {
    const first = couponItems.find((item) => item && typeof item.currency === 'string' && item.currency.length > 0)
    if (first) currency = first.currency
  }
  currency = currency || 'CNY'

  const vouchers = couponItems === null
    ? null
    : couponItems.filter((item) => item
      && item.type === 'voucher'
      && (typeof item.currency !== 'string' || item.currency === currency))
  let voucherAmount = null
  let voucherCount = null
  let voucherExpiry = null
  if (vouchers !== null) {
    voucherAmount = 0
    voucherCount = 0
    for (const item of vouchers) {
      const remaining = finiteNumber(item.remainAmount)
      if (remaining !== null) voucherAmount += remaining
      voucherCount += 1
      const expiry = typeof item.endTime === 'string' ? Date.parse(item.endTime) : Number.NaN
      if (Number.isFinite(expiry) && (voucherExpiry === null || expiry < voucherExpiry)) {
        voucherExpiry = expiry
      }
    }
  }

  const cashAmount = balanceValid ? finiteNumber(raw.cashAmount) : null
  const availableAmount = balanceValid ? finiteNumber(raw.availableAmount) : null
  // The console shows the voucher's remaining amount as "余额". Include cash
  // too so the same primary figure remains useful when the account has both.
  const totalBalance = voucherAmount !== null
    ? voucherAmount + (cashAmount ?? availableAmount ?? 0)
    : availableAmount
  const totalBalanceText = fixedAmount(totalBalance)
  const voucherAmountText = voucherAmount === null ? null : fixedAmount(voucherAmount)
  const voucherObservedAt = couponRaw && typeof couponRaw.observedAt === 'string'
    ? couponRaw.observedAt
    : null
  const asOf = balanceValid && typeof raw.asOf === 'string'
    ? raw.asOf
    : (voucherObservedAt ?? new Date().toISOString())

  return {
    ok: true,
    provider: QIANWEN_PROVIDER,
    source: 'qianwen-cli',
    // The CLI has no isAvailable flag; it reports the account snapshot
    // directly. Do not infer an account-wide availability from zero yuan.
    isAvailable: true,
    balances: [{
      currency,
      totalBalance: totalBalanceText,
      grantedBalance: '',
      toppedUpBalance: '',
    }],
    qianwen: {
      availableAmount: availableAmount === null ? null : fixedAmount(availableAmount),
      cashAmount: cashAmount === null ? null : fixedAmount(cashAmount),
      creditAmount: balanceValid ? raw.creditAmount ?? null : null,
      refundLedgerAmount: balanceValid ? raw.refundLedgerAmount ?? null : null,
      currentMonthUnclearedAmount: balanceValid ? raw.currentMonthUnclearedAmount ?? null : null,
      historyUnclearedAmount: balanceValid ? raw.historyUnclearedAmount ?? null : null,
      asOf,
      extendAccountBookList: balanceValid ? raw.extendAccountBookList ?? null : null,
      accountId,
      voucherAmount: voucherAmountText,
      voucherCount,
      voucherCurrency: voucherAmountText === null ? null : currency,
      voucherExpiry: voucherExpiry === null ? null : new Date(voucherExpiry).toISOString(),
      voucherObservedAt,
    },
    fetchedAt: Date.now(),
  }
}

async function queryDeepSeekOfficialBalance(ctx) {
  const credentials = ctx.get('credentials')
  if (credentials === undefined) {
    return { ok: false, error: 'credentials-unavailable' }
  }
  const resolved = await credentials.resolve('DEEPSEEK_API_KEY')
  if (resolved === undefined || !resolved.value) {
    return { ok: false, error: 'api-key-missing' }
  }
  let response
  try {
    response = await fetch(DEEPSEEK_BALANCE_URL, {
      headers: {
        authorization: `Bearer ${resolved.value}`,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(DEEPSEEK_REQUEST_TIMEOUT_MS),
    })
  } catch {
    return { ok: false, error: 'network' }
  }
  if (!response.ok) {
    return { ok: false, error: `http-${response.status}` }
  }
  let raw
  try {
    raw = await response.json()
  } catch {
    return { ok: false, error: 'invalid-response' }
  }
  const infos = Array.isArray(raw?.balance_infos) ? raw.balance_infos : []
  const balances = infos.map((info) => ({
    currency: typeof info.currency === 'string' ? info.currency : '',
    totalBalance: String(info.total_balance ?? ''),
    grantedBalance: String(info.granted_balance ?? ''),
    toppedUpBalance: String(info.topped_up_balance ?? ''),
  }))
  return {
    ok: true,
    provider: DEEPSEEK_PROVIDER,
    source: 'deepseek-official',
    isAvailable: raw?.is_available === true,
    balances,
    fetchedAt: Date.now(),
  }
}

function resolveProvider(ctx, requested) {
  if (typeof requested === 'string' && requested.length > 0) return requested
  const service = ctx.get('agentDefaultModel')
  if (service && typeof service.currentSelection === 'function') {
    try {
      const selection = service.currentSelection()
      if (selection && typeof selection.provider === 'string' && selection.provider.length > 0) {
        return selection.provider
      }
    } catch {
      // Fall through to the unsupported-provider response.
    }
  }
  return null
}

function resolveModelSelection(ctx, requestedProvider, requestedModel) {
  let provider = typeof requestedProvider === 'string' && requestedProvider.length > 0
    ? requestedProvider
    : null
  let model = typeof requestedModel === 'string' && requestedModel.length > 0
    ? requestedModel
    : null
  if (provider === null || model === null) {
    const service = ctx.get('agentDefaultModel')
    if (service && typeof service.currentSelection === 'function') {
      try {
        const selection = service.currentSelection()
        if (provider === null && selection && typeof selection.provider === 'string' && selection.provider.length > 0) {
          provider = selection.provider
        }
        if (model === null && selection && typeof selection.model === 'string' && selection.model.length > 0) {
          model = selection.model
        }
      } catch {
        // Keep the explicitly requested values.
      }
    }
  }
  return { provider, model }
}

export async function apply(ctx) {
  const costHandle = await ctx.sessionProjections.register(costProjectionDefinition)

  const caches = new Map()
  const inflights = new Map()
  const lastForce = new Map()

  async function queryBalance(provider) {
    if (provider === QIANWEN_PROVIDER) return queryQianwenBalance()
    if (provider === DEEPSEEK_PROVIDER) return queryDeepSeekOfficialBalance(ctx)
    return { ok: false, error: 'provider-unsupported' }
  }

  async function getBalance(provider, force) {
    const now = Date.now()
    const cached = caches.get(provider) ?? null
    if (!force && cached !== null && now - cached.at < CACHE_TTL_MS) {
      return cached.payload
    }
    if (force && cached !== null && now - (lastForce.get(provider) ?? 0) < FORCE_COOLDOWN_MS) {
      return cached.payload
    }
    if (force) lastForce.set(provider, now)
    let inflight = inflights.get(provider) ?? null
    if (inflight === null) {
      inflight = queryBalance(provider)
        .then((payload) => {
          if (payload.ok) caches.set(provider, { at: Date.now(), payload })
          return payload
        })
        .finally(() => {
          inflights.delete(provider)
        })
      inflights.set(provider, inflight)
    }
    return inflight
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-balance-project-bar/balance',
    auth: 'required',
    async handler(req, res) {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      let payload
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1')
        const provider = resolveProvider(ctx, url.searchParams.get('provider'))
        payload = SUPPORTED_PROVIDERS.has(provider)
          ? await getBalance(provider, url.searchParams.get('force') === '1')
          : { ok: false, error: 'provider-unsupported' }
      } catch {
        payload = { ok: false, error: 'internal' }
      }
      const body = JSON.stringify(payload)
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'content-length': Buffer.byteLength(body),
      })
      res.end(body)
    },
  }), 'dsh-balance-project-bar: balance route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-balance-project-bar/pricing',
    auth: 'required',
    async handler(req, res) {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      let payload
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1')
        const selection = resolveModelSelection(
          ctx,
          url.searchParams.get('provider'),
          url.searchParams.get('model'),
        )
        if (selection.provider === null || !PRICING_PROVIDERS.has(selection.provider)) {
          payload = { ok: false, error: 'provider-unsupported' }
        } else {
          payload = {
            ok: true,
            provider: selection.provider,
            model: selection.model,
            rule: selection.model === null ? null : describePriceRule(selection.provider, selection.model),
          }
        }
      } catch {
        payload = { ok: false, error: 'internal' }
      }
      const body = JSON.stringify(payload)
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'content-length': Buffer.byteLength(body),
      })
      res.end(body)
    },
  }), 'dsh-balance-project-bar: pricing route')

  // A newly installed plugin registers its projection after the client may
  // already have received its session baseline. Until the next session event
  // publishes that unit, the client has no cost value. This route lets the
  // client hydrate that value immediately instead of waiting for an event.
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-balance-project-bar/cost',
    auth: 'required',
    async handler(req, res) {
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      let payload
      try {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1')
        const sessionId = url.searchParams.get('sessionId')
        const sessions = ctx.get('sessions')
        const session = typeof sessionId === 'string' && sessionId.length > 0
          && sessions && typeof sessions.get === 'function'
          ? sessions.get(sessionId)
          : undefined
        if (!session) {
          payload = { ok: false, error: 'session-unavailable' }
        } else {
          const state = costHandle.stateOf(session)
          const view = costProjectionDefinition.wire.viewSchema.parse(
            costProjectionDefinition.wire.view(state),
          )
          payload = { ok: true, view }
        }
      } catch {
        payload = { ok: false, error: 'internal' }
      }
      const body = JSON.stringify(payload)
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'content-length': Buffer.byteLength(body),
      })
      res.end(body)
    },
  }), 'dsh-balance-project-bar: cost route')
}
