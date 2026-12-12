import type { Metadata } from 'next';
import {
  Inter,
  Space_Grotesk,
  Playfair_Display,
  Oswald,
  Lora,
  JetBrains_Mono,
} from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { PublicNavbar } from '@/components/shared/PublicNavbar';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { DynamicFavicon } from '@/components/shared/DynamicFavicon';
import { GlobalNoticePopup } from '@/components/shared/GlobalNoticePopup';
import { connectToDatabase } from '@/lib/mongodb';
import BillingSettings from '@/models/BillingSettings';
import CmsSectionModel from '@/models/CmsSection';
import { PlatformSettings, HomepageSection, NoticeBoard } from '@/lib/types';

const fontSans = Inter({
  subsets: ['latin'],
  variable: '--font-cms-sans',
  display: 'swap',
});

const fontDisplay = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-cms-display',
  display: 'swap',
});

const fontEditorial = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  style: ['normal', 'italic'],
  variable: '--font-cms-editorial',
  display: 'swap',
});

const fontStage = Oswald({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cms-stage',
  display: 'swap',
});

const fontClassic = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cms-classic',
  display: 'swap',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cms-mono',
  display: 'swap',
});

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  let customFaviconUrl = '';
  let directorName = 'Ershad Zaman';
  try {
    await connectToDatabase();
    const settings = await BillingSettings.findOne().lean() as any;
    if (settings?.faviconUrl && settings.faviconUrl !== '/favicon.ico' && settings.faviconUrl.startsWith('http')) {
      customFaviconUrl = settings.faviconUrl;
    }
    if (settings?.directorName) {
      directorName = settings.directorName;
    }
  } catch (e) {
    // offline/fallback
  }

  return {
    title: `Guitart — ${directorName} Guitar Academy`,
    description: `Premium guitar learning platform created by guitarist & instructor ${directorName}. Access video masterclasses, custom TAB notations, backing tracks, and live mentorship.`,
    icons: customFaviconUrl
      ? {
          icon: [{ url: customFaviconUrl }],
          shortcut: [customFaviconUrl],
          apple: [customFaviconUrl],
        }
      : {
          icon: [
            { url: '/logo.svg', type: 'image/svg+xml' },
            { url: '/logo.png', type: 'image/png', sizes: '512x512' },
            { url: '/favicon.ico' },
          ],
          shortcut: ['/logo.svg', '/favicon.ico'],
          apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
        },
    openGraph: {
      title: `Guitart — ${directorName} Guitar Academy`,
      description: `Master acoustic & electric guitar with ${directorName}. Structured lessons, PDF tabs, & student portal.`,
      url: 'https://guitart.com',
      siteName: 'Guitart Academy',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
          width: 1200,
          height: 630,
          alt: `${directorName} Guitart Academy`,
        },
      ],
      locale: 'en_US',
      type: 'website',
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialPlatformSettings: PlatformSettings | undefined = undefined;
  let initialCmsSections: HomepageSection[] | undefined = undefined;
  let initialNoticeBoard: NoticeBoard | undefined = undefined;

  try {
    await connectToDatabase();
    const [settings, sections] = await Promise.all([
      BillingSettings.findOne().lean() as any,
      CmsSectionModel.find().sort({ order: 1 }).lean(),
    ]);

    if (settings) {
      initialPlatformSettings = {
        bKashNumber: settings.bKashNumber || '01711-000000',
        faviconUrl: settings.faviconUrl || '/favicon.ico',
        directorName: settings.directorName || 'Ershad Zaman',
        academyEmail: settings.academyEmail || 'ershad@guitart.com',
        academyPhone: settings.academyPhone || '+880 1711-000000',
        address: settings.address || 'Banani, Dhaka-1213, Bangladesh',
        socialLinks: Array.isArray(settings.socialLinks) ? settings.socialLinks : [],
      };
      if (settings.noticeBoard) {
        initialNoticeBoard = {
          isActive: settings.noticeBoard.isActive === true,
          title: typeof settings.noticeBoard.title === 'string' ? settings.noticeBoard.title : '',
          message: typeof settings.noticeBoard.message === 'string' ? settings.noticeBoard.message : '',
          type: ['info', 'warning', 'announcement', 'event'].includes(settings.noticeBoard.type)
            ? settings.noticeBoard.type
            : 'announcement',
          linkLabel: typeof settings.noticeBoard.linkLabel === 'string' ? settings.noticeBoard.linkLabel : '',
          linkUrl: typeof settings.noticeBoard.linkUrl === 'string' ? settings.noticeBoard.linkUrl : '',
          updatedAt: typeof settings.noticeBoard.updatedAt === 'string' ? settings.noticeBoard.updatedAt : '',
        };
      }
    }

    if (sections && sections.length > 0) {
      initialCmsSections = sections.map((s: any) => ({
        id: s.sectionKey,
        title: s.title,
        subtitle: s.subtitle || '',
        content: s.content,
        imageUrl: s.imageUrl || '',
        buttonText: s.buttonText || '',
        buttonLink: s.buttonLink || '',
        enabled: s.enabled,
        order: s.order,
        style: s.style && typeof s.style === 'object' ? s.style : {},
        updatedAt: s.updatedAt ? new Date(s.updatedAt).toISOString() : undefined,
      }));
    }
  } catch (e) {
    console.warn('RootLayout SSR data fetch notice:', e);
  }

  const fontVariables = [
    fontSans.variable,
    fontDisplay.variable,
    fontEditorial.variable,
    fontStage.variable,
    fontClassic.variable,
    fontMono.variable,
  ].join(' ');

  return (
    <html lang="en" className={`dark scroll-smooth ${fontVariables}`} suppressHydrationWarning>
      <body className="bg-zinc-950 text-zinc-100 antialiased min-h-screen flex flex-col" suppressHydrationWarning>
        <StoreProvider
          initialPlatformSettings={initialPlatformSettings}
          initialCmsSections={initialCmsSections}
          initialNoticeBoard={initialNoticeBoard}
        >
          <DynamicFavicon />
          <PublicNavbar />
          {children}
          <GlobalNoticePopup />
          <ToastContainer />
        </StoreProvider>
      </body>
    </html>
  );
}
