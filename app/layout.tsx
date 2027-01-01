import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

// The only typeface on the site. Geist has no naira sign, so that one character falls back to the system font.
const geistSans = Geist({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  title: 'UniPath | A clearer path to university',
  description: 'Plan applications, organise documents, track deadlines, and move toward university with confidence.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} bg-[#f7f8f3]`}>
      <body className="font-sans antialiased bg-[#f7f8f3]">
        {children}
      </body>
    </html>
  )
}
