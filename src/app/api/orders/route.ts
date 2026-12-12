import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import OrderModel from '@/models/Order';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function serializeOrder(o: any) {
  return {
    id: o._id.toString(),
    studentId: o.studentId,
    customerName: o.customerName,
    customerMobile: o.customerMobile,
    customerEmail: o.customerEmail,
    deliveryAddress: o.deliveryAddress,
    deliveryMethod: o.deliveryMethod,
    deliveryCharge: Number(o.deliveryCharge) || 0,
    items: (o.items || []).map((item: any) => ({
      product: {
        id: item.productId,
        name: item.productName,
        description: '',
        price: Number(item.productPrice) || 0,
        images: item.productImage ? [item.productImage] : [],
        stock: 0,
        category: 'Accessories' as const,
        isActive: true,
      },
      quantity: Number(item.quantity) || 1,
    })),
    subtotal: Number(o.subtotal) || 0,
    couponCode: o.couponCode || undefined,
    couponDiscount: o.couponDiscount ? Number(o.couponDiscount) : undefined,
    totalAmount: Number(o.totalAmount) || 0,
    paymentMethod: o.paymentMethod,
    bKashTransactionId: o.bKashTransactionId || undefined,
    bKashSenderMobile: o.bKashSenderMobile || undefined,
    paymentStatus: o.paymentStatus,
    orderStatus: o.orderStatus,
    notes: o.notes || undefined,
    createdAt:
      o.createdAt instanceof Date
        ? o.createdAt.toISOString().replace('T', ' ').slice(0, 16)
        : String(o.createdAt || ''),
  };
}

// GET /api/orders?studentId=xxx
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');
    const paymentStatus = searchParams.get('paymentStatus');
    const orderStatus = searchParams.get('orderStatus');

    const query: Record<string, unknown> = {};
    if (studentId) query.studentId = studentId;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (orderStatus) query.orderStatus = orderStatus;

    const orders = await OrderModel.find(query).sort({ createdAt: -1 }).lean();

    return NextResponse.json(
      {
        success: true,
        orders: orders.map(serializeOrder),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/orders error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch orders' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/orders
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const orderItems = (body.items || []).map((item: any) => ({
      productId: item.product?.id || item.productId || 'unknown',
      productName: item.product?.name || item.productName || 'Product',
      productPrice: Number(item.product?.price ?? item.productPrice) || 0,
      productImage: item.product?.images?.[0] || item.productImage || '',
      quantity: Number(item.quantity) || 1,
    }));

    const order = await OrderModel.create({
      studentId: body.studentId || 'guest',
      customerName: body.customerName,
      customerMobile: body.customerMobile,
      customerEmail: body.customerEmail,
      deliveryAddress: body.deliveryAddress,
      deliveryMethod: body.deliveryMethod,
      deliveryCharge: Number(body.deliveryCharge) || 0,
      items: orderItems,
      subtotal: Number(body.subtotal) || 0,
      couponCode: body.couponCode || '',
      couponDiscount: Number(body.couponDiscount) || 0,
      totalAmount: Number(body.totalAmount) || 0,
      paymentMethod: body.paymentMethod,
      bKashTransactionId: body.bKashTransactionId || '',
      bKashSenderMobile: body.bKashSenderMobile || '',
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      notes: body.notes || '',
    });

    return NextResponse.json(
      {
        success: true,
        order: serializeOrder(order.toObject()),
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('POST /api/orders error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to place order' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
