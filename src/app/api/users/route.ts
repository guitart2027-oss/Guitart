import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import UserModel from '@/models/User';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// GET /api/users?role=student
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role');
    const status = searchParams.get('status');

    const query: Record<string, unknown> = {};
    if (role && role !== 'All') query.role = role;
    if (status && status !== 'All') query.status = status;

    const users = await UserModel.find(query).sort({ registrationDate: -1, createdAt: -1 }).lean();

    return NextResponse.json(
      {
        success: true,
        users: users.map((u) => {
          const validLevel =
            u.level === 'Beginner' || u.level === 'Intermediate' || u.level === 'Advanced'
              ? u.level
              : undefined;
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
        }),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('GET /api/users error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch users' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
