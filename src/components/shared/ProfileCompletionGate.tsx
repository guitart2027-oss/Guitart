'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, UserCheck, AlertCircle, ArrowRight } from 'lucide-react';

interface ProfileCompletionGateProps {
  missingFields: string[];
  profileHref?: string;
  compact?: boolean;
  title?: string;
  description?: string;
}

export const ProfileCompletionGate: React.FC<ProfileCompletionGateProps> = ({
  missingFields,
  profileHref = '/student/profile?complete=1',
  compact = false,
  title = 'Complete Your Profile to View Lessons',
  description = 'Students who sign up with Google or have incomplete details must complete their required profile information before viewing or starting any academy lessons.',
}) => {
  return (
    <div
      className={`${
        compact ? 'p-8' : 'max-w-2xl mx-auto px-6 py-14'
      } text-center space-y-6 bg-zinc-900 border border-amber-500/40 rounded-3xl backdrop-blur-md shadow-2xl animate-fade-in`}
    >
      <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-lg shadow-amber-950/40 relative">
        <UserCheck className="w-8 h-8" />
        <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-zinc-950 border border-amber-500/50 flex items-center justify-center text-amber-400">
          <Lock className="w-3 h-3" />
        </span>
      </div>

      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-mono font-bold uppercase tracking-wider">
          <AlertCircle className="w-3.5 h-3.5" />
          Profile Completion Required
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-300 max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      </div>

      {missingFields.length > 0 && (
        <div className="max-w-sm mx-auto p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 text-left space-y-2">
          <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            Missing Required Information:
          </p>
          <ul className="space-y-1.5">
            {missingFields.map((field) => (
              <li
                key={field}
                className="text-xs font-semibold text-amber-300 flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                <span>{field}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href={profileHref}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-zinc-950 font-extrabold text-xs sm:text-sm transition shadow-lg shadow-amber-950/50 inline-flex items-center gap-2 hover:scale-105 active:scale-95"
        >
          <span>Complete Profile Info Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
