import { createGlobalState } from '@vueuse/core'

export interface ToastAction {
  label: string
  run: () => void
  /**
   * Whether the action may still run: false once what it would undo has changed since. ToastHost asks once a second
   * (false closes the toast) and again at the tap (false runs nothing and says "Can't undo: this changed since").
   * A toast whose actions carry a check shows longer (8 s, two actions 10 s).
   */
  valid?: () => boolean
}

export interface Toast {
  id: number
  text: string
  /** 'gold' is for celebrations: a badge, a rank, a completed set. */
  tone?: 'ok' | 'info' | 'warn' | 'gold'
  /** One action. Still works; it comes after any `actions`. */
  action?: ToastAction
  /** At most two actions, in this order ("Log €7", then "Undo"). */
  actions?: ToastAction[]
  /** Never removed to make room for a newer toast: it leaves when its time is up or its check fails. */
  keep?: boolean
  /** A second line under the text: where the change went, on the first save of an offline spell (OFFLINE_SAVED). */
  line?: string
}

export type ToastOptions = Omit<Toast, 'id' | 'text' | 'line'> & {
  ms?: number
  /** The toast confirms a saved change (as one with an Undo does): the first of an offline spell says where it went. */
  saved?: boolean
}

/** How many toasts show at once, unless the ones shown may not make room (see toastToEvict). */
export const TOAST_MAX_SHOWN = 3
/** An action toast leaves this long after it first showed, however long a finger, focus or a hidden page held it. */
export const TOAST_CAP_MS = 60_000
/** Let go of (a finger lifted, focus gone), a toast stays at least this much longer. */
export const TOAST_AFTER_HOLD_MS = 3000
/** What a tap on an Undo whose change was overtaken says. */
export const TOAST_REFUSED = 'Can\'t undo: this changed since'

/** The line under the first change confirmed while offline, when the cloud is on and signed in. */
export const OFFLINE_SAVED_SYNCS = 'Saved on this phone. It syncs when you\'re back online.'
/** The same line with no account to sync to (the cloud off, or signed out). */
export const OFFLINE_SAVED = 'Saved on this phone.'
/** A toast that carries the offline line stays at least this long: two lines to read while walking. */
export const TOAST_LINE_MS = 5000

/** Whether a toast confirms a saved change: one with an Undo, or one pushed with `saved: true`. */
export function toastSaves(actions: readonly ToastAction[], saved?: boolean): boolean {
  return !!saved || actions.some(a => a.label === 'Undo')
}

/** The actions of a toast: `actions` first, then `action`, at most two. */
function toastActions(t: Pick<Toast, 'action' | 'actions'>): ToastAction[] {
  const list = [...(Array.isArray(t.actions) ? t.actions : []), ...(t.action ? [t.action] : [])]
  return list.filter(a => !!a && typeof a.run === 'function' && !!a.label).slice(0, 2)
}

/**
 * How long a toast shows (ms): an Undo with a check long enough to reach while walking (8 s, 10 s with two actions);
 * other action toasts 5 s (6 s with two); a plain one 2.6 s. A given `ms` wins.
 */
export function toastLife(actions: readonly ToastAction[], ms?: number): number {
  if (typeof ms === 'number' && Number.isFinite(ms) && ms > 0) return ms
  const checked = actions.some(a => typeof a.valid === 'function')
  if (checked) return actions.length > 1 ? 10_000 : 8000
  return actions.length > 1 ? 6000 : actions.length ? 5000 : 2600
}

/** Whether an action may still run: one with no check may; a check that throws says no. */
export function toastActionValid(a: ToastAction): boolean {
  if (typeof a.valid !== 'function') return true
  try {
    return !!a.valid()
  }
  catch (e) {
    console.error(e)
    return false
  }
}

/**
 * The toast that makes room for `next` when TOAST_MAX_SHOWN or more already show (oldest first in `shown`), or
 * undefined when none may go and `next` simply shows as well (there is no queue). The oldest plain toast goes first;
 * a toast with an action is never removed by a newer plain one; protected toasts (`keep`) are never removed.
 */
export function toastToEvict<T extends Pick<Toast, 'actions' | 'keep'>>(shown: readonly T[], next: Pick<Toast, 'actions'>): T | undefined {
  if (shown.length < TOAST_MAX_SHOWN) return undefined
  const free = shown.filter(t => !t.keep)
  const plain = free.find(t => !t.actions?.length)
  if (plain) return plain
  return next.actions?.length ? free[0] : undefined
}

/**
 * A record as stable JSON: keys sorted, undefined left out, so the same data gives the same text whatever order its
 * keys come in (a copy written back by a sync). An Undo compares it with the state right after its change.
 */
export function undoSig(x: unknown): string {
  const sorted = (y: unknown): unknown => {
    if (Array.isArray(y)) return y.map(sorted)
    if (y && typeof y === 'object') {
      const o = y as Record<string, unknown>
      return Object.fromEntries(Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => [k, sorted(o[k])]))
    }
    return y
  }
  return JSON.stringify(sorted(x)) ?? 'undefined'
}

/** A toast's time: what is left of it, and what holds it. */
interface Clock {
  left: number
  /** When the running stretch began (Date.now()). */
  since: number
  timer?: ReturnType<typeof setTimeout>
  /** What holds it: 'focus' (keyboard focus in it), 'finger' (a finger on it). */
  holds: Set<string>
  /** When it first showed, for TOAST_CAP_MS. */
  shownAt: number
}

