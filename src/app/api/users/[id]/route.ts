import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import UserModel from '@/models/User';
import LessonAccessModel from '@/models/LessonAccess';
import LessonProgressModel from '@/models/LessonProgress';
import AttendanceModel from '@/models/Attendance';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

const VALID_LEVELS = new Set(['Beginner', 'Intermediate', 'Advanced']);

function serializeUser(u: any) {
  const validLevel = VALID_LEVELS.has(u.level) ? u.level : undefined;
  return {
    id: u._id.toString(),
    firebaseUid: u.firebaseUid,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    mobile: u.mobile || '',
    dateOfBirth: u.dateOfBirth || '',
    level: validLevel,
    levelLocked: typeof u.levelLocked === 'boolean' ? u.levelLocked : Boolean(validLevel),
    googleAuthDisabled: Boolean(u.googleAuthDisabled),
    registrationDate: u.registrationDate,
    status: u.status,
    avatarUrl: u.avatarUrl || '',
  };
}

// GET /api/users/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const { id: rawId } = await params;
    const id = decodeURIComponent(rawId).trim();

    let user = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      user = await UserModel.findById(id).lean();
    }
    if (!user) {
      user = await UserModel.findOne({
        $or: [{ firebaseUid: id }, { email: id.toLowerCase() }],
      }).lean();
    }
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, user: serializeUser(user) },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch user' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// PATCH /api/users/[id] — update profile or status fields
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId).trim();
  try {
    const body = await req.json();
    await connectToDatabase();

    let existingDoc: any = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      existingDoc = await UserModel.findById(id).lean();
    }
    if (!existingDoc) {
      const searchTerms: any[] = [{ firebaseUid: id }];
      if (body.email) searchTerms.push({ email: String(body.email).toLowerCase().trim() });
      if (id.includes('@')) searchTerms.push({ email: id.toLowerCase().trim() });
      existingDoc = await UserModel.findOne({ $or: searchTerms }).lean();
    }

    if (!existingDoc) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const isSelfProfileUpdate = Boolean(body.isSelfProfileUpdate);
    const existingLevelLocked =
      typeof existingDoc.levelLocked === 'boolean'
        ? existingDoc.levelLocked
        : VALID_LEVELS.has(existingDoc.level);

    const allowedFields: Record<string, unknown> = {};
    if (body.fullName !== undefined) allowedFields.fullName = body.fullName;
    if (body.mobile !== undefined) allowedFields.mobile = body.mobile;
    if (body.dateOfBirth !== undefined) allowedFields.dateOfBirth = body.dateOfBirth;
    if (body.avatarUrl !== undefined) allowedFields.avatarUrl = body.avatarUrl;

    if (isSelfProfileUpdate) {
      // Student can set Guitar Skill Level strictly ONE TIME if not yet locked; afterwards only Admin can update it
      if (body.level !== undefined && VALID_LEVELS.has(body.level) && !existingLevelLocked) {
        allowedFields.level = body.level;
        allowedFields.levelLocked = true;
      }
    } else {
      // Admin update
      if (body.level !== undefined && VALID_LEVELS.has(body.level)) {
        allowedFields.level = body.level;
        allowedFields.levelLocked = true;
      }
      if (body.status !== undefined) allowedFields.status = body.status;
      if (body.role !== undefined) allowedFields.role = body.role;
    }

    const userDoc = await UserModel.findByIdAndUpdate(
      existingDoc._id,
      { $set: allowedFields },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!userDoc) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: true, user: serializeUser(userDoc) },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('PATCH /api/users/[id] error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update user' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE /api/users/[id] — permanently removes user and related records from database
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId).trim();
  try {
    await connectToDatabase();

    let deletedUser: any = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      deletedUser = await UserModel.findByIdAndDelete(id).lean();
    }
    if (!deletedUser) {
      deletedUser = await UserModel.findOneAndDelete({
        $or: [{ firebaseUid: id }, { email: id.toLowerCase() }],
      }).lean();
    }

    if (!deletedUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const identifiers = Array.from(
      new Set([
        deletedUser._id.toString(),
        deletedUser.firebaseUid,
        deletedUser.email?.toLowerCase(),
      ].filter(Boolean))
    );

    await Promise.all([
      LessonAccessModel.deleteMany({ studentId: { $in: identifiers } }),
      LessonProgressModel.deleteMany({ studentId: { $in: identifiers } }),
      AttendanceModel.deleteMany({ studentId: { $in: identifiers } }),
    ]);

    return NextResponse.json(
      { success: true, message: 'User permanently deleted from database' },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('DELETE /api/users/[id] error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete user' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
