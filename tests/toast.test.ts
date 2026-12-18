import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, shallowRef } from 'vue'

// useToast.ts leans on Nuxt's auto-imports for ref and shallowRef.
vi.stubGlobal('ref', ref)
vi.stubGlobal('shallowRef', shallowRef)
const { OFFLINE_SAVED, OFFLINE_SAVED_SYNCS, TOAST_REFUSED, toastLife, toastToEvict, undoSig, useToasts } = await import('../app/composables/useToast')

const run = () => {}
const undo = (valid?: () => boolean) => ({ label: 'Undo', run, ...(valid ? { valid } : {}) })

describe('toastLife', () => {
  it('gives checked Undos 8 s and 10 s and keeps the others as they were', () => {
    expect(toastLife([])).toBe(2600)
    expect(toastLife([undo()])).toBe(5000)
    expect(toastLife([{ label: 'Log', run }, undo()])).toBe(6000)
    expect(toastLife([undo(() => true)])).toBe(8000)
    expect(toastLife([{ label: 'Log', run }, undo(() => true)])).toBe(10_000)
    expect(toastLife([], 8000)).toBe(8000)
  })
})

describe('toastToEvict', () => {
  const plain = (keep = false) => ({ keep })
  const act = (keep = false) => ({ actions: [undo()], keep })
  it('makes room only from the fourth', () => {
    expect(toastToEvict([act(), plain()], {})).toBeUndefined()
  })
  it('takes the oldest plain toast first', () => {
    const shown = [act(), plain(), plain()]
    expect(toastToEvict(shown, { actions: [undo()] })).toBe(shown[1])
    expect(toastToEvict(shown, {})).toBe(shown[1])
  })
  it('never lets a plain toast remove one with an action', () => {
    expect(toastToEvict([act(), act(), act()], {})).toBeUndefined()
  })
  it('lets an action toast remove the oldest unprotected one', () => {
    const shown = [act(true), act(), act()]
    expect(toastToEvict(shown, { actions: [undo()] })).toBe(shown[1])
  })
  it('never removes protected toasts', () => {
    expect(toastToEvict([act(true), plain(true), act(true)], { actions: [undo()] })).toBeUndefined()
  })
})

describe('undoSig', () => {
  it('ignores key order and undefined', () => {
    expect(undoSig({ a: 1, b: [{ y: 2, x: undefined, z: 3 }] })).toBe(undoSig({ b: [{ z: 3, y: 2 }], a: 1 }))
    expect(undoSig({ a: 1 })).not.toBe(undoSig({ a: 2 }))
    expect(undoSig(undefined)).toBe(undoSig(undefined))
  })
})

