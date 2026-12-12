import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import LessonAccessModel from '@/models/LessonAccess';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// GET /api/lesson-access?studentId=xxx
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');
    const lessonId = searchParams.get('lessonId');

    const query: Record<string, unknown> = {};
    if (studentId) query.studentId = studentId;
    if (lessonId) query.lessonId = lessonId;

    const records = await LessonAccessModel.find(query).lean();

    return NextResponse.json(
      {
        success: true,
        lessonAccess: records.map((r) => ({
          studentId: r.studentId,
          lessonId: r.lessonId,
          isUnlocked: !!r.isUnlocked,
          unlockedAt: r.unlockedAt ? r.unlockedAt.toISOString().split('T')[0] : undefined,
        })),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch lesson access' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/lesson-access — grant or revoke access record (supports single or bulk lessonIds)
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const studentId = String(body.studentId || '').trim();
    const aliasStudentIds: string[] = Array.isArray(body.aliasStudentIds)
      ? body.aliasStudentIds.map((s: unknown) => String(s || '').trim()).filter((s: string) => s && s !== studentId)
      : [];

    const lessonIds: string[] = Array.isArray(body.lessonIds)
      ? body.lessonIds.map((id: unknown) => String(id || '').trim()).filter(Boolean)
      : body.lessonId
      ? [String(body.lessonId).trim()]
      : [];

    if (!studentId || lessonIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'studentId and lessonId(s) are required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const isUnlocked = !!body.isUnlocked;
    const now = new Date();

    // Remove any legacy alias duplicates for these lessons so canonical studentId is the single source of truth
    if (aliasStudentIds.length > 0) {
      await LessonAccessModel.deleteMany({
        studentId: { $in: aliasStudentIds },
        lessonId: { $in: lessonIds },
      });
    }

    const updatedRecords = await Promise.all(
      lessonIds.map(async (lessonId) => {
        const record = await LessonAccessModel.findOneAndUpdate(
          { studentId, lessonId },
          {
            $set: {
              isUnlocked,
              unlockedAt: isUnlocked ? now : undefined,
            },
          },
          { upsert: true, returnDocument: 'after' }
        ).lean();
        return {
          studentId: record!.studentId,
          lessonId: record!.lessonId,
          isUnlocked: !!record!.isUnlocked,
          unlockedAt: record!.unlockedAt ? record!.unlockedAt.toISOString().split('T')[0] : undefined,
        };
      })
    );

    return NextResponse.json(
      {
        success: true,
        lessonAccess: updatedRecords.length === 1 ? updatedRecords[0] : updatedRecords,
        records: updatedRecords,
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update lesson access' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PATCH /api/lesson-access — toggle access for studentId+lessonId
export async function PATCH(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const existing = await LessonAccessModel.findOne({
      studentId: body.studentId,
      lessonId: body.lessonId,
    });
    const newState = existing ? !existing.isUnlocked : true;

    const record = await LessonAccessModel.findOneAndUpdate(
      { studentId: body.studentId, lessonId: body.lessonId },
      { $set: { isUnlocked: newState, unlockedAt: newState ? new Date() : undefined } },
      { upsert: true, returnDocument: 'after' }
    ).lean();

    return NextResponse.json(
      {
        success: true,
        lessonAccess: {
          studentId: record!.studentId,
          lessonId: record!.lessonId,
          isUnlocked: !!record!.isUnlocked,
          unlockedAt: record!.unlockedAt ? record!.unlockedAt.toISOString().split('T')[0] : undefined,
        },
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to toggle lesson access' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
