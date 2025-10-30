import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '语音转文字 Demo - Transformers.js',
  description: '基于 Transformers.js 的前端语音识别解决方案，支持多种 Whisper 模型，可处理30分钟长音频文件',
  keywords: '语音识别, 语音转文字, Transformers.js, Whisper, 前端AI, 浏览器AI',
  authors: [{ name: 'Transformers.js Demo' }],
  openGraph: {
    title: '语音转文字 Demo - Transformers.js',
    description: '基于 Transformers.js 的前端语音识别解决方案',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>{children}</body>
    </html>
  )
}