import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import BillingSettings from '@/models/BillingSettings';
import {
  DEFAULT_NOTICE_BOARD,
  DEFAULT_DELIVERY_FEES,
  DEFAULT_LEGAL_POLICIES,
  DEFAULT_PLATFORM_SETTINGS,
} from '@/lib/defaults';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// Helper to get or create clean settings (no demo coupons or active demo notice)
async function getOrCreateBillingSettings() {
  let settings = (await BillingSettings.findOne().lean()) as any;
  if (!settings) {
    const created = await BillingSettings.create({
      bKashNumber: DEFAULT_PLATFORM_SETTINGS.bKashNumber,
      insideDhakaDeliveryFee: DEFAULT_DELIVERY_FEES.insideDhaka,
      outsideDhakaDeliveryFee: DEFAULT_DELIVERY_FEES.outsideDhaka,
      coupons: [],
      noticeBoard: DEFAULT_NOTICE_BOARD,
      faviconUrl: DEFAULT_PLATFORM_SETTINGS.faviconUrl,
      directorName: 'Ershad Zaman',
      academyEmail: DEFAULT_PLATFORM_SETTINGS.academyEmail,
      academyPhone: DEFAULT_PLATFORM_SETTINGS.academyPhone,
      address: DEFAULT_PLATFORM_SETTINGS.address,
      socialLinks: [],
      legalPolicies: DEFAULT_LEGAL_POLICIES,
    });
    settings = created.toObject ? created.toObject() : created;
  }
  return settings;
}

function normalizeNoticeBoard(nb: any) {
  const validTypes = ['info', 'warning', 'announcement', 'event'];
  return {
    isActive: nb?.isActive === true,
    title: typeof nb?.title === 'string' ? nb.title : '',
    message: typeof nb?.message === 'string' ? nb.message : '',
    type: validTypes.includes(nb?.type) ? nb.type : 'announcement',
    linkLabel: typeof nb?.linkLabel === 'string' ? nb.linkLabel : '',
    linkUrl: typeof nb?.linkUrl === 'string' ? nb.linkUrl : '',
    updatedAt: typeof nb?.updatedAt === 'string' ? nb.updatedAt : '',
  };
}

function serializeBillingResponse(settings: any) {
  return {
    success: true,
    bKashNumber: settings.bKashNumber || DEFAULT_PLATFORM_SETTINGS.bKashNumber,
    deliveryFees: {
      insideDhaka: settings.insideDhakaDeliveryFee ?? DEFAULT_DELIVERY_FEES.insideDhaka,
      outsideDhaka: settings.outsideDhakaDeliveryFee ?? DEFAULT_DELIVERY_FEES.outsideDhaka,
    },
    coupons: Array.isArray(settings.coupons) ? settings.coupons : [],
    noticeBoard: normalizeNoticeBoard(settings.noticeBoard || DEFAULT_NOTICE_BOARD),
    legalPolicies: settings.legalPolicies || DEFAULT_LEGAL_POLICIES,
    platformSettings: {
      bKashNumber: settings.bKashNumber || DEFAULT_PLATFORM_SETTINGS.bKashNumber,
      faviconUrl: settings.faviconUrl || '/favicon.ico',
      directorName: settings.directorName || 'Ershad Zaman',
      academyEmail: settings.academyEmail || DEFAULT_PLATFORM_SETTINGS.academyEmail,
      academyPhone: settings.academyPhone || DEFAULT_PLATFORM_SETTINGS.academyPhone,
      address: settings.address || DEFAULT_PLATFORM_SETTINGS.address,
      socialLinks: Array.isArray(settings.socialLinks) ? settings.socialLinks : [],
    },
  };
}

