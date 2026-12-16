window.__ModuleLoader__.load({
  id: 'dsh-balance-project-bar',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const createPortal = ReactDOM.createPortal ?? (ReactDOM.default && ReactDOM.default.createPortal)
    const h = React.createElement
    const NS = 'dsh-balance-project-bar'
    const QIANWEN_PROVIDER = 'qianwenaiapi'
    const OFFICIAL_PROVIDERS = new Set(['deepseek-official', 'deepseek-account'])

    function isOfficialProvider(provider) {
      return OFFICIAL_PROVIDERS.has(provider)
    }

    function balanceUrl(provider, force) {
      const params = new URLSearchParams()
      if (provider) params.set('provider', provider)
      if (force) params.set('force', '1')
      const query = params.toString()
      return `/dsh-balance-project-bar/balance${query ? `?${query}` : ''}`
    }

    function pricingUrl(provider, model) {
      const params = new URLSearchParams()
      if (provider) params.set('provider', provider)
      if (model) params.set('model', model)
      const query = params.toString()
      return `/dsh-balance-project-bar/pricing${query ? `?${query}` : ''}`
    }

    const CSS = `
.dsb-anchor{display:inline-flex;min-width:0;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.dsb-pill{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;max-width:100%;padding:1px 8px;border:none;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary,#6b7280));font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;cursor:pointer}
.dsb-pill:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12)));color:var(--dsw-alias-label-secondary,#4b5563)}
.dsb-pill[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12)));color:var(--dsw-alias-label-secondary,#4b5563)}
.dsb-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2563eb);outline-offset:1px}
.dsb-pill[aria-busy="true"]{cursor:progress}
.dsb-pill[aria-busy="true"] .dsb-label{opacity:.65}
.dsb-pill.dsb-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsb-pill.dsb-warn{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dsb-icon{display:block;width:14px;height:14px;flex:none}
.dsb-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsb-sep{color:var(--dsw-alias-separator-primary);margin:0 6px}
.dsb-panel{position:fixed;z-index:1100;box-sizing:border-box;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:min(440px,calc(100vw - 24px));padding:16px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay));backdrop-filter:var(--dsw-menu-backdrop-filter,none);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent,0 8px 24px rgba(0,0,0,.28));font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:default;max-height:calc(100dvh - 12px - max(12px,var(--dsh-frame-overlay-top,12px)));overflow-x:hidden;overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);position-area:none;top:max(12px,var(--dsh-frame-overlay-top,12px));bottom:calc(anchor(top) + 8px);left:anchor(left);right:12px;position-try-fallbacks:--dsb-pos-window,--dsb-pos-opposite,--dsb-pos-wide-opposite,--dsb-pos-tall,--dsb-pos-viewport;align-self:end;justify-self:start;height:fit-content;min-height:0;margin:0;outline:none}
.dsb-section+.dsb-section{margin-top:16px}
.dsb-panel-title{display:flex;justify-content:space-between;gap:16px;margin-bottom:8px;color:var(--dsw-alias-label-primary);font-weight:500}
.dsb-panel-rule{margin-bottom:10px;border-top:0.5px solid var(--dsw-alias-border-l2)}
.dsb-panel-title-value{font-variant-numeric:tabular-nums}
.dsb-panel-title-label{display:inline-flex;align-items:center;gap:6px;min-width:0}
.dsb-panel-title-label svg{width:14px;height:14px;flex:none}
.dsb-details{display:grid;grid-template-columns:minmax(76px,auto) minmax(0,1fr);gap:6px 16px;margin:0;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.dsb-details dt,.dsb-details dd{min-width:0;margin:0}
.dsb-details dd{color:var(--dsw-alias-label-secondary,var(--dsw-alias-label-primary));font-variant-numeric:tabular-nums;text-align:right;overflow-wrap:anywhere}
.dsb-panel-footer{margin-top:12px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;overflow-wrap:anywhere}
.dsb-panel-footer p{margin:4px 0 0}
.dsb-panel-error{color:var(--dsw-alias-state-error-primary)}
@position-try --dsb-pos-window{position-area:none;top:max(12px,var(--dsh-frame-overlay-top,12px));bottom:calc(anchor(top) + 8px);left:12px;right:12px;margin:0;align-self:safe end;justify-self:safe end}
@position-try --dsb-pos-opposite{top:calc(anchor(bottom) + 8px);bottom:12px;align-self:start}
@position-try --dsb-pos-wide-opposite{top:calc(anchor(bottom) + 8px);bottom:12px;left:12px;right:12px;align-self:start;justify-self:safe end}
@position-try --dsb-pos-tall{position-area:none;top:max(12px,var(--dsh-frame-overlay-top,12px));bottom:12px;left:anchor(left);right:12px;margin:0;align-self:safe start;justify-self:start}
@position-try --dsb-pos-viewport{position-area:none;inset:max(12px,var(--dsh-frame-overlay-top,12px)) 12px 12px;margin:0;align-self:safe start;justify-self:safe end}
`

    function formatAmount(value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return String(value ?? '0')
      return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    }

    function currencySymbol(currency) {
      if (currency === 'CNY') return '¥'
      if (currency === 'USD') return '$'
      return currency ? `${currency} ` : ''
    }

    function formatCost(value) {
      const n = Number(value)
      if (!Number.isFinite(n) || n <= 0) return '0.00'
      if (n >= 1) return n.toFixed(2)
      if (n >= 0.01) return n.toFixed(3)
      return n.toFixed(4)
    }

    function formatExactTokens(value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return String(value ?? '0')
      return n.toLocaleString(undefined, { maximumFractionDigits: 0 })
    }

    function formatPrice(value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return '—'
      if (n >= 1) return n.toFixed(2)
      const fixed = n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
      if (fixed === '' || fixed === '0') return '0.00'
      const parts = fixed.split('.')
      if (parts.length === 1) return `${fixed}.00`
      if (parts[1].length === 1) return `${fixed}0`
      return fixed
    }

    function formatPercentRatio(ratio) {
      const n = Number(ratio) * 100
      if (!Number.isFinite(n)) return '—'
      if (n >= 10) return `${n.toFixed(1).replace(/\.0$/, '')}%`
      return `${n.toFixed(2).replace(/\.?0+$/, '')}%`
    }

    function formatTokenLimit(value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return String(value ?? '')
      if (n >= 1e6) return `${Number((n / 1e6).toFixed(2))}M`
      if (n >= 1e3) return `${Number((n / 1e3).toFixed(2))}K`
      return String(n)
    }

    function formatDateTime(ts) {
      const date = new Date(ts)
      if (Number.isNaN(date.getTime())) return ''
      return date.toLocaleString(undefined, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    }

    function chooseBalance(balances) {
      if (!Array.isArray(balances) || balances.length === 0) return null
      return balances.find((item) => item && item.currency === 'CNY') || balances[0]
    }

    function cacheHitPercent(usage) {
      const input = usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
      if (input <= 0) return null
      const percent = (usage.cacheReadTokens / input) * 100
      if (percent >= 99.95 && percent < 100) return `${percent.toFixed(2)}%`
      return `${percent.toFixed(1).replace(/\.0$/, '')}%`
    }

    function errorText(code, t) {
      if (code === 'api-key-missing') return t('errorApiKey')
      if (code === 'credentials-unavailable') return t('errorCredentials')
      if (code === 'network') return t('errorNetwork')
      if (code === 'invalid-response') return t('errorResponse')
      if (code === 'qianwen-auth-required') return t('errorQianwenAuthRequired')
      if (code === 'qianwen-cli-missing') return t('errorQianwenCliMissing')
      if (code === 'qianwen-timeout') return t('errorQianwenTimeout')
      if (code === 'qianwen-cli-failed') return t('errorQianwenFailed')
      if (code === 'qianwen-invalid-response') return t('errorQianwenInvalid')
      if (code === 'provider-unsupported') return t('errorProviderUnsupported')
      const http = code === undefined || code === null ? null : /^HTTP (\d+)$/.exec(String(code))
      if (http !== null) return t('errorHttp', { status: http[1] })
      if (typeof code === 'string' && code.startsWith('http-')) {
        return t('errorHttp', { status: code.slice(5) })
      }
      return code ? String(code) : t('errorUnknown')
    }

    function walletIcon() {
      return h('svg', {
        className: 'dsb-icon',
        viewBox: '0 0 16 16',
        'aria-hidden': true,
      },
        h('rect', {
          x: 1.5,
          y: 3.5,
          width: 13,
          height: 9,
          rx: 2,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
        }),
        h('path', {
          d: 'M1.5 6.5h13',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
        }),
        h('circle', { cx: 11.5, cy: 9, r: 0.9, fill: 'currentColor' })
      )
    }

    function yuanIcon() {
      return h('svg', {
        className: 'dsb-icon',
        viewBox: '0 0 16 16',
        'aria-hidden': true,
      },
        h('circle', {
          cx: 8,
          cy: 8,
          r: 6.2,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
        }),
        h('path', {
          d: 'M5.3 4.4 8 7.4l2.7-3',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M8 7.4v4.2M5.7 8.6h4.6M5.7 10.3h4.6',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
          strokeLinecap: 'round',
        })
      )
    }

    function ruleIcon() {
      return h('svg', {
        className: 'dsb-icon',
        viewBox: '0 0 16 16',
        'aria-hidden': true,
      },
        h('rect', {
          x: 3,
          y: 1.8,
          width: 10,
          height: 12.4,
          rx: 1.6,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
        }),
        h('path', {
          d: 'M5.4 5h5.2M5.4 8h5.2M5.4 11h3.4',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1,
          vectorEffect: 'non-scaling-stroke',
          strokeLinecap: 'round',
        })
      )
    }

    function detailRows(rows) {
      return rows.map((row, index) => h(React.Fragment, { key: `${row.label}-${index}` },
        h('dt', null, row.label),
        h('dd', null, row.value)
      ))
    }

    function usePopover() {
      const [open, setOpen] = React.useState(false)
      const rootRef = React.useRef(null)
      const triggerRef = React.useRef(null)
      const panelRef = React.useRef(null)
      const id = React.useId().replace(/[^\w-]/g, '')
      const anchorName = `--dsh-dsb-${id}`
      const panelId = `dsb-panel-${id}`

      React.useEffect(() => {
        if (!open) return undefined
        panelRef.current?.focus({ preventScroll: true })
        const isOutside = (target) => target instanceof Node
          && rootRef.current?.contains(target) !== true
          && panelRef.current?.contains(target) !== true
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            setOpen(false)
            triggerRef.current?.focus({ preventScroll: true })
          }
        }
        const onPointerDown = (event) => {
          if (isOutside(event.target)) setOpen(false)
        }
        const onClick = (event) => {
          if (isOutside(event.target)) setOpen(false)
        }
        document.addEventListener('keydown', onKeyDown)
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('click', onClick, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown)
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('click', onClick, true)
        }
      }, [open])

      return { open, setOpen, rootRef, triggerRef, panelRef, anchorName, panelId }
    }

    function BalancePill({ useProjection, sessionId, t }) {
      const usage = useProjection('tokenUsage')
      const projectedCost = useProjection('dshBalanceProjectBarCost')
      const [costFallback, setCostFallback] = React.useState(null)
      const fallbackCost = costFallback !== null
        && costFallback.sessionId === sessionId
        ? costFallback.view
        : undefined
      const cost = projectedCost !== undefined && projectedCost !== null
        ? projectedCost
        : (fallbackCost ?? null)
      const modelSelection = useProjection('modelSelection')
      const costProvider = cost !== null
        && typeof cost === 'object'
        && typeof cost.provider === 'string'
        && cost.provider.length > 0
        ? cost.provider
        : null
      const costModel = cost !== null
        && typeof cost === 'object'
        && typeof cost.model === 'string'
        && cost.model.length > 0
        ? cost.model
        : null
      const selectedModel = modelSelection !== null && typeof modelSelection === 'object'
        ? (modelSelection.next ?? modelSelection.lastUsed ?? null)
        : null
      const selectedProvider = selectedModel
        && typeof selectedModel.provider === 'string'
        && selectedModel.provider.length > 0
        ? selectedModel.provider
        : null
      const selectedModelId = selectedModel
        && typeof selectedModel.model === 'string'
        && selectedModel.model.length > 0
        ? selectedModel.model
        : null
      const currentProvider = selectedProvider || costProvider
      const currentModel = selectedModelId || costModel
      const balanceQueryProvider = currentProvider
      const [state, setState] = React.useState({
        status: 'loading',
        data: null,
        error: null,
        refreshing: false,
      })
      const [pricingState, setPricingState] = React.useState({
        status: 'idle',
        rule: null,
        error: null,
        provider: null,
        model: null,
      })
      const refreshSeq = React.useRef(0)
      const { open, setOpen, rootRef, triggerRef, panelRef, anchorName, panelId } = usePopover()

      const applyResult = React.useCallback((payload) => {
        if (payload && payload.ok) {
          setState({ status: 'ok', data: payload, error: null, refreshing: false })
        } else {
          setState((prev) => ({
            status: 'error',
            data: prev.data,
            error: (payload && payload.error) || 'unknown',
            refreshing: false,
          }))
        }
      }, [])

      React.useEffect(() => {
        let cancelled = false
        let timer = null
        refreshSeq.current += 1
        setState({ status: 'loading', data: null, error: null, refreshing: false })
        const load = async (force) => {
          try {
            const response = await fetch(balanceUrl(balanceQueryProvider, force), {
              cache: 'no-store',
              headers: { accept: 'application/json' },
            })
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const payload = await response.json()
            if (!cancelled) applyResult(payload)
          } catch (error) {
            if (!cancelled) {
              setState((prev) => ({
                status: 'error',
                data: prev.data,
                error: error instanceof Error ? error.message : String(error),
                refreshing: false,
              }))
            }
          }
        }
        load(false)
        timer = setInterval(() => {
          if (!document.hidden) load(false)
        }, 60_000)
        const onVisibility = () => {
          if (!document.hidden) load(false)
        }
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          cancelled = true
          if (timer !== null) clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [applyResult, balanceQueryProvider])

      React.useEffect(() => {
        let cancelled = false
        setPricingState({
          status: 'loading',
          rule: null,
          error: null,
          provider: currentProvider,
          model: currentModel,
        })
        fetch(pricingUrl(currentProvider, currentModel), {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
          })
          .then((payload) => {
            if (cancelled) return
            if (payload && payload.ok) {
              setPricingState({
                status: 'ok',
                rule: payload.rule ?? null,
                error: null,
                provider: typeof payload.provider === 'string' && payload.provider.length > 0
                  ? payload.provider
                  : currentProvider,
                model: typeof payload.model === 'string' && payload.model.length > 0
                  ? payload.model
                  : currentModel,
              })
            } else {
              setPricingState({
                status: 'error',
                rule: null,
                error: (payload && payload.error) || 'unknown',
                provider: currentProvider,
                model: currentModel,
              })
            }
          })
          .catch((error) => {
            if (cancelled) return
            setPricingState({
              status: 'error',
              rule: null,
              error: error instanceof Error ? error.message : String(error),
              provider: currentProvider,
              model: currentModel,
            })
          })
        return () => {
          cancelled = true
        }
      }, [currentProvider, currentModel])

      // A plugin installed after a session opened registers its projection
      // after that client's baseline. Hydrate the current cost once from the
      // Host instead of leaving “计算中…” until the next session event.
      React.useEffect(() => {
        if (!sessionId
          || (projectedCost !== undefined && projectedCost !== null)
          || usage === undefined) {
          return undefined
        }
        let cancelled = false
        const controller = new AbortController()
        fetch(`/dsh-balance-project-bar/cost?sessionId=${encodeURIComponent(sessionId)}`, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
          })
          .then((payload) => {
            if (cancelled) return
            if (payload && payload.ok && payload.view && typeof payload.view === 'object') {
              setCostFallback({ sessionId, view: payload.view })
            }
          })
          .catch(() => {})
        return () => {
          cancelled = true
          controller.abort()
        }
      }, [sessionId, projectedCost, usage])

      const onRefresh = () => {
        if (state.refreshing) return
        const seq = refreshSeq.current
        setState((prev) => ({ ...prev, refreshing: true }))
        fetch(balanceUrl(balanceQueryProvider, true), {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
          })
          .then((payload) => {
            if (refreshSeq.current !== seq) return
            applyResult(payload)
          })
          .catch((error) => {
            if (refreshSeq.current !== seq) return
            setState((prev) => ({
              status: 'error',
              data: prev.data,
              error: error instanceof Error ? error.message : String(error),
              refreshing: false,
            }))
          })
      }

      const togglePanel = () => {
        if (open) {
          setOpen(false)
          triggerRef.current?.focus({ preventScroll: true })
          return
        }
        setOpen(true)
        onRefresh()
      }

      const balance = state.data ? chooseBalance(state.data.balances) : null
      const symbol = balance ? currencySymbol(balance.currency) : '¥'
      const total = balance ? formatAmount(balance.totalBalance) : null
      const qianwen = state.data
        && state.data.source === 'qianwen-cli'
        && state.data.qianwen
        && typeof state.data.qianwen === 'object'
        ? state.data.qianwen
        : null
      const balanceProvider = state.data && typeof state.data.provider === 'string'
        ? state.data.provider
        : balanceQueryProvider
      const balanceIsQianwen = qianwen !== null || balanceProvider === QIANWEN_PROVIDER
      const balanceIsOfficial = isOfficialProvider(balanceProvider)
      const balanceProviderLabel = balanceIsQianwen
        ? t('providerQianwen')
        : balanceIsOfficial
          ? t('providerDeepSeek')
          : t('providerUnknown')
      const costKnown = cost !== null
        && typeof cost === 'object'
        && typeof cost.cny === 'number'
        && Number.isFinite(cost.cny)
      const rawCost = costKnown ? cost.cny : null
      const costText = typeof rawCost === 'number' && Number.isFinite(rawCost) && rawCost > 0
        ? `¥${formatCost(rawCost)}`
        : null
      const costUnpriced = cost !== null && typeof cost === 'object' && cost.unpriced === true
      const costAmountText = costText !== null
        ? `${costText}${costUnpriced ? '*' : ''}`
        : null
      const stale = state.status === 'error' && balance !== null
      const low = state.data !== null && !qianwen && state.data.isAvailable === false
      const warn = stale || low

      let balanceLabel
      if (balance) {
        balanceLabel = `${t('balance')} ${symbol}${total}`
        if (stale) balanceLabel += `（${t('stale')}）`
        else if (low) balanceLabel += `（${t('insufficientShort')}）`
      } else if (state.status === 'loading') balanceLabel = `${t('balance')} ${t('loading')}`
      else balanceLabel = `${t('balance')} ${t('unavailable')}`
      if (state.refreshing) balanceLabel += ' …'
      const costLabelText = costAmountText !== null
        ? t('cost', { amount: costAmountText })
        : costUnpriced
          ? t('costUnpricedLabel')
          : null
      const pillAriaLabel = `${balanceLabel}${costLabelText !== null ? ` · ${costLabelText}` : ''}`

      const balanceRows = []
      let balanceSourceValue = balanceProviderLabel
      if (qianwen && qianwen.voucherAmount !== null && qianwen.voucherAmount !== undefined) {
        balanceSourceValue = t('providerAliyunBenefit')
      }
      if (balanceProvider) {
        balanceRows.push({ label: t('balanceSource'), value: balanceSourceValue })
      }
      if (qianwen) {
        if (qianwen.accountId) balanceRows.push({ label: t('qianwenAccount'), value: qianwen.accountId })
        if (qianwen.voucherAmount !== null && qianwen.voucherAmount !== undefined) {
          balanceRows.push({
            label: t('qianwenVoucher'),
            value: `${symbol}${formatAmount(qianwen.voucherAmount)}`,
          })
          const expiry = qianwen.voucherExpiry ? Date.parse(qianwen.voucherExpiry) : Number.NaN
          if (Number.isFinite(expiry)) {
            balanceRows.push({ label: t('qianwenVoucherExpiry'), value: formatDateTime(expiry) })
          }
        }
        const appendAmount = (label, value) => {
          if (value === null || value === undefined || value === '') return
          balanceRows.push({ label, value: `${symbol}${formatAmount(value)}` })
        }
        appendAmount(t('qianwenCash'), qianwen.cashAmount)
        appendAmount(t('qianwenCredit'), qianwen.creditAmount)
        appendAmount(t('qianwenRefund'), qianwen.refundLedgerAmount)
        appendAmount(t('qianwenCurrentUnpaid'), qianwen.currentMonthUnclearedAmount)
        appendAmount(t('qianwenHistoryUnpaid'), qianwen.historyUnclearedAmount)
        if (qianwen.asOf) {
          const asOf = Date.parse(qianwen.asOf)
          if (Number.isFinite(asOf)) balanceRows.push({ label: t('qianwenAsOf'), value: formatDateTime(asOf) })
        }
      } else if (balance) {
        if (balance.toppedUpBalance) {
          balanceRows.push({ label: t('toppedUp'), value: `${symbol}${formatAmount(balance.toppedUpBalance)}` })
        }
        if (balance.grantedBalance) {
          balanceRows.push({ label: t('granted'), value: `${symbol}${formatAmount(balance.grantedBalance)}` })
        }
      }
      if (state.data && state.data.fetchedAt) {
        balanceRows.push({ label: t('updatedLabel'), value: formatDateTime(state.data.fetchedAt) })
      }

      const sessionRows = []
      if (usage) {
        const hit = cacheHitPercent(usage)
        if (hit !== null) sessionRows.push({ label: t('cacheHitLabel'), value: hit })
        sessionRows.push({ label: t('uncachedInputLabel'), value: `${formatExactTokens(usage.uncachedInputTokens)} ${t('tokenSuffix')}` })
        sessionRows.push({ label: t('cacheReadLabel'), value: `${formatExactTokens(usage.cacheReadTokens)} ${t('tokenSuffix')}` })
        if (usage.cacheWriteTokens !== 0) {
          sessionRows.push({ label: t('cacheWriteLabel'), value: `${formatExactTokens(usage.cacheWriteTokens)} ${t('tokenSuffix')}` })
        }
        sessionRows.push({ label: t('outputTokensLabel'), value: `${formatExactTokens(usage.outputTokens)} ${t('tokenSuffix')}` })
      }
      const pricingRows = []
      const displayModel = currentModel
        || (pricingState.model !== null && typeof pricingState.model === 'string' ? pricingState.model : null)
      const displayProvider = currentProvider
        || (pricingState.provider !== null && typeof pricingState.provider === 'string' ? pricingState.provider : null)
      if (displayModel !== null) {
        pricingRows.push({ label: t('currentModelLabel'), value: displayModel })
      }
      if (displayProvider !== null) {
        pricingRows.push({
          label: t('priceBasisLabel'),
          value: isOfficialProvider(displayProvider)
            ? t('priceBasisDeepSeek')
            : displayProvider === QIANWEN_PROVIDER
              ? t('priceBasisQianwen')
              : t('priceBasisUnknown'),
        })
      }
      const pricingRule = pricingState.status === 'ok' ? pricingState.rule : null
      const cacheRatioSuffix = pricingRule
        && pricingRule.cacheRatio !== null
        && pricingRule.cacheRatio !== undefined
        ? `（${formatPercentRatio(pricingRule.cacheRatio)}）`
        : ''
      const priceLine = (price) => t('pricingLine', {
        input: `¥${formatPrice(price.input)}`,
        cache: `¥${formatPrice(price.cacheHit)}${cacheRatioSuffix}`,
        output: `¥${formatPrice(price.output)}`,
      })
      if (pricingRule) {
        if (pricingRule.peak) {
          const busyLabel = t('pricingBusyQianwen')
          const offPeakLabel = t('pricingOffPeakQianwen')
          pricingRows.push({ label: busyLabel, value: priceLine(pricingRule.peak.busy) })
          pricingRows.push({ label: offPeakLabel, value: priceLine(pricingRule.peak.offPeak) })
          pricingRows.push({
            label: t('pricingWindowLabel'),
            value: pricingRule.table === 'official'
              ? t('pricingWindowOfficial')
              : t('pricingWindowQianwen'),
          })
        } else if (pricingRule.tiers) {
          let previousMax = null
          for (const tier of pricingRule.tiers) {
            const label = previousMax === null
              ? `≤ ${formatTokenLimit(tier.maxInput)}`
              : `${formatTokenLimit(previousMax)}–${formatTokenLimit(tier.maxInput)}`
            pricingRows.push({ label, value: priceLine(tier) })
            previousMax = tier.maxInput
          }
          pricingRows.push({ label: t('pricingTierLabel'), value: t('pricingTierNote') })
        } else if (pricingRule.flat) {
          pricingRows.push({ label: t('pricingInput'), value: `¥${formatPrice(pricingRule.flat.input)}` })
          pricingRows.push({
            label: t('pricingCacheHit'),
            value: `¥${formatPrice(pricingRule.flat.cacheHit)}${cacheRatioSuffix}`,
          })
          pricingRows.push({ label: t('pricingOutput'), value: `¥${formatPrice(pricingRule.flat.output)}` })
        }
      } else if (pricingState.status === 'loading') {
        pricingRows.push({ label: t('pricingStatusLabel'), value: t('pricingLoading') })
      } else if (pricingState.status === 'error') {
        pricingRows.push({
          label: t('pricingStatusLabel'),
          value: t('pricingError', { message: errorText(pricingState.error, t) }),
        })
      } else if (pricingState.status === 'ok') {
        pricingRows.push({ label: t('pricingStatusLabel'), value: t('pricingMissing') })
      } else if (displayModel === null) {
        pricingRows.push({ label: t('currentModelLabel'), value: t('modelNotSelected') })
      }
      const showPricing = displayProvider !== null
        || displayModel !== null
        || pricingState.status !== 'idle'
      const pricingTitleValue = pricingRule ? t('pricingUnit') : null
      const showSession = usage !== undefined || costAmountText !== null || costUnpriced
      const balanceTitleValue = balance
        ? `${symbol}${total}`
        : state.status === 'loading'
          ? t('loading')
          : t('unavailable')
      const sessionTitleValue = costKnown
        ? (costUnpriced && !(rawCost > 0)
          ? t('unpricedShort')
          : `≈¥${formatCost(rawCost)}${costUnpriced ? '*' : ''}`)
        : usage !== undefined
          ? t('calculating')
          : null

      const footerNotes = []
      if (state.refreshing) footerNotes.push(h('p', { key: 'refreshing' }, t('refreshing')))
      if (state.status === 'error') {
        footerNotes.push(h('p', { key: 'error', className: 'dsb-panel-error' },
          `${t('error')}: ${errorText(state.error, t)}`))
      }
      if (costUnpriced) {
        footerNotes.push(h('p', { key: 'unpriced' },
          costAmountText === null ? t('costUnpricedOnly') : t('costUnpricedNote')))
      }
      if (low) footerNotes.push(h('p', { key: 'low' }, t('insufficient')))
      const providerPending = selectedProvider !== null
        && costProvider !== null
        && selectedProvider !== costProvider
      const modelPending = selectedModelId !== null
        && costModel !== null
        && selectedModelId !== costModel
      if (providerPending || modelPending) {
        const pendingProviderLabel = selectedProvider === QIANWEN_PROVIDER
          ? t('providerQianwen')
          : isOfficialProvider(selectedProvider)
            ? t('providerDeepSeek')
            : t('providerUnknown')
        const pendingSelection = [pendingProviderLabel, selectedModelId]
          .filter((part) => typeof part === 'string' && part.length > 0)
          .join(' / ')
        footerNotes.push(h('p', { key: 'pending-provider' },
          t('pendingSelectionNote', { selection: pendingSelection })))
      }
      return h('span', { ref: rootRef, className: 'dsb-anchor', style: { anchorName } },
        h('style', null, CSS),
        h('button', {
          ref: triggerRef,
          type: 'button',
          className: `dsb-pill${state.status === 'error' && !balance ? ' dsb-error' : ''}${warn ? ' dsb-warn' : ''}`,
          'aria-label': pillAriaLabel,
          'aria-haspopup': 'dialog',
          'aria-controls': panelId,
          'aria-expanded': open ? 'true' : 'false',
          'aria-busy': state.refreshing ? 'true' : undefined,
          onClick: togglePanel,
        },
          walletIcon(),
          h('span', { className: 'dsb-label' },
            balanceLabel,
            costLabelText !== null && h(React.Fragment, null,
              h('span', { className: 'dsb-sep', 'aria-hidden': true }, '·'),
              costLabelText
            )
          )
        ),
        open && createPortal(
          h('div', {
            id: panelId,
            ref: panelRef,
            tabIndex: -1,
            className: 'dsb-panel',
            role: 'dialog',
            'aria-label': t('panelTitle'),
            'aria-busy': state.refreshing ? 'true' : undefined,
            style: { positionAnchor: anchorName },
          },
            h('div', { className: 'dsb-section' },
              h('div', { className: 'dsb-panel-title' },
                h('span', { className: 'dsb-panel-title-label' }, walletIcon(), t('panelBalanceTitle')),
                h('span', { className: 'dsb-panel-title-value' }, balanceTitleValue)
              ),
              h('div', { className: 'dsb-panel-rule', 'aria-hidden': true }),
              balanceRows.length > 0 && h('dl', { className: 'dsb-details' }, detailRows(balanceRows))
            ),
            showSession && h('div', { className: 'dsb-section' },
              h('div', { className: 'dsb-panel-title' },
                h('span', { className: 'dsb-panel-title-label' }, yuanIcon(), t('panelSessionTitle')),
                sessionTitleValue !== null && h('span', { className: 'dsb-panel-title-value' }, sessionTitleValue)
              ),
              h('div', { className: 'dsb-panel-rule', 'aria-hidden': true }),
              sessionRows.length > 0 && h('dl', { className: 'dsb-details' }, detailRows(sessionRows))
            ),
            showPricing && h('div', { className: 'dsb-section' },
              h('div', { className: 'dsb-panel-title' },
                h('span', { className: 'dsb-panel-title-label' }, ruleIcon(), t('panelPricingTitle')),
                pricingTitleValue !== null && h('span', { className: 'dsb-panel-title-value' }, pricingTitleValue)
              ),
              h('div', { className: 'dsb-panel-rule', 'aria-hidden': true }),
              pricingRows.length > 0 && h('dl', { className: 'dsb-details' }, detailRows(pricingRows))
            ),
            footerNotes.length > 0 && h('div', { className: 'dsb-panel-footer' }, footerNotes)
          ),
          document.body
        )
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, {
          zh: {
            balance: '余额',
            loading: '查询中…',
            unavailable: '不可用',
            total: '总余额',
            toppedUp: '充值',
            granted: '赠金',
            insufficient: '账户余额不足',
            insufficientShort: '余额不足',
            stale: '可能过期',
            balanceSource: '余额来源',
            providerQianwen: '千问AI平台（CLI）',
            providerAliyunBenefit: '阿里云控制台「我的权益」',
            providerDeepSeek: 'DeepSeek 官方 API',
            providerUnknown: '未知供应商',
            balanceSourceQianwen: '余额取阿里云控制台「我的权益」中的代金券剩余金额与现金余额（由千问AI平台官方 CLI 读取）；消费按各次调用所属供应商与模型的 CNY 价目累计。',
            balanceSourceDeepSeek: '余额来自 DeepSeek 官方 API；消费按各次调用所属供应商与模型的 CNY 价目累计。',
            pendingSelectionNote: '模型已切换为 {selection}，下一次调用起按新价目估算',
            currentModelLabel: '当前模型',
            priceBasisLabel: '当前计价价目',
            priceBasisDeepSeek: 'DeepSeek 官方价目',
            priceBasisQianwen: '千问AI平台价目',
            priceBasisUnknown: '未知',
            pricingUnit: 'CNY / 百万 Token',
            pricingInput: '输入价格',
            pricingCacheHit: '缓存命中',
            pricingOutput: '输出价格',
            pricingLine: '输入 {input} · 缓存 {cache} · 输出 {output}',
            pricingBusyQianwen: '忙时',
            pricingOffPeakQianwen: '闲时',
            pricingBusyOfficial: '忙时',
            pricingOffPeakOfficial: '闲时',
            pricingWindowQianwen: '忙时 08:00–22:00，闲时 22:00–08:00（北京时间）',
            pricingWindowOfficial: '忙时：工作日 09:00–12:00、14:00–18:00（北京时间，不含中国法定节假日）；其余为闲时',
            pricingWindowLabel: '时段',
            pricingTierLabel: '阶梯',
            pricingStatusLabel: '价目',
            modelNotSelected: '未选择',
            pricingTierNote: '按单次请求输入 Token 总数选档',
            pricingCacheRatioNote: '缓存命中按输入价的 {percent} 估算',
            pricingCacheWriteNote: '缓存写入按输入价计',
            pricingMissing: '该模型未收录价目，消费无法估算',
            pricingSelectModel: '选择模型后显示计价规则',
            pricingLoading: '读取价目中…',
            pricingError: '价目读取失败：{message}',
            qianwenAvailable: '可用余额',
            qianwenAccount: '登录账号',
            qianwenVoucher: '代金券余额',
            qianwenVoucherExpiry: '代金券到期',
            voucherCountSuffix: '（{count} 张）',
            qianwenCash: '现金余额',
            qianwenCredit: '信控额度',
            qianwenRefund: '信控退款',
            qianwenCurrentUnpaid: '当月欠费',
            qianwenHistoryUnpaid: '历史欠费',
            qianwenAsOf: '平台快照时间',
            sessionUsage: '本会话 {total} tokens',
            usageDetail: '输入 {input} · 缓存命中 {cache} · 输出 {output}',
            cacheHit: '缓存命中 {percent}',
            cost: '本会话 ≈{amount}',
            costTitle: '本会话估算消费（千问AI平台价目）',
            costUnpricedLabel: '本会话 未计价',
            costUnpricedNote: '部分模型未收录价目，估算金额可能偏低',
            costUnpricedOnly: '本会话使用的模型未收录价目，无法估算消费',
            unpricedShort: '未计价',
            panelTitle: '余额与消费',
            panelBalanceTitle: '账户余额',
            panelSessionTitle: '本会话累计消费',
            panelPricingTitle: '当前模型计价规则',
            cacheHitLabel: '缓存命中',
            uncachedInputLabel: '未缓存输入',
            cacheReadLabel: '缓存读取',
            cacheWriteLabel: '缓存写入',
            outputTokensLabel: '输出',
            tokenSuffix: 'tok',
            balanceSourceNote: '余额来自千问AI平台官方 CLI；消费按千问AI平台 CNY 价目估算。',
            updated: '本地刷新 {time}',
            updatedLabel: '本地刷新',
            clickToRefresh: '点击刷新',
            refresh: '刷新余额',
            error: '查询失败',
            errorApiKey: '未配置 DEEPSEEK_API_KEY',
            errorCredentials: '凭据服务不可用',
            errorNetwork: '网络连接失败',
            errorResponse: '返回数据无效',
            errorHttp: '请求失败（HTTP {status}）',
            errorUnknown: '未知错误',
            errorQianwenAuthRequired: '千问AI平台未登录，请运行 qianwen auth login',
            errorQianwenCliMissing: '未找到 qianwen CLI，请安装 @qianwenai/qianwen-cli',
            errorQianwenTimeout: '千问余额查询超时',
            errorQianwenFailed: '千问余额查询失败',
            errorQianwenInvalid: '千问余额返回数据无效',
            errorProviderUnsupported: '当前模型供应商不支持余额查询',
            refreshing: '刷新中…',
            calculating: '计算中…',
          },
          en: {
            balance: 'Balance',
            loading: 'loading…',
            unavailable: 'unavailable',
            total: 'Total',
            toppedUp: 'Topped up',
            granted: 'Granted',
            insufficient: 'Account balance is insufficient',
            insufficientShort: 'Low balance',
            stale: 'stale',
            balanceSource: 'Balance source',
            providerQianwen: 'Qianwen AI Platform (CLI)',
            providerAliyunBenefit: 'Aliyun console Benefits',
            providerDeepSeek: 'DeepSeek official API',
            providerUnknown: 'Unknown provider',
            balanceSourceQianwen: 'Balance is the remaining voucher amount plus cash from the Aliyun console Benefits page (read through the official Qianwen AI Platform CLI); each call is estimated with the CNY prices of its provider and model.',
            balanceSourceDeepSeek: 'Balance comes from the DeepSeek official API; each call is estimated with the CNY prices of its provider and model.',
            pendingSelectionNote: 'Model switched to {selection}; calls from now on use the new pricing',
            currentModelLabel: 'Current model',
            priceBasisLabel: 'Current pricing basis',
            priceBasisDeepSeek: 'DeepSeek official prices',
            priceBasisQianwen: 'Qianwen AI Platform prices',
            priceBasisUnknown: 'Unknown',
            pricingUnit: 'CNY / 1M tokens',
            pricingInput: 'Input price',
            pricingCacheHit: 'Cache hit',
            pricingOutput: 'Output price',
            pricingLine: 'Input {input} · Cache {cache} · Output {output}',
            pricingBusyQianwen: 'Busy',
            pricingOffPeakQianwen: 'Off-peak',
            pricingBusyOfficial: 'Busy',
            pricingOffPeakOfficial: 'Off-peak',
            pricingWindowQianwen: 'Busy 08:00–22:00, off-peak 22:00–08:00 (Beijing time)',
            pricingWindowOfficial: 'Busy: weekdays 09:00–12:00 and 14:00–18:00 (Beijing time, excluding Chinese public holidays); other times are off-peak',
            pricingWindowLabel: 'Hours',
            pricingTierLabel: 'Tiers',
            pricingStatusLabel: 'Price rule',
            modelNotSelected: 'Not selected',
            pricingTierNote: "Selected by each request's total input tokens",
            pricingCacheRatioNote: 'Cache hits are estimated at {percent} of the input price',
            pricingCacheWriteNote: 'Cache writes use the input price',
            pricingMissing: 'This model has no recorded price; cost cannot be estimated',
            pricingSelectModel: 'Pricing rules appear after a model is selected',
            pricingLoading: 'Loading prices…',
            pricingError: 'Failed to load prices: {message}',
            qianwenAvailable: 'Available balance',
            qianwenAccount: 'Signed-in account',
            qianwenVoucher: 'Voucher balance',
            qianwenVoucherExpiry: 'Voucher expiry',
            voucherCountSuffix: ' ({count})',
            qianwenCash: 'Cash balance',
            qianwenCredit: 'Credit limit',
            qianwenRefund: 'Credit refund',
            qianwenCurrentUnpaid: 'Unsettled this month',
            qianwenHistoryUnpaid: 'Prior unsettled amount',
            qianwenAsOf: 'Platform snapshot time',
            sessionUsage: 'Session: {total} tokens',
            usageDetail: 'Input {input} · Cache hit {cache} · Output {output}',
            cacheHit: 'Cache hit {percent}',
            cost: 'Session ≈{amount}',
            costTitle: 'Estimated session cost (Qianwen platform prices)',
            costUnpricedLabel: 'Session unpriced',
            costUnpricedNote: 'Some models have no recorded price; the estimate may be low',
            costUnpricedOnly: 'No price is recorded for the model(s) used in this session; cost cannot be estimated',
            unpricedShort: 'Unpriced',
            panelTitle: 'Balance and cost',
            panelBalanceTitle: 'Account balance',
            panelSessionTitle: 'Session cumulative cost',
            panelPricingTitle: 'Current model pricing rule',
            cacheHitLabel: 'Cache hit',
            uncachedInputLabel: 'Uncached input',
            cacheReadLabel: 'Cache read',
            cacheWriteLabel: 'Cache write',
            outputTokensLabel: 'Output',
            tokenSuffix: 'tok',
            balanceSourceNote: 'Balance comes from the official Qianwen AI Platform CLI; cost is estimated from Qianwen AI Platform CNY prices.',
            updated: 'Local refresh {time}',
            updatedLabel: 'Local refresh',
            clickToRefresh: 'Click to refresh',
            refresh: 'Refresh balance',
            error: 'Query failed',
            errorApiKey: 'DEEPSEEK_API_KEY is not configured',
            errorCredentials: 'Credential service is unavailable',
            errorNetwork: 'Network request failed',
            errorResponse: 'Invalid response',
            errorHttp: 'Request failed (HTTP {status})',
            errorUnknown: 'Unknown error',
            errorQianwenAuthRequired: 'Qianwen AI Platform login required; run `qianwen auth login`',
            errorQianwenCliMissing: 'qianwen CLI not found; install @qianwenai/qianwen-cli',
            errorQianwenTimeout: 'Qianwen balance query timed out',
            errorQianwenFailed: 'Qianwen balance query failed',
            errorQianwenInvalid: 'Invalid Qianwen balance response',
            errorProviderUnsupported: 'Balance query is not supported for the current provider',
            refreshing: 'Refreshing…',
            calculating: 'Calculating…',
          },
        }), 'dsh-balance-project-bar: locale')
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'dsh-balance-project-bar',
          order: 2,
          locale: NS,
        }, BalancePill))
      },
    }
  },
})
