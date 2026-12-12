import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import AttendanceModel from '@/models/Attendance';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

const VALID_STATUSES = new Set(['Present', 'Absent', 'Late', 'Excused']);

function serializeAttendance(a: any) {
  return {
    id: a._id.toString(),
    studentId: a.studentId,
    studentName: a.studentName,
    date: a.date,
    status: a.status,
    notes: a.notes || '',
  };
}

// GET /api/attendance?studentId=xxx&date=YYYY-MM-DD
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');
    const date = searchParams.get('date');

    const query: Record<string, unknown> = {};
    if (studentId) query.studentId = studentId;
    if (date) query.date = date;

    const records = await AttendanceModel.find(query).sort({ date: -1, updatedAt: -1, createdAt: -1 }).lean();

    return NextResponse.json(
      {
        success: true,
        attendance: records.map(serializeAttendance),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/attendance error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch attendance' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST /api/attendance — upsert by (studentId, date) so re-marking a date updates cleanly without duplicates
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const studentId = String(body.studentId || '').trim();
    const studentName = String(body.studentName || '').trim();
    const date = String(body.date || '').trim();
    const status = String(body.status || '').trim();
    const notes = String(body.notes || '').trim();

    if (!studentId || !studentName || !date || !VALID_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: 'studentId, studentName, date, and a valid status are required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const record = await AttendanceModel.findOneAndUpdate(
      { studentId, date },
      {
        $set: {
          studentId,
          studentName,
          date,
          status,
          notes,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();

    return NextResponse.json(
      {
        success: true,
        attendance: serializeAttendance(record),
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('POST /api/attendance error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to record attendance' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/attendance?id=<recordId>
export async function DELETE(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get('id') || '').trim();

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Valid attendance record id is required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const deleted = await AttendanceModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Attendance record not found.' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, id },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('DELETE /api/attendance error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete attendance record' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
