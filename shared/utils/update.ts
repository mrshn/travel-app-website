// When a new version of the app may offer itself: never while you are in the middle of something. A reload then
// would drop what you were typing (a cost, a stop, a new trip), so the notice waits for a calm moment.

/** What the screen is doing right now, as far as an update notice cares. */
export interface UpdateMoment {
  /** The route's path, without the app's base (as the router gives it). */
  path: string
  /** A sheet or dialog is open (something with aria-modal="true"). */
  sheetOpen: boolean
  /** A field you type or pick in has focus. */
  typing: boolean
}

export type UpdateBlocker = 'sheet' | 'typing' | 'form'

/** Pages that are one form: a new trip, a trip's settings, the app's settings. */
export function isFormPath(path: string): boolean {
  const p = (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '') || '/'
  return p === '/trips/new' || p === '/settings' || /^\/trips\/[^/]+\/settings$/.test(p)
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
  return null
}
