import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import User from '@/models/User';
import { UserRole, StudentLevel } from '@/lib/types';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL ||
  process.env.ADMIN_DEFAULT_EMAIL ||
  process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
  'ershad@guitart.com'
)
  .toLowerCase()
  .trim();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      firebaseUid,
      email,
      password,
      fullName,
      mobile,
      dateOfBirth,
      level,
      avatarUrl,
      mode = 'signup', // 'login' | 'signup'
      provider = 'email', // 'google' | 'apple' | 'email'
      allowCreate = false,
    } = body;

    if (!firebaseUid || !email) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters: firebaseUid and email' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const isAdmin = normalizedEmail === ADMIN_EMAIL;
    const assignedRole: UserRole = isAdmin ? 'admin' : 'student';
    const isOAuthProvider = provider === 'google' || provider === 'apple';
    const validLevels: StudentLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

    await connectToDatabase();

    // Prioritize exact email match first so an existing student signing in with Google always links cleanly
    let userDoc =
      (await User.findOne({ email: normalizedEmail })) ||
      (await User.findOne({ firebaseUid }));

    // If mode is 'login' (non-OAuth / allowCreate false) and the user is not found in MongoDB (and not admin), reject sign-in
    if (mode === 'login' && !allowCreate && !isOAuthProvider && !userDoc && !isAdmin) {
      return NextResponse.json(
        {
          success: false,
          notFound: true,
          error: 'No account found with this email. Please complete enrollment first.',
        },
        { status: 404 }
      );
    }

    if (userDoc && isOAuthProvider && userDoc.googleAuthDisabled) {
      return NextResponse.json(
        {
          success: false,
          googleDisabled: true,
          error:
            'Continue with Google is disabled for this account because you have reset your password. Please sign in using your email and password.',
        },
        { status: 403 }
      );
    }

    let isNewUser = false;

    if (userDoc) {
      // Preserve existing level, levelLocked, role (unless configured admin), and status
      userDoc.firebaseUid = firebaseUid;
      if (password) userDoc.password = password;
      if (fullName && !userDoc.fullName) userDoc.fullName = fullName;
      if (!isOAuthProvider) {
        if (mobile && !userDoc.mobile) userDoc.mobile = mobile;
        if (dateOfBirth && !userDoc.dateOfBirth) userDoc.dateOfBirth = dateOfBirth;
      }
      if (avatarUrl && !userDoc.avatarUrl) userDoc.avatarUrl = avatarUrl;
      if (isAdmin) {
        userDoc.role = 'admin';
        userDoc.status = 'Active';
      }
      await userDoc.save();
    } else {
      isNewUser = true;
      // For Google/OAuth signup or first-time Continue with Google:
      // Save ONLY Name, Email, and Profile Picture; user must complete DOB, Mobile Number, and 1st-time Guitar Skill Level.
      const hasValidExplicitLevel = !isOAuthProvider && validLevels.includes(level as StudentLevel);
      const initialLevel = isAdmin
        ? 'Advanced'
        : hasValidExplicitLevel
        ? (level as StudentLevel)
        : '';
      const initialLevelLocked = isAdmin ? true : hasValidExplicitLevel;

      userDoc = await User.create({
        firebaseUid,
        email: normalizedEmail,
        password: password || '',
        fullName: fullName || normalizedEmail.split('@')[0],
        role: assignedRole,
        mobile: isOAuthProvider ? '' : mobile || '',
        dateOfBirth: isOAuthProvider ? '' : dateOfBirth || '',
        level: initialLevel,
        levelLocked: initialLevelLocked,
        status: isAdmin ? 'Active' : 'Pending',
        avatarUrl: avatarUrl || '',
        registrationDate: new Date().toISOString().split('T')[0],
      });
    }

    const serializedLevel = validLevels.includes(userDoc.level as StudentLevel)
      ? (userDoc.level as StudentLevel)
      : undefined;
    const serializedLevelLocked =
      typeof userDoc.levelLocked === 'boolean' ? userDoc.levelLocked : Boolean(serializedLevel);

    return NextResponse.json({
      success: true,
      isNewUser,
      user: {
        id: userDoc._id.toString(),
        firebaseUid: userDoc.firebaseUid,
        email: userDoc.email,
        fullName: userDoc.fullName,
        role: userDoc.role,
        mobile: userDoc.mobile || '',
        dateOfBirth: userDoc.dateOfBirth || '',
        level: serializedLevel,
        levelLocked: serializedLevelLocked,
        googleAuthDisabled: Boolean(userDoc.googleAuthDisabled),
        registrationDate: userDoc.registrationDate,
        status: userDoc.status,
        avatarUrl: userDoc.avatarUrl || '',
      },
    });
  } catch (error: any) {
    console.error('API /api/auth/sync error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to sync user authentication' },
      { status: 500 }
    );
  }
}
