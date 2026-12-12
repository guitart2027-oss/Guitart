import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import LessonModel from '@/models/Lesson';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function serializeLesson(l: any) {
  return {
    id: l._id.toString(),
    title: l.title || '',
    description: l.description || '',
    level: l.level || 'Beginner',
    lessonNumber: Number(l.lessonNumber) || 1,
    videoUrl: l.videoUrl || '',
    audioUrl: l.audioUrl || '',
    tabFileUrl: l.tabFileUrl || '',
    tabPreviewText: l.tabPreviewText || '',
    thumbnail: l.thumbnail || '',
    durationMinutes: Number(l.durationMinutes) || 30,
    instructorNotes: l.instructorNotes || '',
    isPublic: !!l.isPublic,
    createdAt:
      l.createdAt instanceof Date
        ? l.createdAt.toISOString().split('T')[0]
        : String(l.createdAt || new Date().toISOString().split('T')[0]),
  };
}

// GET /api/lessons
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const level = searchParams.get('level');
    const publicOnly = searchParams.get('publicOnly') === 'true';

    const query: Record<string, unknown> = {};
    if (level && level !== 'All') query.level = level;
    if (publicOnly) query.isPublic = true;

    const lessons = await LessonModel.find(query)
      .sort({ lessonNumber: 1, createdAt: 1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        lessons: lessons.map(serializeLesson),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/lessons error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch lessons' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/lessons
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const level = body.level || 'Beginner';

    if (!title || !description) {
      return NextResponse.json(
        { success: false, error: 'Lesson title and description are required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    let lessonNumber = Number(body.lessonNumber);
    if (!Number.isFinite(lessonNumber) || lessonNumber <= 0) {
      const last = await LessonModel.findOne().sort({ lessonNumber: -1 }).lean();
      lessonNumber = (last?.lessonNumber || 0) + 1;
    }

    const lesson = await LessonModel.create({
      title,
      description,
      level,
      lessonNumber,
      videoUrl: String(body.videoUrl || '').trim(),
      audioUrl: String(body.audioUrl || '').trim(),
      tabFileUrl: String(body.tabFileUrl || '').trim(),
      tabPreviewText: String(body.tabPreviewText || '').trim(),
      thumbnail: String(body.thumbnail || '').trim(),
      durationMinutes: Number(body.durationMinutes) || 30,
      instructorNotes: String(body.instructorNotes || '').trim(),
      isPublic: !!body.isPublic,
    });

    return NextResponse.json(
      {
        success: true,
        lesson: serializeLesson(lesson.toObject()),
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('POST /api/lessons error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to create lesson' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