export const useToasts = createGlobalState(() => {
  const items = ref<Toast[]>([])
  const clocks = new Map<number, Clock>()
  /** The page is hidden (the app in the background): every timer waits. */
  let hidden = false
  let n = 0
  /**
   * Whether this phone's changes go up to an account once it is back online (the cloud on and signed in). ToastHost
   * sets it from useCloud; until then the line makes no claim about an account.
   */
  const syncsLater = shallowRef<() => boolean>(() => false)
  /** The offline line has shown in this offline spell; back online, the next spell says it again. */
  let spellNoted = false
  const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('online', () => {
      spellNoted = false
    })
  }

  /** The offline line for a toast being pushed, or '' (online, not a save, or already said in this spell). */
  function offlineLine(actions: readonly ToastAction[], saved?: boolean): string {
    if (!offline()) {
      spellNoted = false
      return ''
    }
    if (spellNoted || !toastSaves(actions, saved)) return ''
    spellNoted = true
    let syncs = false
    try {
      syncs = !!syncsLater.value()
    }
    catch (e) {
      console.error(e)
    }
    return syncs ? OFFLINE_SAVED_SYNCS : OFFLINE_SAVED
  }

  const capped = (t: Toast) => !!t.actions?.length

  /** Stops a toast's timer, keeping what is left of its time. */
  function stop(id: number) {
    const c = clocks.get(id)
    if (!c || c.timer === undefined) return
    clearTimeout(c.timer)
    c.timer = undefined
    c.left = Math.max(0, c.left - (Date.now() - c.since))
  }

  /** Starts a toast's timer for what is left of its time, unless something holds it. */
  function go(id: number) {
    const c = clocks.get(id)
    const t = items.value.find(x => x.id === id)
    if (!c || !t || c.timer !== undefined || hidden || c.holds.size) return
    c.since = Date.now()
    const ms = capped(t) ? Math.min(c.left, c.shownAt + TOAST_CAP_MS - c.since) : c.left
    c.timer = setTimeout(() => dismiss(id), Math.max(0, ms))
  }

  function forget(id: number) {
    const c = clocks.get(id)
    if (c) clearTimeout(c.timer)
    clocks.delete(id)
  }

  function push(text: string, opts: ToastOptions = {}) {
    const id = ++n
    const actions = toastActions(opts)
    const t: Toast = { id, text, tone: opts.tone }
    if (actions.length) t.actions = actions
    if (opts.keep) t.keep = true
    const line = offlineLine(actions, opts.saved)
    if (line) t.line = line
    let shown = items.value
    for (let out = toastToEvict(shown, t); out; out = toastToEvict(shown, t)) {
      const gone = out
      forget(gone.id)
      shown = shown.filter(x => x !== gone)
    }
    items.value = [...shown, t]
    const life = toastLife(actions, opts.ms)
    clocks.set(id, { left: line ? Math.max(life, TOAST_LINE_MS) : life, since: 0, holds: new Set(), shownAt: Date.now() })
    go(id)
    return id
  }

  function dismiss(id: number) {
    forget(id)
    items.value = items.value.filter(t => t.id !== id)
  }

  /** Keeps a toast on screen while keyboard focus ('focus') or a finger ('finger') is on it. */
  function hold(id: number, why: 'focus' | 'finger' = 'focus') {
    const c = clocks.get(id)
    if (!c) return
    stop(id)
    c.holds.add(why)
  }

  /** Lets a held toast go again: it stays at least TOAST_AFTER_HOLD_MS more. */
  function release(id: number, why: 'focus' | 'finger' = 'focus') {
    const c = clocks.get(id)
    if (!c || !c.holds.delete(why) || c.holds.size) return
    c.left = Math.max(c.left, TOAST_AFTER_HOLD_MS)
    go(id)
  }

  /** Every timer waits while the page is hidden, and goes on from where it was when the page shows again. */
  function setHidden(on: boolean) {
    if (on === hidden) return
    if (on) {
      for (const id of clocks.keys()) stop(id)
      hidden = true
      return
    }
    hidden = false
    sweep()
    for (const id of [...clocks.keys()]) go(id)
  }

  /**
   * Closes the toasts that must go now: one with an action whose check says no (what it would undo changed since),
   * or an action toast past TOAST_CAP_MS. Runs while toasts are held and while the page is hidden too; ToastHost
   * calls it each second.
   */
  function sweep() {
    const now = Date.now()
    for (const t of items.value) {
      const c = clocks.get(t.id)
      if ((c && capped(t) && now - c.shownAt >= TOAST_CAP_MS) || t.actions?.some(a => !toastActionValid(a))) dismiss(t.id)
    }
  }

  /**
   * Runs an action, then closes its toast (a failing action still closes it). An action whose check now says no runs
   * nothing: the toast closes and says it can't undo.
   */
  function act(id: number, a: ToastAction) {
    if (!toastActionValid(a)) {
      dismiss(id)
      push(TOAST_REFUSED, { tone: 'warn' })
      return
    }
    try {
      a.run()
    }
    catch (e) {
      console.error(e)
    }
    finally {
      dismiss(id)
    }
  }

  /** Elements toasts must never cover while they are on the page: a cost pad, whose keys are tapped fast. */
  const clearOf = shallowRef<HTMLElement[]>([])

  /** Keeps toasts clear of an element until the returned function is called (ToastHost moves them). */
  function keepClear(el: HTMLElement): () => void {
    clearOf.value = [...clearOf.value, el]
    return () => {
      clearOf.value = clearOf.value.filter(x => x !== el)
    }
  }

  return { items, push, dismiss, hold, release, setHidden, sweep, act, clearOf, keepClear, syncsLater }
})

export function toast(text: string, opts?: ToastOptions) {
  return useToasts().push(text, opts)
}
