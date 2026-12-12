import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { connectToDatabase } from '@/lib/mongodb';
import BillingSettings from '@/models/BillingSettings';

export const dynamic = 'force-dynamic';

const FALLBACK_GUITART_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><linearGradient id="p" x1="18%" y1="5%" x2="82%" y2="95%"><stop offset="0%" stop-color="#fef3c7"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#c2410c"/></linearGradient></defs><rect x="16" y="16" width="480" height="480" rx="116" fill="#09090b" stroke="url(#p)" stroke-width="14"/><path d="M 256 68 C 356 68, 422 120, 422 198 C 422 292, 342 396, 282 434 Q 256 450, 230 434 C 170 396, 90 292, 90 198 C 90 120, 156 68, 256 68 Z" fill="url(#p)"/><g fill="#09090b"><path d="M 226 102 C 236 96, 276 96, 286 102 L 282 156 L 230 156 Z"/><rect x="236" y="152" width="40" height="106" rx="4"/><circle cx="256" cy="300" r="58"/><rect x="210" y="374" width="92" height="16" rx="8"/></g><g stroke="#fef3c7" stroke-linecap="round"><line x1="244" y1="112" x2="244" y2="380" stroke-width="5"/><line x1="256" y1="108" x2="256" y2="380" stroke-width="5.5"/><line x1="268" y1="112" x2="268" y2="380" stroke-width="5"/></g></svg>`;

export async function GET() {
  try {
    await connectToDatabase();
    const settings = (await BillingSettings.findOne().lean()) as any;
    if (
      settings?.faviconUrl &&
      settings.faviconUrl !== '/favicon.ico' &&
      settings.faviconUrl.startsWith('http')
    ) {
      return NextResponse.redirect(settings.faviconUrl, {
        status: 307,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      });
    }
  } catch (e) {
    console.warn('Favicon route DB lookup notice:', e);
  }

  let svgContent = FALLBACK_GUITART_SVG;
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo.svg');
    svgContent = await fs.readFile(logoPath, 'utf8');
  } catch {
    // Use inline Guitart emblem fallback
  }

  return new NextResponse(svgContent, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600, must-revalidate',
    },
  });
}
