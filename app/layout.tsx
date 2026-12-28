import NavWrapper from '@/components/NavWrapper'
import './globals.css'

export const metadata = {
  title: 'AI Mastery | Learn AI, Build Leverage, Stay Ahead',
  description: 'Master AI with curated tips, interactive prompts, zero-video micro-courses, and ready-to-use templates.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-dark text-white dark">
        <div className="min-h-screen flex flex-col">
          <NavWrapper />
          {children}
        </div>
      </body>
    </html>
  )
}
