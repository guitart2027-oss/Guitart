import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import User from '@/models/User';

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, email, currentPassword, newPassword } = body || {};

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedCurrent = typeof currentPassword === 'string' ? currentPassword.trim() : '';
    const trimmedNew = typeof newPassword === 'string' ? newPassword.trim() : '';

    if (!normalizedEmail && !userId) {
      return NextResponse.json(
        { success: false, error: 'Account identifier is required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (!trimmedCurrent) {
      return NextResponse.json(
        { success: false, error: 'Current password is required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (!trimmedNew || trimmedNew.length < 6) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 6 characters long.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (trimmedNew === trimmedCurrent) {
      return NextResponse.json(
        { success: false, error: 'New password must be different from your current password.' },
        { status: 400, headers: NO_CACHE_HEADERS }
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

    let userDoc: any = null;
    if (userId && mongoose.Types.ObjectId.isValid(String(userId))) {
      userDoc = await User.findById(userId);
    }
    if (!userDoc && normalizedEmail) {
      userDoc = await User.findOne({ email: normalizedEmail });
    }
    if (!userDoc && userId) {
      userDoc = await User.findOne({ firebaseUid: String(userId) });
    }

    // Bootstrap configured admin record if they haven't been persisted in MongoDB yet
    if (!userDoc && normalizedEmail && adminEmails.includes(normalizedEmail)) {
      if (trimmedCurrent !== adminDefaultPassword) {
        return NextResponse.json(
          { success: false, error: 'Current password is incorrect.' },
          { status: 401, headers: NO_CACHE_HEADERS }
        );
      }

      userDoc = await User.create({
        firebaseUid: `admin-${Date.now()}`,
        email: normalizedEmail,
        password: trimmedNew,
        fullName: normalizedEmail.split('@')[0],
        role: 'admin',
        mobile: '',
        dateOfBirth: '',
        level: 'Advanced',
        levelLocked: true,
        registrationDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        avatarUrl: '',
      });

      return NextResponse.json(
        {
          success: true,
          message: 'Password updated successfully.',
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    if (!userDoc) {
      return NextResponse.json(
        { success: false, error: 'Account not found.' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const userEmail = (userDoc.email || '').toLowerCase().trim();
    const isConfiguredAdmin = adminEmails.includes(userEmail) || userDoc.role === 'admin';

    const currentPasswordMatches =
      (userDoc.password && userDoc.password === trimmedCurrent) ||
      (isConfiguredAdmin && !userDoc.password && trimmedCurrent === adminDefaultPassword);

    if (!currentPasswordMatches) {
      return NextResponse.json(
        {
          success: false,
          error: !userDoc.password && !isConfiguredAdmin
            ? 'Your account does not have a password yet. Use the password reset link to create one.'
            : 'Current password is incorrect. Please check and try again.',
        },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    userDoc.password = trimmedNew;
    if (isConfiguredAdmin) {
      userDoc.role = 'admin';
      userDoc.status = 'Active';
    }
    await userDoc.save();

    return NextResponse.json(
      {
        success: true,
        message: 'Password updated and synced to database successfully.',
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('POST /api/auth/change-password error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update password.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
