'use client';

import React from 'react';
import { LessonCaptureGuard } from '@/components/shared/LessonCaptureGuard';

export default function StudentLessonsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LessonCaptureGuard>{children}</LessonCaptureGuard>;
}
