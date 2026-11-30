import type { Metadata, Viewport } from 'next';
import './globals.css';
import './portfolio.css';
import SmoothScroll from '@/components/SmoothScroll';
import Header from '@/components/Header';
import CustomCursor from '@/components/CustomCursor';

export const metadata: Metadata = {
  title: 'Даниил Шинкарёв — Графический дизайнер',
  description: 'Портфолио графического дизайнера: брендинг, айдентика, упаковка, логотипы и визуальные системы для бизнеса.',
  icons: {
    icon: '/logo.svg',
  },
  openGraph: {
    title: 'Даниил Шинкарёв — Графический дизайнер',
    description: 'Брендинг, упаковка, логотипы и визуальные системы для малого и среднего бизнеса.',
    type: 'website',
    locale: 'ru_RU',
    images: [
      {
        url: '/projects/bakery-studio/cover.webp',
        width: 1200,
        height: 800,
        alt: 'Портфолио Даниила Шинкарёва',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Даниил Шинкарёв — Графический дизайнер',
    description: 'Брендинг, упаковка, логотипы и визуальные системы.',
    images: ['/projects/bakery-studio/cover.webp'],
  },
};

export const viewport: Viewport = {
  themeColor: '#0b0b0b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <a className="skip-link" href="#top">К содержанию</a>
        <SmoothScroll />
        <Header />
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
