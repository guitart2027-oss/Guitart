import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  if (typeof amount !== 'number' || isNaN(amount)) return '৳0';
  return `৳${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length === 3 && !dateString.includes(' ')) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const year = parts[0];
    if (monthIndex >= 0 && monthIndex < 12 && !isNaN(day)) {
      return `${months[monthIndex]} ${day}, ${year}`;
    }
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function exportToCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows || !rows.length) return;
  const separator = ',';
  const keys = Object.keys(rows[0]);
  const csvContent =
    keys.join(separator) +
    '\n' +
    rows
      .map((row) => {
        return keys
          .map((k) => {
            let cell = row[k] === null || row[k] === undefined ? '' : row[k];
            cell = cell instanceof Date ? cell.toLocaleString() : cell.toString();
            cell = cell.replace(/"/g, '""');
            if (cell.search(/("|,|\n)/g) >= 0) cell = `"${cell}"`;
            return cell;
          })
          .join(separator);
      })
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

/**
 * Extracts an 11-character YouTube video ID from any YouTube URL format.
 */
export function extractYouTubeVideoId(url?: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const match = trimmed.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i
  );
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * Returns a reliable YouTube thumbnail URL for a YouTube video link, if applicable.
 */
export function getYouTubeThumbnailUrl(videoUrl?: string): string {
  const videoId = extractYouTubeVideoId(videoUrl);
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';
}

/**
 * Resolves the best display thumbnail for a lesson (uploaded/pasted thumbnail first, then YouTube auto-thumbnail).
 */
export function resolveLessonThumbnail(lesson?: { thumbnail?: string; videoUrl?: string } | null): string {
  if (!lesson) return '';
  const custom = (lesson.thumbnail || '').trim();
  if (custom) return custom;
  return getYouTubeThumbnailUrl(lesson.videoUrl);
}

/**
 * Converts any YouTube URL format (standard watch URL, short URL, youtu.be, or video ID)
 * into a valid, embeddable YouTube iframe URL (https://www.youtube.com/embed/VIDEO_ID).
 */
export function formatYouTubeEmbedUrl(url: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  if (trimmed.includes('youtube.com/embed/') || trimmed.includes('youtube-nocookie.com/embed/')) {
    return trimmed;
  }

  const videoId = extractYouTubeVideoId(trimmed);
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}`;
  }

  return trimmed;
}

/**
 * Extracts a Google Drive file ID from standard share/view URLs.
 */
export function extractGoogleDriveId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^&]+&)*id=)|docs\.google\.com\/file\/d\/)([a-zA-Z0-9_-]{20,})/i
  );
  return match ? match[1] : null;
}

/**
 * Converts a Google Drive share link or external audio link into a reliable, CORS-enabled streaming URL.
 * Idempotent: never double-wraps URLs already pointing at /api/audio-proxy.
 */
export function formatGoogleDriveAudioUrl(url: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Already proxied or local asset
  if (trimmed.startsWith('/api/audio-proxy') || trimmed.startsWith('/')) {
    return trimmed;
  }

  // Route external/Google Drive links through the server-side audio proxy
  return `/api/audio-proxy?url=${encodeURIComponent(trimmed)}`;
}

/**
 * Converts a Google Drive share link to a direct download or preview link for PDF tab files.
 */
export function formatGoogleDriveDownloadUrl(url: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  const fileId = extractGoogleDriveId(trimmed);
  if (fileId) {
    return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }
  return trimmed;
}

/**
 * Cleans a mobile number by stripping out spaces, dashes, and international prefix (+880).
 */
export function cleanMobileNumber(phone: string): string {
  if (!phone || typeof phone !== 'string') return '';
  let cleaned = phone.replace(/[\s\-\(\)\+]/g, '');
  if (cleaned.startsWith('880') && cleaned.length === 13) {
    cleaned = cleaned.substring(2);
  }
  return cleaned;
}

/**
 * Pure Vanilla JavaScript validation for 11-digit mobile contact number.
 * Ensures the phone number is strictly 11 digits (e.g. 01712345678, 018..., 019...).
 */
export function isValidMobile(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  const cleaned = cleanMobileNumber(phone);
  return /^01[3-9]\d{8}$/.test(cleaned) || /^\d{11}$/.test(cleaned);
}

export interface ProfileCompletionResult {
  isComplete: boolean;
  missingFields: string[];
}

/**
 * Checks whether a student has completed all mandatory profile fields
 * (Full Name, valid 11-digit Mobile Number, Date of Birth, and 1st-time Guitar Skill Level)
 * before viewing/starting lessons.
 * Admins and guests bypass this student-only requirement.
 */
