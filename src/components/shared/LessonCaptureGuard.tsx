'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ShieldAlert, EyeOff, RotateCcw, Lock } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface LessonCaptureGuardProps {
  children: React.ReactNode;
  /** Override active state; by default active for all non-admin users (students) */
  enabled?: boolean;
  /** Optional fallback email label when a guest views a public preview lesson */
  fallbackEmail?: string;
}

/**
 * Whole-section anti-screenshot & anti-screen-recording guard for student lesson pages
 * (covers /student/lessons catalog, /student/lessons/[id], TAB sheets, notes, audio, & video
 * across desktop & mobile browsers).
 */
export const LessonCaptureGuard: React.FC<LessonCaptureGuardProps> = ({
  children,
  enabled,
  fallbackEmail = 'protected@guitart.academy',
}) => {
  const { currentUser, addToast } = useStore();
  const guardRootRef = useRef<HTMLDivElement | null>(null);
  const pageWatermarkRef = useRef<HTMLDivElement | null>(null);
  const lastToastAtRef = useRef<number>(0);

  const [shieldMode, setShieldMode] = useState<'none' | 'focus-lost' | 'blocked' | 'tampered'>('none');
  const [shieldReason, setShieldReason] = useState('');
  const [watermarkNonce, setWatermarkNonce] = useState(0);

  const isProtectionActive = enabled !== undefined ? enabled : currentUser?.role !== 'admin';
  const studentEmail = (currentUser?.email || '').trim().toLowerCase() || fallbackEmail;

  const notifyOnce = useCallback(
    (msg: string) => {
      const now = Date.now();
      if (now - lastToastAtRef.current > 2500) {
        lastToastAtRef.current = now;
        addToast(msg, 'error');
      }
    },
    [addToast]
  );

  const pauseAllPlayingMedia = useCallback(() => {
    try {
      const root = guardRootRef.current || document;
      root.querySelectorAll('video, audio').forEach((el) => {
        const media = el as HTMLMediaElement;
        if (!media.paused) {
          media.pause();
        }
      });
    } catch {
      // ignore
    }
  }, []);

  const activateShield = useCallback(
    (mode: 'focus-lost' | 'blocked' | 'tampered', reason: string, toastMessage?: string) => {
      if (!isProtectionActive) return;
      pauseAllPlayingMedia();
      setShieldMode(mode);
      setShieldReason(reason);
      if (toastMessage) {
        notifyOnce(toastMessage);
      }
    },
    [isProtectionActive, pauseAllPlayingMedia, notifyOnce]
  );

  // 1. Intercept browser getDisplayMedia screen-recording API across the whole lesson section
  useEffect(() => {
    if (!isProtectionActive || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
    const mediaDevices = navigator.mediaDevices as MediaDevices & {
      getDisplayMedia?: (...args: any[]) => Promise<MediaStream>;
    };
    const originalGetDisplayMedia = mediaDevices.getDisplayMedia;
    if (typeof originalGetDisplayMedia !== 'function') return;

    const blockedGetDisplayMedia = async () => {
      activateShield(
        'blocked',
        'Screen recording attempt was detected and blocked across the Guitart lesson section.',
        'Screen recording is disabled in the lesson section.'
      );
      throw new DOMException(
        'Screen capture is disabled in the Guitart lesson section.',
        'NotAllowedError'
      );
    };

    let patched = false;
    try {
      Object.defineProperty(mediaDevices, 'getDisplayMedia', {
        value: blockedGetDisplayMedia,
        configurable: true,
        writable: true,
      });
      patched = true;
    } catch {
      try {
        mediaDevices.getDisplayMedia = blockedGetDisplayMedia;
        patched = true;
      } catch {
        // Read-only browser implementation
      }
    }

    return () => {
      if (!patched) return;
      try {
        Object.defineProperty(mediaDevices, 'getDisplayMedia', {
          value: originalGetDisplayMedia,
          configurable: true,
          writable: true,
        });
      } catch {
        try {
          mediaDevices.getDisplayMedia = originalGetDisplayMedia;
        } catch {
          // ignore
        }
      }
    };
  }, [isProtectionActive, activateShield]);

  // 2. Desktop + Mobile screenshot, screen-recording, print, copy, and OS overlay listeners
  useEffect(() => {
    if (!isProtectionActive) return;

    const clearClipboardSilently = () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText('').catch(() => {});
        }
      } catch {
        // ignore
      }
    };

    const getBlockedShortcutReason = (e: KeyboardEvent): string | null => {
      const key = (e.key || '').toLowerCase();
      const code = e.code || '';

      if (
        key === 'printscreen' ||
        key === 'snapshot' ||
        key === 'f13' ||
        code === 'PrintScreen' ||
        e.keyCode === 44
      ) {
        return 'Screenshots are disabled in the lesson section.';
      }
      // Windows Snipping Tool (Win+Shift+S), Game Bar (Win+Alt+R / Win+G)
      if (e.metaKey && e.shiftKey && key === 's') {
        return 'Screen snipping is disabled in the lesson section.';
      }
      if (e.metaKey && e.altKey && key === 'r') {
        return 'Screen recording is disabled in the lesson section.';
      }
      if (e.metaKey && key === 'g') {
        return 'Screen capture overlays are disabled in the lesson section.';
      }
      // macOS Screenshot / Screen Recording (Cmd+Shift+3/4/5/6)
      if (e.metaKey && e.shiftKey && ['3', '4', '5', '6'].includes(key)) {
        return 'Screenshot & screen recording shortcuts are disabled in the lesson section.';
      }
      // Print / Save / View Source
      if ((e.ctrlKey || e.metaKey) && (key === 'p' || key === 's' || key === 'u')) {
        return 'Printing, saving, and inspecting source are disabled in the lesson section.';
      }
      // DevTools
      if (
        key === 'f12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        return 'Developer tools are restricted in the lesson section.';
      }
      return null;
    };

    const handleKey = (e: KeyboardEvent) => {
      const reason = getBlockedShortcutReason(e);
      if (reason) {
        e.preventDefault();
        e.stopPropagation();
        clearClipboardSilently();
        activateShield('blocked', reason, reason);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      e.preventDefault();
      notifyOnce('Copying content is disabled in the lesson section.');
    };

    const handleSelectStart = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      e.preventDefault();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        activateShield(
          'focus-lost',
          'Lesson content is hidden while switching apps, tabs, or opening a capture tool.'
        );
      } else if (document.visibilityState === 'visible') {
        setShieldMode((curr) => (curr === 'focus-lost' ? 'none' : curr));
      }
    };

    const handleWindowBlur = () => {
      window.setTimeout(() => {
        const activeEl = document.activeElement as HTMLElement | null;
        // Allow tapping/clicking inside the embedded protected lesson video iframe
        if (
          activeEl &&
          activeEl.tagName === 'IFRAME' &&
          activeEl.closest('.protected-video-container')
        ) {
          return;
        }
        if (document.hasFocus()) return;
        activateShield(
          'focus-lost',
          'Lesson section shielded while another app, capture tool, or mobile system overlay is active.'
        );
      }, 60);
    };

    const handleWindowFocus = () => {
      setShieldMode((curr) => (curr === 'focus-lost' ? 'none' : curr));
    };

    const handleBeforePrint = () => {
      activateShield(
        'blocked',
        'Printing lesson pages is disabled.',
        'Printing is disabled in the lesson section.'
      );
    };

    // Mobile: 3-finger screenshot gestures (Android)
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches && e.touches.length >= 3) {
        if (e.cancelable) e.preventDefault();
        activateShield(
          'blocked',
          'Mobile screenshot gesture detected and blocked across the lesson section.',
          'Screenshots and screen recording are disabled on mobile.'
        );
      }
    };

    // Mobile: OS interruption (Control Center / Notification Shade / OS screenshot)
    const handleTouchCancel = () => {
      if (document.visibilityState === 'hidden' || !document.hasFocus()) {
        activateShield(
          'focus-lost',
          'Lesson section shielded while mobile Control Center, Notification Shade, or capture tool is open.'
        );
      }
    };

    const handlePageHideOrFreeze = () => {
      activateShield(
        'focus-lost',
        'Lesson section shielded while browser is backgrounded.'
      );
    };

    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('keyup', handleKey, true);
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('copy', handleCopyOrCut, true);
    document.addEventListener('cut', handleCopyOrCut, true);
    document.addEventListener('selectstart', handleSelectStart, true);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('pagehide', handlePageHideOrFreeze);
    document.addEventListener('freeze', handlePageHideOrFreeze);
    document.addEventListener('touchstart', handleTouchStart, { passive: false, capture: true });
    document.addEventListener('touchcancel', handleTouchCancel, true);

    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('keyup', handleKey, true);
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('copy', handleCopyOrCut, true);
      document.removeEventListener('cut', handleCopyOrCut, true);
      document.removeEventListener('selectstart', handleSelectStart, true);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('pagehide', handlePageHideOrFreeze);
      document.removeEventListener('freeze', handlePageHideOrFreeze);
      document.removeEventListener('touchstart', handleTouchStart, true);
      document.removeEventListener('touchcancel', handleTouchCancel, true);
    };
  }, [isProtectionActive, activateShield, notifyOnce]);

  // 3. Anti-tamper observer on whole-page student email watermark layer
  useEffect(() => {
    if (!isProtectionActive) return;
    const root = guardRootRef.current;
    if (!root) return;

    const checkWatermark = () => {
      const wm = pageWatermarkRef.current;
      if (!wm || !root.contains(wm)) {
        activateShield(
          'tampered',
          'Lesson watermark tampering detected. Access temporarily suspended.',
          'Watermark tampering detected in lesson section.'
        );
        return;
      }
      const computed = window.getComputedStyle(wm);
      if (
        computed.display === 'none' ||
        computed.visibility === 'hidden' ||
        parseFloat(computed.opacity || '1') < 0.5
      ) {
        activateShield(
          'tampered',
          'Lesson watermark visibility tampering detected. Access temporarily suspended.',
          'Watermark tampering detected in lesson section.'
        );
      }
    };

    const observer = new MutationObserver(checkWatermark);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });
    const poll = window.setInterval(checkWatermark, 3000);

    return () => {
      observer.disconnect();
      window.clearInterval(poll);
    };
  }, [isProtectionActive, watermarkNonce, activateShield]);

  const handleResume = () => {
    setShieldMode('none');
    setShieldReason('');
    setWatermarkNonce((n) => n + 1);
  };

  const isShielded = isProtectionActive && shieldMode !== 'none';

  return (
    <div
      ref={guardRootRef}
      onDragStart={(e) => {
        if (isProtectionActive) e.preventDefault();
      }}
      className={isProtectionActive ? 'protected-lesson-surface relative min-h-full' : 'relative min-h-full'}
    >
      {/* Subtle Whole-Section Forensic Student Email Watermark Overlay (covers TABs, notes, catalog, & audio) */}
      {isProtectionActive && (
        <div
          key={`page-wm-${watermarkNonce}`}
          ref={pageWatermarkRef}
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none select-none overflow-hidden"
        >
          <div className="absolute top-[18%] left-[8%] -rotate-[20deg] font-mono text-[11px] font-bold tracking-wider text-white/[0.045] whitespace-nowrap">
            {studentEmail}
          </div>
          <div className="absolute top-[38%] right-[6%] -rotate-[20deg] font-mono text-[11px] font-bold tracking-wider text-white/[0.045] whitespace-nowrap">
            {studentEmail}
          </div>
          <div className="absolute top-[62%] left-[18%] -rotate-[20deg] font-mono text-[11px] font-bold tracking-wider text-white/[0.045] whitespace-nowrap">
            {studentEmail}
          </div>
          <div className="absolute top-[82%] right-[14%] -rotate-[20deg] font-mono text-[11px] font-bold tracking-wider text-white/[0.045] whitespace-nowrap">
            {studentEmail}
          </div>
        </div>
      )}

      {/* Underlying Lesson Content (blurred & hidden while blackout shield is active) */}
      <div className={isShielded ? 'opacity-0 blur-2xl pointer-events-none select-none' : ''}>
        {children}
      </div>

      {/* Full-Viewport Anti-Capture / Focus-Loss / Tamper Blackout Curtain */}
      {isShielded && (
        <div className="fixed inset-0 z-[9998] bg-zinc-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center space-y-5 animate-fade-in">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border shadow-2xl ${
              shieldMode === 'focus-lost'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
            }`}
          >
            {shieldMode === 'focus-lost' ? (
              <EyeOff className="w-8 h-8" />
            ) : (
              <ShieldAlert className="w-8 h-8" />
            )}
          </div>

          <div className="space-y-2 max-w-md">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                shieldMode === 'focus-lost'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>
                {shieldMode === 'focus-lost'
                  ? 'Lesson Privacy Shield Active'
                  : shieldMode === 'tampered'
                  ? 'Watermark Integrity Alert'
                  : 'Screenshot & Recording Blocked'}
              </span>
            </span>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {shieldMode === 'focus-lost'
                ? 'Lesson Section Protected'
                : 'Screen Capture Is Disabled'}
            </h2>

            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {shieldReason ||
                'Screenshots, screen recording, and unauthorized capture are disabled across the entire Guitart Academy lesson section.'}
            </p>

            <p className="text-[11px] font-mono text-zinc-500 pt-1">
              Licensed Student Account:{' '}
              <strong className="text-amber-400">{studentEmail}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={handleResume}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs transition flex items-center gap-2 shadow-lg shadow-amber-950/50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Return to Lesson Section</span>
          </button>
        </div>
      )}
    </div>
  );
};
