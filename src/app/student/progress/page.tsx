'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { DashboardHeader } from '@/components/shared/DashboardHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ProfileCompletionGate } from '@/components/shared/ProfileCompletionGate';
import {
  isLessonUnlockedForStudent,
  getStudentIdentifiers,
  getStudentProfileCompletion,
  formatDate,
} from '@/lib/utils';
import {
  TrendingUp,
  BookOpen,
  Award,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';

export default function StudentProgressPage() {
  const {
    lessons,
    users,
    currentUser,
    lessonAccess,
    lessonProgress,
    adminName,
    refreshLessons,
    refreshLessonAccess,
    refreshLessonProgress,
  } = useStore();
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    refreshLessons();
    refreshLessonAccess();
    refreshLessonProgress();
  }, [refreshLessons, refreshLessonAccess, refreshLessonProgress]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await Promise.allSettled([
        refreshLessons(),
        refreshLessonAccess(),
        refreshLessonProgress(),
      ]);
    } finally {
      setIsSyncing(false);
    }
  };

  const studentIdentifiers = getStudentIdentifiers(currentUser, users);
  const profileCompletion = getStudentProfileCompletion(currentUser, users);

  if (currentUser?.role === 'student' && !profileCompletion.isComplete) {
    return (
      <div className="space-y-8">
        <DashboardHeader
          title="Student Learning Progress"
          subtitle="Complete your profile info before starting curriculum lessons."
        />
        <div className="px-6">
          <ProfileCompletionGate missingFields={profileCompletion.missingFields} />
        </div>
      </div>
    );
  }

  // 1. Total Unlocked Lessons across all categories (strictly following permissions)
  const unlockedLessons = lessons.filter((l) =>
    isLessonUnlockedForStudent(l, currentUser, users, lessonAccess)
  );
  const totalUnlocked = unlockedLessons.length;

  // 2. Completed Lessons among unlocked
  const completed = unlockedLessons.filter((l) => {
    const lp = lessonProgress.find((p) => studentIdentifiers.includes(p.studentId) && p.lessonId === l.id);
    return lp?.status === 'Completed';
  }).length;

  // 3. In Progress Lessons among unlocked
  const inProgress = unlockedLessons.filter((l) => {
    const lp = lessonProgress.find((p) => studentIdentifiers.includes(p.studentId) && p.lessonId === l.id);
    return lp?.status === 'In Progress';
  }).length;

  // 4. Untouched Modules (Not completed, Not in progress)
  const untouched = Math.max(0, totalUnlocked - completed - inProgress);

  // 5. Level breakdowns (Depends on unlocked lessons of each category)
  const levels = ['Beginner', 'Intermediate', 'Advanced'];
  const levelData = levels.map((lvl) => {
    const lvlUnlockedLessons = unlockedLessons.filter((l) => l.level === lvl);
    const lvlTotal = lvlUnlockedLessons.length;
    const lvlCompleted = lvlUnlockedLessons.filter((l) => {
      const lp = lessonProgress.find((p) => studentIdentifiers.includes(p.studentId) && p.lessonId === l.id);
      return lp?.status === 'Completed';
    }).length;

    return {
      level: lvl,
      total: lvlTotal,
      completed: lvlCompleted,
      percentage: lvlTotal > 0 ? Math.round((lvlCompleted / lvlTotal) * 100) : 0,
    };
  });

  // 6. Chart Data: Completed, In Progress, Untouched
  const chartItems = [
    { name: 'Completed', value: completed, color: '#10b981' },
    { name: 'In Progress', value: inProgress, color: '#f59e0b' },
    { name: 'Untouched', value: untouched, color: '#6366f1' },
  ];

  // Active chart slices for recharts
  const pieData =
    totalUnlocked === 0
      ? [{ name: 'No Unlocked Lessons', value: 1, color: '#27272a' }]
      : chartItems.filter((item) => item.value > 0);

  return (
    <div className="space-y-8">
      <DashboardHeader
        title="Student Learning Progress"
        subtitle="Visual statistics & level completion metrics for your guitar curriculum journey."
      />

      <div className="px-6 space-y-8">
        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <span className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider">
              Total Modules
            </span>
            <p className="text-3xl font-extrabold text-white">{totalUnlocked}</p>
            <p className="text-xs text-zinc-400">Unlocked curriculum</p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
              Completed Lessons
            </span>
            <p className="text-3xl font-extrabold text-white">{completed}</p>
            <p className="text-xs text-emerald-400 font-semibold">
              {totalUnlocked > 0 ? `${Math.round((completed / totalUnlocked) * 100)}% of unlocked` : '100% Validated'}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
              In Progress
            </span>
            <p className="text-3xl font-extrabold text-white">{inProgress}</p>
            <p className="text-xs text-amber-400 font-semibold">Active learning</p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wider">
              Untouched Modules
            </span>
            <p className="text-3xl font-extrabold text-white">{untouched}</p>
            <p className="text-xs text-zinc-400">Not started yet</p>
          </div>
        </div>

        {/* Charts & Level Breakdown Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Level Breakdown Progress Bars Left */}
          <div className="lg:col-span-7 p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-6 shadow-xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span>Curriculum Completion by Level</span>
            </h3>

            <div className="space-y-6">
              {levelData.map((lvl) => (
                <div key={lvl.level} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-white flex items-center gap-2">
                      <StatusBadge status={lvl.level} size="sm" />
                      <span>{lvl.level} Tier</span>
                    </span>
                    <span className="text-amber-400 font-mono">
                      {lvl.completed} / {lvl.total} Lessons ({lvl.percentage}%)
                    </span>
                  </div>

                  <div className="w-full bg-zinc-950 rounded-full h-3 p-0.5 border border-zinc-800">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full transition-all duration-700"
                      style={{ width: `${lvl.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pie Chart Right */}
          <div className="lg:col-span-5 p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4 shadow-xl flex flex-col justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              <span>Lesson Status Breakdown</span>
            </h3>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={pieData.length > 1 ? 5 : 0}
                    stroke="none"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {totalUnlocked > 0 && (
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#27272a',
                        borderRadius: '12px',
                        color: '#fff',
                      }}
                    />
                  )}
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs pt-2">
              {chartItems.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-zinc-300 font-medium">{item.name}:</span>
                  <span className="text-white font-mono font-bold">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Unlocked Curriculum Lesson-by-Lesson Progress Table */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <span>Unlocked Lessons Progress ({totalUnlocked})</span>
            </h3>
            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500/40 text-zinc-300 hover:text-amber-400 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync'}</span>
            </button>
          </div>

          {unlockedLessons.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-amber-400/60 mx-auto" />
              <p className="text-sm font-bold text-white">No Unlocked Lessons Yet</p>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Once {adminName} unlocks curriculum lessons for your account, each module and your live progress will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase tracking-wider">
                    <th className="pb-3 px-4">#</th>
                    <th className="pb-3 px-4">Lesson Title</th>
                    <th className="pb-3 px-4">Level</th>
                    <th className="pb-3 px-4">Progress Status</th>
                    <th className="pb-3 px-4">Last Updated</th>
                    <th className="pb-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-medium">
                  {unlockedLessons.map((lesson) => {
                    const lp = lessonProgress.find(
                      (p) => studentIdentifiers.includes(p.studentId) && p.lessonId === lesson.id
                    );
                    const status = lp?.status || 'Unlocked';
                    const updatedDate = lp?.completedAt || lp?.lastAccessed;

                    return (
                      <tr key={lesson.id} className="hover:bg-zinc-800/40 transition">
                        <td className="py-3.5 px-4 font-mono text-zinc-400">
                          #{lesson.lessonNumber.toString().padStart(2, '0')}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-white">{lesson.title}</td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={lesson.level} size="sm" />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={status} size="sm" />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-zinc-400">
                          {updatedDate ? formatDate(updatedDate) : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/student/lessons/${lesson.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-amber-500 text-amber-400 hover:text-zinc-950 font-bold text-xs transition"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
