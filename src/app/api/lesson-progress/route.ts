import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import LessonProgressModel from '@/models/LessonProgress';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

const VALID_PROGRESS_STATUSES = new Set(['Locked', 'Unlocked', 'In Progress', 'Completed']);

// GET /api/lesson-progress?studentId=xxx
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');
    const lessonId = searchParams.get('lessonId');

    const query: Record<string, unknown> = {};
    if (studentId) query.studentId = studentId;
    if (lessonId) query.lessonId = lessonId;

    const records = await LessonProgressModel.find(query).lean();

    return NextResponse.json(
      {
        success: true,
        lessonProgress: records.map((r) => ({
          studentId: r.studentId,
          lessonId: r.lessonId,
          status: r.status,
          lastAccessed: r.lastAccessed ? r.lastAccessed.toISOString().split('T')[0] : undefined,
          completedAt: r.completedAt ? r.completedAt.toISOString().split('T')[0] : undefined,
        })),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch lesson progress' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/lesson-progress — upsert canonical progress record and clean alias duplicates
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const studentId = String(body.studentId || '').trim();
    const lessonId = String(body.lessonId || '').trim();
    const status = String(body.status || '').trim();
    const aliasStudentIds: string[] = Array.isArray(body.aliasStudentIds)
      ? body.aliasStudentIds
          .map((s: unknown) => String(s || '').trim())
          .filter((s: string) => s && s !== studentId)
      : [];

    if (!studentId || !lessonId || !VALID_PROGRESS_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: 'studentId, lessonId, and a valid status are required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (aliasStudentIds.length > 0) {
      await LessonProgressModel.deleteMany({
        studentId: { $in: aliasStudentIds },
        lessonId,
      });
    }

    const now = new Date();
    const updateOp: Record<string, unknown> =
      status === 'Completed'
        ? {
            $set: {
              status,
              lastAccessed: now,
              completedAt: now,
            },
          }
        : {
            $set: {
              status,
              lastAccessed: now,
            },
            $unset: {
              completedAt: '',
            },
          };

    const record = await LessonProgressModel.findOneAndUpdate(
      { studentId, lessonId },
      updateOp,
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();

    return NextResponse.json(
      {
        success: true,
        lessonProgress: {
          studentId: record!.studentId,
          lessonId: record!.lessonId,
          status: record!.status,
          lastAccessed: record!.lastAccessed ? record!.lastAccessed.toISOString().split('T')[0] : undefined,
          completedAt: record!.completedAt ? record!.completedAt.toISOString().split('T')[0] : undefined,
        },
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update lesson progress' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
