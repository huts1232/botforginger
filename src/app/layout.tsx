import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "BotForginger — Create custom AI chatbots without coding",
  description: "A premium SaaS platform that enables small business owners and agencies to create, train, and deploy custom AI chatbots on any website. Users can uplo",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="min-h-screen bg-gray-50 antialiased">{children}</body></html>
}