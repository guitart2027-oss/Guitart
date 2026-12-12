import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import User from '@/models/User';

export const dynamic = 'force-dynamic';

function serializeUser(userDoc: any) {
  const validLevel =
    userDoc.level === 'Beginner' || userDoc.level === 'Intermediate' || userDoc.level === 'Advanced'
      ? userDoc.level
      : undefined;
  return {
    id: userDoc._id.toString(),
    firebaseUid: userDoc.firebaseUid || userDoc._id.toString(),
    email: userDoc.email,
    fullName: userDoc.fullName,
    role: userDoc.role,
    mobile: userDoc.mobile || '',
    dateOfBirth: userDoc.dateOfBirth || '',
    level: validLevel,
    levelLocked: typeof userDoc.levelLocked === 'boolean' ? userDoc.levelLocked : Boolean(validLevel),
    googleAuthDisabled: Boolean(userDoc.googleAuthDisabled),
    registrationDate: userDoc.registrationDate,
    status: userDoc.status,
    avatarUrl: userDoc.avatarUrl || '',
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    const normalizedEmail = (email || '').trim().toLowerCase();
    const trimmedPassword = (password || '').trim();

    if (!normalizedEmail || !trimmedPassword) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const adminEmails = Array.from(
      new Set(
        [
          (process.env.ADMIN_EMAIL || '').toLowerCase().trim(),
          (process.env.ADMIN_DEFAULT_EMAIL || '').toLowerCase().trim(),
          (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase().trim(),
        ].filter(Boolean)
      )
    );

    const adminDefaultPassword =
      process.env.ADMIN_DEFAULT_PASSWORD ||
      process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
      'admin123';

    // 1. Check MongoDB user record first
    let userDoc = await User.findOne({ email: normalizedEmail });

    if (userDoc) {
      const isConfiguredAdmin = adminEmails.includes(normalizedEmail) || userDoc.role === 'admin';
      const passwordMatches =
        (userDoc.password && userDoc.password === trimmedPassword) ||
        (isConfiguredAdmin && !userDoc.password && trimmedPassword === adminDefaultPassword);

      if (passwordMatches) {
        if (isConfiguredAdmin && userDoc.role !== 'admin') {
          userDoc.role = 'admin';
          userDoc.status = 'Active';
          await userDoc.save();
        }
        return NextResponse.json({
          success: true,
          user: serializeUser(userDoc),
        });
      }

      if (!userDoc.password && !isConfiguredAdmin) {
        return NextResponse.json(
          {
            success: false,
            googleOnly: true,
            error:
              'This account uses Google sign-in. Click Google below, or use Forgot password to set a login password.',
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { success: false, error: 'Invalid email or password. Please verify and try again.' },
        { status: 401 }
      );
    }

    // 2. First-time admin bootstrap using configured env credentials -> persist real admin in MongoDB
    if (adminEmails.includes(normalizedEmail) && trimmedPassword === adminDefaultPassword) {
      userDoc = await User.create({
        firebaseUid: `admin-${Date.now()}`,
        email: normalizedEmail,
        password: trimmedPassword,
        fullName: normalizedEmail.split('@')[0],
        role: 'admin',
        mobile: '',
        dateOfBirth: '',
        level: 'Advanced',
        registrationDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        avatarUrl: '',
      });

      return NextResponse.json({
        success: true,
        user: serializeUser(userDoc),
      });
    }

    return NextResponse.json(
      {
        success: false,
        notFound: true,
        error: 'Invalid email or password. Please verify and try again.',
      },
      { status: 404 }
    );
  } catch (err: any) {
    console.error('API /api/auth/login error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication failed.' },
      { status: 500 }
    );
  }
}
