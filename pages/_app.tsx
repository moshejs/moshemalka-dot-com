import '@/styles/globals.css'
import '@/styles/theme.css'
import type { AppProps } from 'next/app'
import { Hanken_Grotesk, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import { GoogleAnalytics } from '@/components/GoogleAnalytics'
import { House } from '@/components/home/House'
import { viewFor } from '@/lib/house'

// Hanken Grotesk for display and UI; JetBrains Mono only for package names,
// commands and code.
const sans = Hanken_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
})

export default function App({ Component, pageProps, router }: AppProps) {
  // One house around every page, so it stays up while they change.
  const inHouse = viewFor(router.pathname, '') !== null
  return (
    <div className={`${sans.variable} ${mono.variable} c-root`}>
      {inHouse ? <House spotify={!!process.env.HAS_SPOTIFY} /> : null}
      <Component {...pageProps} />
      <GoogleAnalytics />
      {/* Vercel serves /_vercel/insights/script.js; anywhere else it 404s. */}
      {process.env.ON_VERCEL ? <Analytics /> : null}
    </div>
  )
}
