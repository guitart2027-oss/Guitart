import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import LessonModel from '@/models/Lesson';
import LessonAccessModel from '@/models/LessonAccess';
import LessonProgressModel from '@/models/LessonProgress';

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

// GET /api/lessons/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid lesson ID' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const lesson = await LessonModel.findById(id).lean();
    if (!lesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        lesson: serializeLesson(lesson),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch lesson' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PUT /api/lessons/[id]
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await req.json();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid lesson ID' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.title = String(body.title).trim();
    if (body.description !== undefined) updateData.description = String(body.description).trim();
    if (body.level !== undefined) updateData.level = body.level;
    if (body.lessonNumber !== undefined) updateData.lessonNumber = Number(body.lessonNumber);
    if (body.videoUrl !== undefined) updateData.videoUrl = String(body.videoUrl || '').trim();
    if (body.audioUrl !== undefined) updateData.audioUrl = String(body.audioUrl || '').trim();
    if (body.tabFileUrl !== undefined) updateData.tabFileUrl = String(body.tabFileUrl || '').trim();
    if (body.tabPreviewText !== undefined) updateData.tabPreviewText = String(body.tabPreviewText || '').trim();
    if (body.thumbnail !== undefined) updateData.thumbnail = String(body.thumbnail || '').trim();
    if (body.durationMinutes !== undefined) updateData.durationMinutes = Number(body.durationMinutes) || 30;
    if (body.instructorNotes !== undefined) updateData.instructorNotes = String(body.instructorNotes || '').trim();
    if (body.isPublic !== undefined) updateData.isPublic = !!body.isPublic;

    const lesson = await LessonModel.findByIdAndUpdate(id, { $set: updateData }, {
      returnDocument: 'after',
      runValidators: true,
    }).lean();

    if (!lesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        lesson: serializeLesson(lesson),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update lesson' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/lessons/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid lesson ID' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const deleted = await LessonModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    // Clean up orphaned access permissions and student progress for this lesson
    await Promise.all([
      LessonAccessModel.deleteMany({ lessonId: id }),
      LessonProgressModel.deleteMany({ lessonId: id }),
    ]);

    return NextResponse.json(
      { success: true, message: 'Lesson deleted' },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete lesson' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