// GET /api/billing
export async function GET() {
  try {
    await connectToDatabase();
    const settings = await getOrCreateBillingSettings();

    return NextResponse.json(serializeBillingResponse(settings), {
      headers: NO_CACHE_HEADERS,
    });
  } catch (error: any) {
    console.error('GET /api/billing error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load billing settings' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/billing — update delivery fees, coupons, notice board, legal policies, or platform settings
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const {
      action,
      bKashNumber,
      deliveryFees,
      coupons,
      noticeBoard,
      platformSettings,
      legalPolicies,
    } = body;

    const updateSet: Record<string, any> = {};

    if (bKashNumber) {
      updateSet.bKashNumber = bKashNumber.trim();
    }

    if (action === 'updatePlatformSettings' || platformSettings) {
      const p = platformSettings || body;
      if (p.faviconUrl !== undefined) updateSet.faviconUrl = p.faviconUrl;
      if (p.directorName !== undefined) updateSet.directorName = p.directorName;
      if (p.academyEmail !== undefined) updateSet.academyEmail = p.academyEmail;
      if (p.academyPhone !== undefined) updateSet.academyPhone = p.academyPhone;
      if (p.address !== undefined) updateSet.address = p.address;
      if (p.socialLinks !== undefined) updateSet.socialLinks = p.socialLinks;
      if (p.bKashNumber !== undefined) updateSet.bKashNumber = p.bKashNumber;
    }

    if (action === 'updateBKashNumber' && bKashNumber) {
      updateSet.bKashNumber = bKashNumber.trim();
    } else if (action === 'updateDeliveryFees' && deliveryFees) {
      updateSet.insideDhakaDeliveryFee = Number(deliveryFees.insideDhaka) || 0;
      updateSet.outsideDhakaDeliveryFee = Number(deliveryFees.outsideDhaka) || 0;
    } else if (action === 'updateNoticeBoard' && noticeBoard) {
      updateSet.noticeBoard = {
        ...normalizeNoticeBoard(noticeBoard),
        updatedAt: new Date().toISOString(),
      };
    } else if (action === 'updateCoupons' && Array.isArray(coupons)) {
      updateSet.coupons = coupons;
    } else if (action === 'updateLegalPolicies' && legalPolicies) {
      updateSet.legalPolicies = legalPolicies;
    } else if (action === 'saveAll') {
      if (bKashNumber) updateSet.bKashNumber = bKashNumber.trim();
      if (deliveryFees) {
        updateSet.insideDhakaDeliveryFee = Number(deliveryFees.insideDhaka) || 0;
        updateSet.outsideDhakaDeliveryFee = Number(deliveryFees.outsideDhaka) || 0;
      }
      if (coupons && Array.isArray(coupons)) updateSet.coupons = coupons;
      if (noticeBoard) {
        updateSet.noticeBoard = {
          ...normalizeNoticeBoard(noticeBoard),
          updatedAt: new Date().toISOString(),
        };
      }
      if (legalPolicies) {
        updateSet.legalPolicies = legalPolicies;
      }
      if (platformSettings) {
        if (platformSettings.faviconUrl !== undefined) updateSet.faviconUrl = platformSettings.faviconUrl;
        if (platformSettings.directorName !== undefined) updateSet.directorName = platformSettings.directorName;
        if (platformSettings.academyEmail !== undefined) updateSet.academyEmail = platformSettings.academyEmail;
        if (platformSettings.academyPhone !== undefined) updateSet.academyPhone = platformSettings.academyPhone;
        if (platformSettings.address !== undefined) updateSet.address = platformSettings.address;
        if (platformSettings.socialLinks !== undefined) updateSet.socialLinks = platformSettings.socialLinks;
      }
    }

    const updatedDoc = (await BillingSettings.findOneAndUpdate(
      {},
      { $set: updateSet },
      { returnDocument: 'after', upsert: true, lean: true, setDefaultsOnInsert: true }
    )) as any;

    return NextResponse.json(serializeBillingResponse(updatedDoc), {
      headers: NO_CACHE_HEADERS,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save billing settings' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
