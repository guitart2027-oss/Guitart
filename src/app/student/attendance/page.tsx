'use client';

import React, { useEffect, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { DashboardHeader } from '@/components/shared/DashboardHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatDate, getStudentIdentifiers } from '@/lib/utils';
import { CalendarCheck, Calendar, RefreshCw } from 'lucide-react';

export default function StudentAttendancePage() {
  const { attendance, users, currentUser, adminName, refreshAttendance } = useStore();
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    refreshAttendance();
  }, [refreshAttendance]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await refreshAttendance();
    } finally {
      setIsSyncing(false);
    }
  };

  const studentIdentifiers = getStudentIdentifiers(currentUser, users);

  // Filter attendance strictly for the logged-in student, newest session first
  const studentAtt = currentUser
    ? attendance
        .filter((a) => studentIdentifiers.includes(a.studentId))
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const totalSessions = studentAtt.length;
  const present = studentAtt.filter((a) => a.status === 'Present').length;
  const late = studentAtt.filter((a) => a.status === 'Late').length;
  const absent = studentAtt.filter((a) => a.status === 'Absent').length;
  const excused = studentAtt.filter((a) => a.status === 'Excused').length;

  const attendanceRate = totalSessions > 0 ? Math.round(((present + late) / totalSessions) * 100) : 0;

  return (
    <div className="space-y-8">
      <DashboardHeader
        title="Academy Attendance Log"
        subtitle="Track your physical & live online masterclass session attendance records."
      />

      <div className="px-6 space-y-8">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1 col-span-2 sm:col-span-1">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
              Attendance Rate
            </span>
            <p className="text-3xl font-extrabold text-white">{attendanceRate}%</p>
            <p className="text-xs text-zinc-400">Total sessions: {studentAtt.length}</p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1">
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
              Present
            </span>
            <p className="text-3xl font-extrabold text-white">{present}</p>
            <p className="text-xs text-zinc-400">On time</p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1">
            <span className="text-xs font-mono font-bold text-yellow-400 uppercase tracking-wider">
              Late
            </span>
            <p className="text-3xl font-extrabold text-white">{late}</p>
            <p className="text-xs text-zinc-400">Recorded late</p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1">
            <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider">
              Absent
            </span>
            <p className="text-3xl font-extrabold text-white">{absent}</p>
            <p className="text-xs text-zinc-400">Unexcused</p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1">
            <span className="text-xs font-mono font-bold text-sky-400 uppercase tracking-wider">
              Excused
            </span>
            <p className="text-3xl font-extrabold text-white">{excused}</p>
            <p className="text-xs text-zinc-400">Notified</p>
          </div>
        </div>

        {/* Attendance Table */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              <span>Attendance History Log ({studentAtt.length})</span>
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

          {studentAtt.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="w-8 h-8" />}
              title="No Attendance Logs Yet"
              description={`Your attendance logs will appear here once recorded by ${adminName}.`}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase tracking-wider">
                    <th className="pb-3 px-4">Session Date</th>
                    <th className="pb-3 px-4">Status</th>
                    <th className="pb-3 px-4">Instructor Feedback Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-medium">
                  {studentAtt.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-800/40 transition">
                      <td className="py-4 px-4 font-mono text-zinc-200">
                        {formatDate(item.date)}
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-4 px-4 text-zinc-300">
                        {item.notes || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
