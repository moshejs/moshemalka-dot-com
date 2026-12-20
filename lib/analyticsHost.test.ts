import { isAnalyticsHost } from './analyticsHost'

describe('isAnalyticsHost', () => {
  it('allows the canonical production host', () => {
    expect(isAnalyticsHost('moshemalka.com')).toBe(true)
    expect(isAnalyticsHost('MosheMalka.com')).toBe(true)
  })

  it('rejects CI, local dev, previews and look-alikes', () => {
    for (const host of [
      'localhost',
      '127.0.0.1',
      'www.moshemalka.com',
      'moshemalka-dot-com-git-main.vercel.app',
      'moshemalka.com.evil.example',
      'notmoshemalka.com',
      '',
    ]) {
      expect(isAnalyticsHost(host)).toBe(false)
    }
  })
})
