import { describe, expect, it } from 'vitest'
import { setProviderArchived } from '@/data/externalTraining'
import { draftFromSession, emptySessionDraft, providerGap, sessionValues } from './SessionFields'

describe('Delivered by', () => {
  it('starts as Internal, and a copied provider opens as External', () => {
    expect(emptySessionDraft().external).toBe(false)
    const d = draftFromSession({ date: '', start: '', duration: 60, unit: 'mins', timezone: 'GMT', providerId: 'p1' })
    expect(d.external).toBe(true)
    expect(d.providerId).toBe('p1')
  })

  it('blocks External with no provider, or with an archived provider', () => {
    const d = emptySessionDraft()
    expect(providerGap(d)).toBeNull()
    expect(providerGap({ ...d, external: true })).toBe('missing')
    expect(providerGap({ ...d, external: true, providerId: 'p1' })).toBeNull()
    setProviderArchived('p2', true)
    expect(providerGap({ ...d, external: true, providerId: 'p2' })).toBe('archived')
    setProviderArchived('p2', false)
  })

  it('saves a provider only when External is selected', () => {
    const d = { ...emptySessionDraft(), providerId: 'p1' }
    expect(sessionValues({ ...d, external: false }, false).providerId).toBeUndefined()
    expect(sessionValues({ ...d, external: true }, true).providerId).toBe('p1')
    expect(sessionValues({ ...d, external: true }, false)).not.toHaveProperty('external')
  })
})
