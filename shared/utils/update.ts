// When the notice of a new version may offer itself: never while you are in the middle of something (a cost, a stop,
// a new trip). The notice only points to Settings, but it still waits for a calm moment so it never interrupts.

/** What the screen is doing right now, as far as an update notice cares. */
export interface UpdateMoment {
  /** The route's path, without the app's base (as the router gives it). */
  path: string
  /** A sheet or dialog is open (something with aria-modal="true"). */
  sheetOpen: boolean
  /** A field you type or pick in has focus. */
  typing: boolean
}

export type UpdateBlocker = 'sheet' | 'typing' | 'form' | 'draft'

/** Pages that are one form: a new trip, a trip's settings, the app's settings. */
export function isFormPath(path: string): boolean {
  const p = (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '') || '/'
  return p === '/trips/new' || p === '/settings' || /^\/trips\/[^/]+\/settings$/.test(p)
}

/**
 * Pages that hold a draft the focus cannot show: a trip's Costs, whose keypad keeps a typed amount in memory while
 * focus sits on its buttons.
 */
export function isDraftPath(path: string): boolean {
  const p = (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '') || '/'
  return /^\/trips\/[^/]+\/costs$/.test(p)
}

/** Inputs that only take a tap (a tick, a button) are not typing; every other input, select and textarea is. */
const TAP_ONLY_INPUTS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'hidden', 'range', 'color'])

/** Whether a focused element with this tag (and input type, and contenteditable) is a field being filled in. */
export function isTypingField(tag: string, type?: string | null, editable = false): boolean {
  if (editable) return true
  const t = tag.toLowerCase()
  if (t === 'textarea' || t === 'select') return true
  if (t !== 'input') return false
  return !TAP_ONLY_INPUTS.has((type || 'text').toLowerCase())
}

/** What keeps an update from offering itself now, or null when the moment is calm. */
export function updateBlocker(m: UpdateMoment): UpdateBlocker | null {
  if (m.sheetOpen) return 'sheet'
  if (m.typing) return 'typing'
  if (isFormPath(m.path)) return 'form'
  if (isDraftPath(m.path)) return 'draft'
  return null
}
