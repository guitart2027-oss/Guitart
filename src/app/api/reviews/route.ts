import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Review from '@/models/Review';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// GET /api/reviews - Get all reviews
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const query: Record<string, unknown> = {};
    if (status && status !== 'All') {
      query.status = status;
    }

    const docs = await Review.find(query).sort({ createdAt: -1 }).lean();

    return NextResponse.json(
      {
        success: true,
        reviews: docs.map((d) => ({
          id: d._id.toString(),
          studentId: d.studentId || '',
          studentEmail: d.studentEmail,
          name: d.name,
          level: d.level,
          avatar: d.avatar || '',
          rating: d.rating,
          comment: d.comment,
          status: d.status,
          createdAt: (d.createdAt as Date)?.toISOString() || new Date().toISOString(),
        })),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/reviews error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch reviews' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/reviews - Submit or update review
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { studentId, studentEmail, name, level, avatar, rating, comment } = body;

    const normalizedEmail = (studentEmail || '').trim().toLowerCase();
    const trimmedName = (name || '').trim();
    const trimmedComment = (comment || '').trim();
    const parsedRating = Math.min(5, Math.max(1, Number(rating) || 5));

    if (!normalizedEmail || !trimmedName || !trimmedComment) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and review comment are required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (trimmedComment.length < 5) {
      return NextResponse.json(
        { success: false, error: 'Please write a review with at least 5 characters.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    await connectToDatabase();

    let doc = await Review.findOne({ studentEmail: normalizedEmail });

    if (doc) {
      doc.name = trimmedName;
      doc.comment = trimmedComment;
      doc.rating = parsedRating;
      if (level) doc.level = level;
      if (avatar !== undefined) doc.avatar = avatar || '';
      if (studentId) doc.studentId = studentId;
      doc.status = 'Approved';
      await doc.save();
    } else {
      doc = await Review.create({
        studentId: studentId || '',
        studentEmail: normalizedEmail,
        name: trimmedName,
        level: level || 'Beginner Student',
        avatar: avatar || '',
        rating: parsedRating,
        comment: trimmedComment,
        status: 'Approved',
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Your review has been submitted successfully! ✨',
        review: {
          id: doc._id.toString(),
          studentId: doc.studentId || '',
          studentEmail: doc.studentEmail,
          name: doc.name,
          level: doc.level,
          avatar: doc.avatar || '',
          rating: doc.rating,
          comment: doc.comment,
          status: doc.status,
          createdAt: (doc.createdAt as Date)?.toISOString() || new Date().toISOString(),
        },
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('API /api/reviews error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to submit review.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
