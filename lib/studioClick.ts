import { isAnalyticsHost } from './analyticsHost'

// One GA4 event for the links that send someone to the studio, so visits from
// this site can be counted. `placement` says which link; nothing about the
// visitor is added. Consent Mode (components/GoogleAnalytics.tsx) applies to it
// like any other hit, and off the production host it does nothing.
export type StudioPlacement = 'home_bio' | 'work_start_project'

export function trackStudioClick(placement: StudioPlacement): void {
  const w = window as unknown as { dataLayer?: unknown[] }
  const { dataLayer } = w
  if (!dataLayer || !isAnalyticsHost(window.location.hostname)) return
  // gtag.js reads the arguments object itself, not an array copy.
  function gtag(..._args: unknown[]) {
    dataLayer!.push(arguments)
  }
  // The home page link leaves in the same tab; beacon lets the hit outlive it.
  gtag('event', 'studio_click', { placement, transport_type: 'beacon' })
}
