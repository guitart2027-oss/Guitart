import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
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

// GET /api/products/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }
    const product = await ProductModel.findById(id).lean();
    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, product: serializeProduct(product) },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch product' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PUT /api/products/[id]
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }
    const body = await req.json();

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.description !== undefined) updateData.description = String(body.description).trim();
    if (body.price !== undefined) updateData.price = Number(body.price) || 0;
    if (body.stock !== undefined) updateData.stock = Number(body.stock) || 0;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.isActive !== undefined) updateData.isActive = !!body.isActive;
    if (Array.isArray(body.images)) {
      updateData.images = body.images
        .map((img: unknown) => String(img || '').trim())
        .filter(Boolean);
    }

    const product = await ProductModel.findByIdAndUpdate(id, { $set: updateData }, {
      returnDocument: 'after',
      runValidators: true,
    }).lean();
    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, product: serializeProduct(product) },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update product' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/products/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }
    const product = await ProductModel.findByIdAndDelete(id);
    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Product deleted' },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete product' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
