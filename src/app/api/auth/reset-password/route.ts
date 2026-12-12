import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import PasswordResetToken from '@/models/PasswordResetToken';
import User from '@/models/User';
import { sendPasswordResetEmail } from '@/lib/mailer';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

const TOKEN_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, token, newPassword } = body;

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

    await connectToDatabase();

    // 1. REQUEST RESET LINK
    if (action === 'request-reset') {
      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!normalizedEmail) {
        return NextResponse.json(
          { success: false, error: 'Email address is required.' },
          { status: 400 }
        );
      }

      const adminEmails = [
        (process.env.ADMIN_EMAIL || '').toLowerCase().trim(),
        (process.env.ADMIN_DEFAULT_EMAIL || '').toLowerCase().trim(),
        (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase().trim(),
      ].filter(Boolean);

      const dbUser = await User.findOne({ email: normalizedEmail }).lean();
      const isRegistered = Boolean(dbUser) || adminEmails.includes(normalizedEmail);
      const userFullName = dbUser?.fullName || normalizedEmail.split('@')[0];

      if (!isRegistered) {
        return NextResponse.json(
          {
            success: false,
            error:
              'No registered account found with this email address. Please make sure you have signed up first.',
          },
          { status: 404 }
        );
      }

      const rawToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_MS);

      await PasswordResetToken.updateMany(
        { email: normalizedEmail, used: false },
        { $set: { used: true } }
      );

      await PasswordResetToken.create({
        email: normalizedEmail,
        token: rawToken,
        expiresAt,
        used: false,
      });

      const resetUrl = `/reset-password?token=${rawToken}&email=${encodeURIComponent(normalizedEmail)}`;
      const fullResetUrl = `${baseUrl}${resetUrl}`;

      const mailResult = await sendPasswordResetEmail({
        to: normalizedEmail,
        resetUrl: fullResetUrl,
        fullName: userFullName,
      });

      if (!mailResult.success) {
        console.warn('Mail dispatch warning:', mailResult.error);
      }

      return NextResponse.json({
        success: true,
        email: normalizedEmail,
        message: 'Password reset link sent to your email inbox.',
      });
    }

    // 2. VERIFY RESET TOKEN
    if (action === 'verify-token') {
      const rawToken = (token || '').trim();
      if (!rawToken) {
        return NextResponse.json(
          { success: false, valid: false, error: 'Reset token is required.' },
          { status: 400 }
        );
      }

      const doc = await PasswordResetToken.findOne({ token: rawToken }).lean();
      if (!doc) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            error: 'Invalid password reset link. Please request a new link.',
          },
          { status: 404 }
        );
      }

      if (doc.used) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            error: 'This password reset link has already been used. Please request a new one.',
          },
          { status: 410 }
        );
      }

      const expiresAtMs = new Date(doc.expiresAt).getTime();
      const now = Date.now();
      if (now > expiresAtMs) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            expired: true,
            error: 'This password reset link has expired. Please request a new one.',
          },
          { status: 410 }
        );
      }

      const remainingSeconds = Math.max(0, Math.floor((expiresAtMs - now) / 1000));

      return NextResponse.json({
        success: true,
        valid: true,
        email: doc.email,
        remainingSeconds,
        expiresAt: new Date(expiresAtMs).toISOString(),
      });
    }

    // 3. RESET PASSWORD VIA TOKEN
    if (action === 'reset-password') {
      const rawToken = (token || '').trim();
      const normalizedEmail = (email || '').trim().toLowerCase();
      const trimmedPassword = (newPassword || '').trim();

      if (!rawToken || !trimmedPassword) {
        return NextResponse.json(
          { success: false, error: 'Token and new password are required.' },
          { status: 400 }
        );
      }

      if (trimmedPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: 'Password must be at least 6 characters long.' },
          { status: 400 }
        );
      }

      const doc = await PasswordResetToken.findOne({ token: rawToken });
      if (!doc) {
        return NextResponse.json(
          { success: false, error: 'Invalid reset link. Please request a new link.' },
          { status: 404 }
        );
      }

      if (doc.used) {
        return NextResponse.json(
          { success: false, error: 'This reset link has already been used.' },
          { status: 410 }
        );
      }

      if (Date.now() > new Date(doc.expiresAt).getTime()) {
        return NextResponse.json(
          {
            success: false,
            error: 'This password reset link has expired. Please request a new link.',
          },
          { status: 410 }
        );
      }

      doc.used = true;
      await doc.save();

      const userEmail = (normalizedEmail || doc.email || '').toLowerCase().trim();
      if (userEmail) {
        const adminEmails = [
          (process.env.ADMIN_EMAIL || '').toLowerCase().trim(),
          (process.env.ADMIN_DEFAULT_EMAIL || '').toLowerCase().trim(),
          (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase().trim(),
        ].filter(Boolean);

        const existingUser = await User.findOne({ email: userEmail });
        if (existingUser) {
          existingUser.password = trimmedPassword;
          existingUser.googleAuthDisabled = true;
          await existingUser.save();
        } else if (adminEmails.includes(userEmail)) {
          await User.create({
            firebaseUid: `admin-${Date.now()}`,
            email: userEmail,
            password: trimmedPassword,
            fullName: userEmail.split('@')[0],
            role: 'admin',
            mobile: '',
            dateOfBirth: '',
            level: 'Advanced',
            levelLocked: true,
            googleAuthDisabled: true,
            registrationDate: new Date().toISOString().split('T')[0],
            status: 'Active',
            avatarUrl: '',
          });
        }
      }

      return NextResponse.json({
        success: true,
        googleAuthDisabled: true,
        message:
          'Password updated successfully. Please sign in using your email and new password (Continue with Google is now disabled for this account).',
      });
    }

    return NextResponse.json(
      { success: false, error: 'Unknown action parameter.' },
      { status: 400 }
    );
  } catch (err: any) {
    console.error('Password reset API error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error processing password reset.' },
      { status: 500 }
    );
  }
}