describe('useToasts', () => {
  let s: ReturnType<typeof useToasts>
  beforeEach(() => {
    vi.useFakeTimers()
    s = useToasts()
    for (const t of [...s.items.value]) s.dismiss(t.id)
    s.setHidden(false)
  })
  afterEach(() => {
    vi.useRealTimers()
  })
  const texts = () => s.items.value.map(t => t.text)

  it('keeps a checked Undo 8 s and a plain toast 2.6 s', () => {
    s.push('plain')
    s.push('undo', { actions: [undo(() => true)] })
    vi.advanceTimersByTime(2700)
    expect(texts()).toEqual(['undo'])
    vi.advanceTimersByTime(5000)
    expect(texts()).toEqual(['undo'])
    vi.advanceTimersByTime(400)
    expect(texts()).toEqual([])
  })

  it('closes a toast whose check fails at the next sweep, and refuses a racing tap', () => {
    let ok = true
    const id = s.push('moved', { actions: [undo(() => ok)], keep: true })
    s.sweep()
    expect(texts()).toEqual(['moved'])
    ok = false
    const ran = vi.fn()
    s.act(id, { label: 'Undo', run: ran, valid: () => ok })
    expect(ran).not.toHaveBeenCalled()
    expect(texts()).toEqual([TOAST_REFUSED])
    s.push('other', { actions: [undo(() => ok)] })
    s.sweep()
    expect(texts()).toEqual([TOAST_REFUSED])
  })

  it('waits while a finger is on it and gives at least 3 s after', () => {
    const id = s.push('undo', { actions: [undo(() => true)] })
    vi.advanceTimersByTime(7000)
    s.hold(id, 'finger')
    vi.advanceTimersByTime(20_000)
    expect(texts()).toEqual(['undo'])
    s.release(id, 'finger')
    vi.advanceTimersByTime(2900)
    expect(texts()).toEqual(['undo'])
    vi.advanceTimersByTime(200)
    expect(texts()).toEqual([])
  })

  it('waits while the page is hidden', () => {
    s.push('undo', { actions: [undo(() => true)] })
    vi.advanceTimersByTime(4000)
    s.setHidden(true)
    vi.advanceTimersByTime(30_000)
    expect(texts()).toEqual(['undo'])
    s.setHidden(false)
    vi.advanceTimersByTime(3900)
    expect(texts()).toEqual(['undo'])
    vi.advanceTimersByTime(200)
    expect(texts()).toEqual([])
  })

  it('closes every action toast 60 s after it first showed, whatever the pauses', () => {
    const id = s.push('undo', { actions: [undo(() => true)] })
    s.hold(id, 'focus')
    vi.advanceTimersByTime(59_000)
    s.sweep()
    expect(texts()).toEqual(['undo'])
    vi.advanceTimersByTime(1000)
    s.sweep()
    expect(texts()).toEqual([])
  })

  it('never lets plain toasts push out a protected Undo, and has no queue', () => {
    s.push('moved', { actions: [undo(() => true)], keep: true })
    s.push('a')
    s.push('b')
    s.push('c')
    expect(texts()).toEqual(['moved', 'b', 'c'])
    s.push('d', { actions: [undo()] })
    expect(texts()).toEqual(['moved', 'c', 'd'])
    s.push('e', { actions: [undo()] })
    expect(texts()).toEqual(['moved', 'd', 'e'])
    s.push('f')
    expect(texts()).toEqual(['moved', 'd', 'e', 'f'])
  })
})

describe('the offline save line', () => {
  let s: ReturnType<typeof useToasts>
  const net = { onLine: true }
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('navigator', net)
    s = useToasts()
    for (const t of [...s.items.value]) s.dismiss(t.id)
    s.setHidden(false)
    s.syncsLater.value = () => false
    // Online first: any spell left by an earlier test ends.
    net.onLine = true
    s.push('online')
  })
  afterEach(() => {
    net.onLine = true
    vi.useRealTimers()
  })
  const last = () => s.items.value[s.items.value.length - 1]!

  it('shows once per offline spell, on the first toast that confirms a change, in its own field', () => {
    net.onLine = false
    s.push('Copied')
    expect(last().line).toBeUndefined()
    s.push('Booked. One less thing.', { actions: [undo(() => true)] })
    expect(last().text).toBe('Booked. One less thing.')
    expect(last().line).toBe(OFFLINE_SAVED)
    s.push('Done: Pantheon', { actions: [undo(() => true)] })
    expect(last().line).toBeUndefined()
    s.push('Trip saved', { saved: true })
    expect(last().line).toBeUndefined()
    net.onLine = true
    s.push('Done: Trevi', { actions: [undo(() => true)] })
    expect(last().line).toBeUndefined()
    net.onLine = false
    s.push('Trip saved', { saved: true })
    expect(last().line).toBe(OFFLINE_SAVED)
  })

  it('says it syncs later only when there is an account to sync to, and is never there online', () => {
    s.syncsLater.value = () => true
    s.push('Done: Pantheon', { actions: [undo()] })
    expect(last().line).toBeUndefined()
    net.onLine = false
    s.push('Done: Pantheon', { actions: [undo()] })
    expect(last().line).toBe(OFFLINE_SAVED_SYNCS)
    expect(OFFLINE_SAVED_SYNCS).not.toMatch(/\d/)
  })

  it('a toast with the line stays at least 5 s, and a plain one with no save gets none', () => {
    net.onLine = false
    s.push('See', { actions: [{ label: 'See', run }] })
    expect(last().line).toBeUndefined()
    s.push('Profile saved', { saved: true })
    expect(last().line).toBe(OFFLINE_SAVED)
    vi.advanceTimersByTime(4900)
    expect(texts()).toContain('Profile saved')
    vi.advanceTimersByTime(200)
    expect(texts()).not.toContain('Profile saved')
  })
  const texts = () => s.items.value.map(t => t.text)
})