export function getStudentProfileCompletion(
  user?: {
    id?: string;
    firebaseUid?: string;
    email?: string;
    fullName?: string;
    mobile?: string;
    dateOfBirth?: string;
    level?: string;
    levelLocked?: boolean;
    role?: string;
  } | null,
  usersRoster: {
    id: string;
    firebaseUid?: string;
    email: string;
    fullName?: string;
    mobile?: string;
    dateOfBirth?: string;
    level?: string;
    levelLocked?: boolean;
    role?: string;
  }[] = []
): ProfileCompletionResult {
  if (!user || user.role !== 'student') {
    return { isComplete: true, missingFields: [] };
  }

  const rosterStudent = usersRoster.find(
    (u) =>
      (user.id && u.id === user.id) ||
      (user.firebaseUid && u.firebaseUid === user.firebaseUid) ||
      (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase())
  );

  const fullName = (user.fullName || rosterStudent?.fullName || '').trim();
  const mobile = (user.mobile || rosterStudent?.mobile || '').trim();
  const dateOfBirth = (user.dateOfBirth || rosterStudent?.dateOfBirth || '').trim();
  const level = (user.level || rosterStudent?.level || '').trim();
  const effectiveLevelLocked =
    typeof user.levelLocked === 'boolean'
      ? user.levelLocked
      : typeof rosterStudent?.levelLocked === 'boolean'
      ? rosterStudent.levelLocked
      : undefined;

  const validLevels = ['Beginner', 'Intermediate', 'Advanced'];
  const hasSelectedLevel = validLevels.includes(level) && effectiveLevelLocked !== false;

  const missingFields: string[] = [];
  if (fullName.length < 2) {
    missingFields.push('Full Name');
  }
  if (!isValidMobile(mobile)) {
    missingFields.push('11-Digit Mobile Number');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    missingFields.push('Date of Birth');
  }
  if (!hasSelectedLevel) {
    missingFields.push('Guitar Skill Level');
  }

  return {
    isComplete: missingFields.length === 0,
    missingFields,
  };
}

export function isStudentProfileComplete(
  user?: {
    id?: string;
    firebaseUid?: string;
    email?: string;
    fullName?: string;
    mobile?: string;
    dateOfBirth?: string;
    level?: string;
    levelLocked?: boolean;
    role?: string;
  } | null,
  usersRoster: {
    id: string;
    firebaseUid?: string;
    email: string;
    fullName?: string;
    mobile?: string;
    dateOfBirth?: string;
    level?: string;
    levelLocked?: boolean;
    role?: string;
  }[] = []
): boolean {
  return getStudentProfileCompletion(user, usersRoster).isComplete;
}

/**
 * Collects all normalized identifiers (MongoDB id, firebaseUid, lowercase email)
 * belonging to a user across the session and roster.
 */
export function getStudentIdentifiers(
  user: { id?: string; firebaseUid?: string; email?: string } | null,
  usersRoster: { id: string; firebaseUid?: string; email: string }[] = []
): string[] {
  if (!user) return [];

  const rosterStudent = usersRoster.find(
    (u) =>
      (user.id && u.id === user.id) ||
      (user.firebaseUid && u.firebaseUid === user.firebaseUid) ||
      (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase())
  );

  return Array.from(
    new Set(
      [
        user.id,
        user.firebaseUid,
        user.email?.toLowerCase(),
        rosterStudent?.id,
        rosterStudent?.firebaseUid,
        rosterStudent?.email?.toLowerCase(),
      ].filter(Boolean)
    )
  ) as string[];
}

/**
 * Strict permission check determining whether a lesson is unlocked for a given user.
 *
 * Rules:
 * 1. Public lessons (`lesson.isPublic === true`) are unlocked for everyone.
 * 2. Admins have access to all lessons.
 * 3. Non-public lessons require an authenticated, Active student with an explicit
 *    `isUnlocked: true` record in `lessonAccess` (synced from MongoDB).
 * 4. If a student's canonical ID record exists, it takes precedence over legacy aliases.
 */
export function isLessonUnlockedForStudent(
  lesson: { id: string; lessonNumber: number; isPublic?: boolean },
  user: { id?: string; firebaseUid?: string; email?: string; role?: string; status?: string } | null,
  usersRoster: { id: string; firebaseUid?: string; email: string; status?: string; role?: string }[],
  lessonAccess: { studentId: string; lessonId: string; isUnlocked: boolean }[]
): boolean {
  if (lesson.isPublic) return true;
  if (!user) return false;
  if (user.role === 'admin') return true;

  const rosterStudent = usersRoster.find(
    (u) =>
      (user.id && u.id === user.id) ||
      (user.firebaseUid && u.firebaseUid === user.firebaseUid) ||
      (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase())
  );

  const effectiveStatus = rosterStudent?.status || user.status;
  if (effectiveStatus && effectiveStatus !== 'Active') {
    return false;
  }

  const canonicalId = rosterStudent?.id || user.id;
  if (canonicalId) {
    const canonicalAcc = lessonAccess.find(
      (la) => la.studentId === canonicalId && la.lessonId === lesson.id
    );
    if (canonicalAcc !== undefined) {
      return !!canonicalAcc.isUnlocked;
    }
  }

  const studentIdentifiers = getStudentIdentifiers(user, usersRoster);
  const matchingRecords = lessonAccess.filter(
    (la) => studentIdentifiers.includes(la.studentId) && la.lessonId === lesson.id
  );

  if (matchingRecords.length === 0) return false;
  return matchingRecords.some((la) => la.isUnlocked);
}
