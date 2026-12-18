import { describe, expect, it } from 'vitest'
import { isDraftPath, isFormPath, isTypingField, updateBlocker } from '../shared/utils/update'

describe('when an update may offer itself', () => {
  it('knows the form pages', () => {
    expect(isFormPath('/trips/new')).toBe(true)
    expect(isFormPath('/trips/new/')).toBe(true)
    expect(isFormPath('/settings')).toBe(true)
    expect(isFormPath('/trips/rome-sample/settings')).toBe(true)
    expect(isFormPath('/trips/rome-sample/settings?x=1')).toBe(true)
    expect(isFormPath('/')).toBe(false)
    expect(isFormPath('/trips/rome-sample/now')).toBe(false)
    expect(isFormPath('/trips/rome-sample/plan')).toBe(false)
    expect(isFormPath('/trips/settings-trip/now')).toBe(false)
    expect(isFormPath('/notes/settings')).toBe(false)
  })

  it('knows the pages that hold a draft focus cannot show', () => {
    expect(isDraftPath('/trips/rome-sample/costs')).toBe(true)
    expect(isDraftPath('/trips/rome-sample/costs/')).toBe(true)
    expect(isDraftPath('/trips/rome-sample/costs?add=1')).toBe(true)
    expect(isDraftPath('/trips/rome-sample/costs#x')).toBe(true)
    expect(isDraftPath('/trips/costs/now')).toBe(false)
    expect(isDraftPath('/trips/rome-sample/plan')).toBe(false)
    expect(isDraftPath('/costs')).toBe(false)
  })

  it('counts fields you type or pick in, not ticks and buttons', () => {
    expect(isTypingField('INPUT', 'text')).toBe(true)
    expect(isTypingField('INPUT', null)).toBe(true)
    expect(isTypingField('input', 'number')).toBe(true)
    expect(isTypingField('input', 'date')).toBe(true)
    expect(isTypingField('TEXTAREA')).toBe(true)
    expect(isTypingField('SELECT')).toBe(true)
    expect(isTypingField('DIV', null, true)).toBe(true)
    expect(isTypingField('INPUT', 'checkbox')).toBe(false)
    expect(isTypingField('INPUT', 'radio')).toBe(false)
    expect(isTypingField('BUTTON')).toBe(false)
    expect(isTypingField('A')).toBe(false)
  })

  it('waits for a calm moment', () => {
    const calm = { path: '/trips/rome-sample/now', sheetOpen: false, typing: false }
    expect(updateBlocker(calm)).toBeNull()
    expect(updateBlocker({ ...calm, sheetOpen: true })).toBe('sheet')
    expect(updateBlocker({ ...calm, typing: true })).toBe('typing')
    expect(updateBlocker({ ...calm, path: '/trips/new' })).toBe('form')
    expect(updateBlocker({ ...calm, path: '/settings' })).toBe('form')
    expect(updateBlocker({ ...calm, path: '/trips/rome-sample/settings' })).toBe('form')
    expect(updateBlocker({ ...calm, path: '/trips/rome-sample/costs' })).toBe('draft')
  })
})
