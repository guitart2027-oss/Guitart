import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import OrderModel from '@/models/Order';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// GET /api/orders/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }
    const order = await OrderModel.findById(id).lean();
    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, order: { id: order._id.toString(), ...order } },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch order' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PATCH /api/orders/[id] — update status fields
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }
    const body = await req.json();

    const allowedFields: Record<string, unknown> = {};
    if (body.orderStatus !== undefined) allowedFields.orderStatus = body.orderStatus;
    if (body.paymentStatus !== undefined) allowedFields.paymentStatus = body.paymentStatus;
    if (body.notes !== undefined) allowedFields.notes = body.notes;

    const order = await OrderModel.findByIdAndUpdate(
      id,
      { $set: allowedFields },
      { returnDocument: 'after' }
    ).lean();
    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        order: {
          id: order._id.toString(),
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          notes: order.notes,
        },
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update order' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
