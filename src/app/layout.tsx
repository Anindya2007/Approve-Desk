import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Approve Desk',
  description: 'Role-based request management and approvals.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}
