export const metadata = {
  title: 'BudgetAI - Smart Finance Tracker',
  description: 'AI-powered personal budget tracker built with Next.js and Claude AI',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}
