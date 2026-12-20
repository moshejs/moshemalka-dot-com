// Google Analytics only runs on the canonical production host. CI (Lighthouse,
// smoke and axe run the built site on localhost), local dev and Vercel preview
// deploys otherwise report to the production GA4 property as real visitors.
export const ANALYTICS_HOST = 'moshemalka.com'

export function isAnalyticsHost(hostname: string): boolean {
  return hostname.toLowerCase() === ANALYTICS_HOST
}
