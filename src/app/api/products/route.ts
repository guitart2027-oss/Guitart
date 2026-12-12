import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import ProductModel from '@/models/Product';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function serializeProduct(p: any) {
  return {
    id: p._id.toString(),
    name: p.name || '',
    description: p.description || '',
    price: Number(p.price) || 0,
    images: Array.isArray(p.images)
      ? p.images.filter((img: unknown) => typeof img === 'string' && img.trim().length > 0)
      : [],
    stock: Number(p.stock) || 0,
    category: p.category || 'Accessories',
    isActive: p.isActive !== false,
  };
}

// GET /api/products?category=xxx&activeOnly=false
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const activeOnly = searchParams.get('activeOnly') === 'true';

    const query: Record<string, unknown> = {};
    if (category && category !== 'All') query.category = category;
    if (activeOnly) query.isActive = true;

    const products = await ProductModel.find(query).sort({ createdAt: -1 }).lean();

    return NextResponse.json(
      {
        success: true,
        products: products.map(serializeProduct),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch products' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/products
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const cleanImages = Array.isArray(body.images)
      ? body.images.map((img: unknown) => String(img || '').trim()).filter(Boolean)
      : [];

    const product = await ProductModel.create({
      name: String(body.name || '').trim(),
      description: String(body.description || '').trim(),
      price: Number(body.price) || 0,
      images: cleanImages,
      stock: Number(body.stock) || 0,
      category: body.category || 'Accessories',
      isActive: body.isActive !== false,
    });

    return NextResponse.json(
      {
        success: true,
        product: serializeProduct(product.toObject()),
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('POST /api/products error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to create product' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
