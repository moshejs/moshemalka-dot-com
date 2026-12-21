import { trackStudioClick } from './studioClick'

type W = { location: { hostname: string }; dataLayer?: ArrayLike<unknown>[] }
const g = globalThis as unknown as { window?: W }
const visit = (hostname: string, dataLayer?: ArrayLike<unknown>[]): W => (g.window = { location: { hostname }, dataLayer })
afterEach(() => { delete g.window })

describe('trackStudioClick', () => {
  it('queues one GA4 event naming the link', () => {
    const w = visit('moshemalka.com', [])
    trackStudioClick('work_start_project')
    expect(w.dataLayer).toHaveLength(1)
    expect(Array.from(w.dataLayer![0])).toEqual([
      'event', 'studio_click', { placement: 'work_start_project', transport_type: 'beacon' },
    ])
    expect(Array.isArray(w.dataLayer![0])).toBe(false)
  })

  it('does nothing off the production host or before analytics starts', () => {
    const preview = visit('localhost', [])
    trackStudioClick('home_bio')
    expect(preview.dataLayer).toHaveLength(0)
    const early = visit('moshemalka.com')
    trackStudioClick('home_bio')
    expect(early.dataLayer).toBeUndefined()
  })
})
