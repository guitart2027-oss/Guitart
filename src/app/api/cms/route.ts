import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import CmsSectionModel from '@/models/CmsSection';
import { DEFAULT_CMS_SECTIONS } from '@/lib/defaults';
import { normalizeCmsStyle } from '@/lib/cmsFormatting';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function serializeCmsSection(s: any) {
  return {
    id: s.sectionKey,
    title: s.title,
    subtitle: s.subtitle || '',
    content: s.content,
    imageUrl: s.imageUrl || '',
    buttonText: s.buttonText || '',
    buttonLink: s.buttonLink || '',
    enabled: Boolean(s.enabled),
    order: Number(s.order) || 1,
    style: normalizeCmsStyle(s.style),
    updatedAt: s.updatedAt ? new Date(s.updatedAt).toISOString() : undefined,
  };
}

async function ensureCmsStructureExists() {
  const existing = await CmsSectionModel.find({}, { sectionKey: 1 }).lean();
  const existingKeys = new Set(existing.map((d: any) => d.sectionKey));
  const missing = DEFAULT_CMS_SECTIONS.filter((s) => !existingKeys.has(s.id));

  if (missing.length > 0) {
    await CmsSectionModel.insertMany(
      missing.map((s) => ({
        sectionKey: s.id,
        title: s.title,
        subtitle: s.subtitle || '',
        content: s.content,
        imageUrl: s.imageUrl || '',
        buttonText: s.buttonText || '',
        buttonLink: s.buttonLink || '',
        enabled: s.enabled,
        order: s.order,
        style: normalizeCmsStyle(s.style),
      })),
      { ordered: false }
    ).catch(() => {
      // Ignore duplicate key race if two requests seed simultaneously
    });
  }
}

async function getSortedSerializedSections() {
  const sections = await CmsSectionModel.find().sort({ order: 1, sectionKey: 1 }).lean();
  return sections.map(serializeCmsSection);
}

// GET /api/cms
export async function GET() {
  try {
    await connectToDatabase();
    await ensureCmsStructureExists();

    const cmsSections = await getSortedSerializedSections();

    return NextResponse.json(
      {
        success: true,
        cmsSections,
        syncedAt: new Date().toISOString(),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch CMS sections' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PATCH /api/cms?key=sec-hero — update a specific section
export async function PATCH(req: NextRequest) {
  try {
    await connectToDatabase();
    await ensureCmsStructureExists();

    const { searchParams } = new URL(req.url);
    const key = searchParams.get('key');
    if (!key) {
      return NextResponse.json(
        { success: false, error: 'key param required' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const body = await req.json();

    const updateData: Record<string, any> = {};
    if (body.title !== undefined) updateData.title = String(body.title);
    if (body.subtitle !== undefined) updateData.subtitle = String(body.subtitle);
    if (body.content !== undefined) updateData.content = String(body.content);
    if (body.imageUrl !== undefined) updateData.imageUrl = String(body.imageUrl);
    if (body.buttonText !== undefined) updateData.buttonText = String(body.buttonText);
    if (body.buttonLink !== undefined) updateData.buttonLink = String(body.buttonLink);
    if (body.enabled !== undefined) updateData.enabled = Boolean(body.enabled);
    if (body.order !== undefined) updateData.order = Number(body.order);
    if (body.style !== undefined) updateData.style = normalizeCmsStyle(body.style);

    const section = (await CmsSectionModel.findOneAndUpdate(
      { sectionKey: key },
      { $set: updateData },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    ).lean()) as any;

    if (!section) {
      return NextResponse.json(
        { success: false, error: 'Section not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const cmsSections = await getSortedSerializedSections();

    return NextResponse.json(
      {
        success: true,
        cmsSection: serializeCmsSection(section),
        cmsSections,
        syncedAt: new Date().toISOString(),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update CMS section' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PUT /api/cms — atomic batch operations (reorder, reset, resetAll)
export async function PUT(req: NextRequest) {
  try {
    await connectToDatabase();
    await ensureCmsStructureExists();

    const body = await req.json();
    const { action } = body || {};

    if (action === 'reorder') {
      const orderedIds: unknown = body.orderedIds;
      if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
        return NextResponse.json(
          { success: false, error: 'orderedIds array is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const uniqueIds = Array.from(new Set(orderedIds.map((id) => String(id))));
      const ops = uniqueIds.map((sectionKey, index) => ({
        updateOne: {
          filter: { sectionKey },
          update: { $set: { order: index + 1 } },
        },
      }));

      await CmsSectionModel.bulkWrite(ops, { ordered: true });
      const cmsSections = await getSortedSerializedSections();

      return NextResponse.json(
        {
          success: true,
          cmsSections,
          syncedAt: new Date().toISOString(),
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    if (action === 'reset') {
      const key = String(body.key || '');
      const fallback = DEFAULT_CMS_SECTIONS.find((s) => s.id === key);
      if (!fallback) {
        return NextResponse.json(
          { success: false, error: `Unknown CMS section key: ${key}` },
          { status: 404, headers: NO_CACHE_HEADERS }
        );
      }

      const updated = (await CmsSectionModel.findOneAndUpdate(
        { sectionKey: key },
        {
          $set: {
            title: fallback.title,
            subtitle: fallback.subtitle || '',
            content: fallback.content,
            imageUrl: fallback.imageUrl || '',
            buttonText: fallback.buttonText || '',
            buttonLink: fallback.buttonLink || '',
            enabled: fallback.enabled,
            style: {},
          },
        },
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
      ).lean()) as any;

      const cmsSections = await getSortedSerializedSections();

      return NextResponse.json(
        {
          success: true,
          cmsSection: serializeCmsSection(updated),
          cmsSections,
          syncedAt: new Date().toISOString(),
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    if (action === 'resetAll') {
      const ops = DEFAULT_CMS_SECTIONS.map((s) => ({
        updateOne: {
          filter: { sectionKey: s.id },
          update: {
            $set: {
              title: s.title,
              subtitle: s.subtitle || '',
              content: s.content,
              imageUrl: s.imageUrl || '',
              buttonText: s.buttonText || '',
              buttonLink: s.buttonLink || '',
              enabled: s.enabled,
              order: s.order,
              style: {},
            },
          },
          upsert: true,
        },
      }));

      await CmsSectionModel.bulkWrite(ops, { ordered: true });
      const cmsSections = await getSortedSerializedSections();

      return NextResponse.json(
        {
          success: true,
          cmsSections,
          syncedAt: new Date().toISOString(),
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Unsupported CMS action' },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to execute CMS action' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
