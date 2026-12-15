'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Maximize2,
  Minimize2,
  EyeOff,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { extractYouTubeVideoId, formatYouTubeEmbedUrl } from '@/lib/utils';

interface ProtectedLessonPlayerProps {
  videoUrl: string;
  title: string;
  lessonId: string;
  studentEmail?: string;
  studentName?: string;
  enforceProtection?: boolean;
  /** When true, page-level capture listeners are already active via <LessonCaptureGuard> */
  guardedByParent?: boolean;
  onSecurityAlert?: (message: string) => void;
}

interface WatermarkPosition {
  top: string;
  left: string;
}

const DESKTOP_SAFE_POSITIONS: WatermarkPosition[] = [
  { top: '14%', left: '8%' },
  { top: '18%', left: '50%' },
  { top: '42%', left: '26%' },
  { top: '62%', left: '10%' },
  { top: '58%', left: '48%' },
  { top: '34%', left: '54%' },
  { top: '70%', left: '30%' },
  { top: '24%', left: '28%' },
];

// Mobile-clamped safe coordinates so the full student email never clips off narrow portrait viewports
const MOBILE_SAFE_POSITIONS: WatermarkPosition[] = [
  { top: '16%', left: '5%' },
  { top: '24%', left: '16%' },
  { top: '42%', left: '8%' },
  { top: '56%', left: '14%' },
  { top: '66%', left: '6%' },
  { top: '32%', left: '12%' },
];

function isDirectVideoFile(url: string): boolean {
  const lower = url.toLowerCase();
  return /\.(mp4|webm|ogg|mov)(\?|$)/i.test(lower) || lower.includes('/video/upload/');
}

function buildProtectedEmbedUrl(rawUrl: string): string {
  const ytId = extractYouTubeVideoId(rawUrl);
  if (ytId) {
    // Use privacy-enhanced YouTube embed with native iframe fullscreen disabled (fs=0)
    // so our container-level fullscreen keeps the forensic watermark locked over the video.
    const params = new URLSearchParams({
      autoplay: '0',
      rel: '0',
      modestbranding: '1',
      fs: '0',
      iv_load_policy: '3',
      playsinline: '1',
    });
    return `https://www.youtube-nocookie.com/embed/${ytId}?${params.toString()}`;
  }

  const base = formatYouTubeEmbedUrl(rawUrl);
  if (!base) return '';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}autoplay=0&fs=0&rel=0`;
}

export const ProtectedLessonPlayer: React.FC<ProtectedLessonPlayerProps> = ({
  videoUrl,
  title,
  lessonId,
  studentEmail,
  studentName,
  enforceProtection = true,
  guardedByParent = false,
  onSecurityAlert,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const watermarkLayerRef = useRef<HTMLDivElement | null>(null);
  const lastAlertTimeRef = useRef<number>(0);

  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [shieldMode, setShieldMode] = useState<'none' | 'focus-lost' | 'blocked' | 'tampered'>('none');
  const [shieldReason, setShieldReason] = useState('');
  const [posIndex, setPosIndex] = useState(0);
  const [clockStamp, setClockStamp] = useState('');
  const [watermarkNonce, setWatermarkNonce] = useState(0);

  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;

  useEffect(() => {
    const checkViewport = () => {
      setIsMobileViewport(window.innerWidth < 640);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const watermarkEmail = (studentEmail || '').trim().toLowerCase() || 'protected@guitart.academy';
  const sessionTrace = useMemo(() => {
    const cleanId = (lessonId || 'L00').slice(-4).toUpperCase();
    return `GT-${cleanId}`;
  }, [lessonId]);

  const directVideo = useMemo(() => isDirectVideoFile(videoUrl), [videoUrl]);
  const embedSrc = useMemo(() => buildProtectedEmbedUrl(videoUrl), [videoUrl]);

  const notifyAlert = useCallback(
    (msg: string) => {
      const now = Date.now();
      if (now - lastAlertTimeRef.current > 2500) {
        lastAlertTimeRef.current = now;
        onSecurityAlert?.(msg);
      }
    },
    [onSecurityAlert]
  );

  const triggerSecurityBlackout = useCallback(
    (mode: 'blocked' | 'tampered' | 'focus-lost', reason: string, toastMsg?: string) => {
      if (!enforceProtection) return;
      if (videoRef.current && !videoRef.current.paused) {
        try {
          videoRef.current.pause();
        } catch {
          // ignore
        }
      }
      setShieldMode(mode);
      setShieldReason(reason);
      if (toastMsg) {
        notifyAlert(toastMsg);
      }
    },
    [enforceProtection, notifyAlert]
  );

  // Move primary forensic watermark smoothly every 5.5s + live timestamp
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockStamp(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateClock();

    const interval = window.setInterval(() => {
      const poolLen = window.innerWidth < 640 ? MOBILE_SAFE_POSITIONS.length : DESKTOP_SAFE_POSITIONS.length;
      setPosIndex((prev) => {
        const next = (prev + 1 + Math.floor(Math.random() * 2)) % poolLen;
        return next === prev ? (prev + 1) % poolLen : next;
      });
      updateClock();
    }, 5500);

    return () => window.clearInterval(interval);
  }, []);

  // Track container native fullscreen + iOS/mobile pseudo-fullscreen body scroll lock
  useEffect(() => {
    const handleFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const activeEl = document.fullscreenElement || doc.webkitFullscreenElement || null;
      setIsNativeFullscreen(activeEl === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPseudoFullscreen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [isPseudoFullscreen]);

  // Prevent iOS Safari native video fullscreen hijack (which strips HTML watermarks)
  useEffect(() => {
    const vid = videoRef.current as (HTMLVideoElement & { webkitExitFullscreen?: () => void }) | null;
    if (!vid || !enforceProtection) return;

    const handleIosNativeFs = () => {
      try {
        vid.webkitExitFullscreen?.();
      } catch {
        // ignore
      }
      setIsPseudoFullscreen(true);
    };

    vid.addEventListener('webkitbeginfullscreen', handleIosNativeFs);
    return () => {
      vid.removeEventListener('webkitbeginfullscreen', handleIosNativeFs);
    };
  }, [enforceProtection, directVideo]);

  const toggleFullscreen = async () => {
    const el = containerRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    if (!el) return;

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      return;
    }

    if (document.fullscreenElement === el || doc.webkitFullscreenElement === el) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        setIsNativeFullscreen(false);
      }
      return;
    }

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else {
        // iPhone iOS Safari does not support Element.requestFullscreen on divs -> use watermark-locked CSS fullscreen
        setIsPseudoFullscreen(true);
      }
    } catch {
      setIsPseudoFullscreen(true);
    }
  };

  // Block browser getDisplayMedia screen-recording API while watching lesson (skipped if LessonCaptureGuard already handles it)
  useEffect(() => {
    if (!enforceProtection || guardedByParent || typeof navigator === 'undefined' || !navigator.mediaDevices) return;
    const mediaDevices = navigator.mediaDevices as MediaDevices & {
      getDisplayMedia?: (...args: any[]) => Promise<MediaStream>;
    };
    const originalGetDisplayMedia = mediaDevices.getDisplayMedia;
    if (typeof originalGetDisplayMedia !== 'function') return;

    const blockedGetDisplayMedia = async () => {
      triggerSecurityBlackout(
        'blocked',
        'Screen recording attempt detected and blocked by Guitart Content Protection.',
        'Screen recording is disabled while watching Guitart Academy lessons.'
      );
      throw new DOMException('Screen capture is disabled for protected Guitart lessons.', 'NotAllowedError');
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
  }, [enforceProtection, guardedByParent, triggerSecurityBlackout]);

  // Block screenshot / screen-record / print / devtools keyboard shortcuts & focus/visibility capture overlays
  // (skipped when parent <LessonCaptureGuard> already owns whole-section global listeners)
  useEffect(() => {
    if (!enforceProtection || guardedByParent) return;

    const clearClipboardSilently = () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText('').catch(() => {});
        }
      } catch {
        // ignore
      }
    };

    const isBlockedShortcut = (e: KeyboardEvent): string | null => {
      const key = (e.key || '').toLowerCase();
      const code = e.code || '';

      // PrintScreen / Snapshot (Windows / Linux / Android hardware keyboards)
      if (
        key === 'printscreen' ||
        key === 'snapshot' ||
        key === 'f13' ||
        code === 'PrintScreen' ||
        e.keyCode === 44
      ) {
        return 'Screenshot capture is disabled during lessons.';
      }
      // Windows Snipping Tool (Win+Shift+S) or Xbox Game Bar recording (Win+Alt+R / Win+G)
      if (e.metaKey && e.shiftKey && key === 's') {
        return 'Screen snipping is disabled during lessons.';
      }
      if (e.metaKey && e.altKey && key === 'r') {
        return 'Screen recording shortcut is disabled during lessons.';
      }
      if (e.metaKey && key === 'g') {
        return 'Screen capture overlay is disabled during lessons.';
      }
      // macOS screenshot / screen record shortcuts (Cmd+Shift+3 / 4 / 5 / 6)
      if (e.metaKey && e.shiftKey && ['3', '4', '5', '6'].includes(key)) {
        return 'Screen capture & recording shortcuts are disabled during lessons.';
      }
      // Print / Save page / View source
      if ((e.ctrlKey || e.metaKey) && (key === 'p' || key === 's' || key === 'u')) {
        return 'Printing, saving, and source inspection are disabled during lessons.';
      }
      // DevTools shortcuts
      if (
        key === 'f12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key))
      ) {
        return 'Developer inspection tools are restricted while watching protected lessons.';
      }
      return null;
    };

    const handleKeyEvent = (e: KeyboardEvent) => {
      const reason = isBlockedShortcut(e);
      if (reason) {
        e.preventDefault();
        e.stopPropagation();
        clearClipboardSilently();
        triggerSecurityBlackout('blocked', reason, reason);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerSecurityBlackout(
          'focus-lost',
          'Playback shielded while window is inactive or obscured.'
        );
      } else if (document.visibilityState === 'visible') {
        setShieldMode((curr) => (curr === 'focus-lost' ? 'none' : curr));
      }
    };

    const handleWindowBlur = () => {
      // Allow clicking directly into our YouTube iframe without false blackout
      window.setTimeout(() => {
        if (document.activeElement && document.activeElement === iframeRef.current) {
          return;
        }
        if (document.hasFocus()) return;
        triggerSecurityBlackout(
          'focus-lost',
          'Video hidden while another app, capture tool, or overlay is active.'
        );
      }, 60);
    };

    const handleWindowFocus = () => {
      setShieldMode((curr) => (curr === 'focus-lost' ? 'none' : curr));
    };

    const handleBeforePrint = () => {
      triggerSecurityBlackout(
        'blocked',
        'Printing lesson content is disabled.',
        'Printing is disabled for protected Guitart lessons.'
      );
    };

    // Mobile anti-capture: detect 3-finger Android screenshot gestures immediately
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches && e.touches.length >= 3) {
        if (e.cancelable) e.preventDefault();
        triggerSecurityBlackout(
          'blocked',
          'Multi-finger mobile screenshot gesture detected and blocked.',
          'Screenshots and screen recording are disabled on mobile.'
        );
      }
    };

    // Mobile OS gesture interruption (Control Center, Notification Shade, or OS screenshot overlay)
    const handleTouchCancel = () => {
      if (document.visibilityState === 'hidden' || !document.hasFocus()) {
        triggerSecurityBlackout(
          'focus-lost',
          'Playback shielded while mobile system overlay or capture bar is open.'
        );
      }
    };

    const handlePageHideOrFreeze = () => {
      triggerSecurityBlackout(
        'focus-lost',
        'Playback shielded while app or browser tab is backgrounded.'
      );
    };

    const handleSelectStart = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', handleKeyEvent, true);
    window.addEventListener('keyup', handleKeyEvent, true);
    document.addEventListener('contextmenu', handleContextMenu, true);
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
      window.removeEventListener('keydown', handleKeyEvent, true);
      window.removeEventListener('keyup', handleKeyEvent, true);
      document.removeEventListener('contextmenu', handleContextMenu, true);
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
  }, [enforceProtection, guardedByParent, triggerSecurityBlackout]);

  // Anti-tamper MutationObserver: black out video if watermark DOM node is deleted or hidden via DevTools
  useEffect(() => {
    if (!enforceProtection) return;
    const container = containerRef.current;
    if (!container) return;

    const verifyWatermarkIntegrity = () => {
      const wm = watermarkLayerRef.current;
      if (!wm || !container.contains(wm)) {
        triggerSecurityBlackout(
          'tampered',
          'Watermark removal or tampering detected. Protected playback has been suspended.',
          'Watermark tampering detected — video suspended.'
        );
        return;
      }
      const computed = window.getComputedStyle(wm);
      if (
        computed.display === 'none' ||
        computed.visibility === 'hidden' ||
        parseFloat(computed.opacity || '1') < 0.5
      ) {
        triggerSecurityBlackout(
          'tampered',
          'Watermark visibility tampering detected. Protected playback has been suspended.',
          'Watermark tampering detected — video suspended.'
        );
      }
    };

    const observer = new MutationObserver(() => {
      verifyWatermarkIntegrity();
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });

    const poll = window.setInterval(verifyWatermarkIntegrity, 2500);

    return () => {
      observer.disconnect();
      window.clearInterval(poll);
    };
  }, [enforceProtection, watermarkNonce, triggerSecurityBlackout]);

  const handleRestorePlayback = () => {
    setShieldMode('none');
    setShieldReason('');
    setWatermarkNonce((n) => n + 1);
  };

  const positionPool = isMobileViewport ? MOBILE_SAFE_POSITIONS : DESKTOP_SAFE_POSITIONS;
  const activePos = positionPool[posIndex % positionPool.length] || positionPool[0];
  const isShielded = shieldMode !== 'none';
  const hideMediaCompletely = shieldMode === 'blocked' || shieldMode === 'tampered';

  // Generate repeating diagonal forensic watermark tiles across the full frame (mobile + desktop responsive)
  const diagonalTiles = useMemo(
    () =>
      isMobileViewport
        ? [
            { top: '12%', left: '6%' },
            { top: '44%', left: '14%' },
            { top: '74%', left: '8%' },
          ]
        : [
            { top: '12%', left: '8%' },
            { top: '12%', left: '56%' },
            { top: '46%', left: '24%' },
            { top: '46%', left: '72%' },
            { top: '76%', left: '10%' },
            { top: '76%', left: '58%' },
          ],
    [isMobileViewport]
  );

  return (
    <div className="space-y-2.5 select-none">
      {/* Protected Video Container (also the Fullscreen target so watermark stays visible in native + mobile pseudo-fullscreen) */}
      <div
        ref={containerRef}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`protected-video-container overflow-hidden bg-zinc-950 border border-zinc-800 shadow-2xl gold-border-glow ${
          isPseudoFullscreen
            ? 'fixed inset-0 z-[9999] w-screen h-[100dvh] rounded-none border-0 bg-black'
            : isNativeFullscreen
            ? 'relative w-screen h-screen rounded-none border-0 bg-black'
            : 'relative aspect-video rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Actual Video Element or YouTube Embed (unmounted when hard-blocked/tampered) */}
        {!hideMediaCompletely && (
          <div
            className={`w-full h-full transition-all duration-150 ${
              isShielded ? 'blur-2xl opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            {directVideo ? (
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                controlsList="nodownload noplaybackrate noremoteplayback"
                disablePictureInPicture
                disableRemotePlayback
                playsInline
                x-webkit-airplay="deny"
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <iframe
                ref={iframeRef}
                className="w-full h-full border-0"
                src={embedSrc}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
          </div>
        )}

        {/* Top-bar & bottom-right YouTube escape shields (blocks clicking YouTube title/Watch Later/Share/YouTube logo to leave watermarked player) */}
        {!directVideo && !isShielded && (
          <>
            <div
              onContextMenu={(e) => e.preventDefault()}
              className="absolute top-0 left-0 right-0 h-14 z-10 bg-transparent"
              aria-hidden="true"
            />
            <div
              onContextMenu={(e) => e.preventDefault()}
              className="absolute bottom-0 right-0 w-[86px] h-11 z-10 bg-transparent"
              aria-hidden="true"
            />
          </>
        )}

        {/* Dual-Layer Forensic Student Email Watermark Overlay (ALWAYS visible in normal + fullscreen) */}
        <div
          key={`wm-${watermarkNonce}`}
          ref={watermarkLayerRef}
          aria-hidden="true"
          className="absolute inset-0 z-20 pointer-events-none select-none overflow-hidden"
        >
          {/* Layer 1: Subtle full-frame diagonal anti-crop watermark grid */}
          <div className="absolute inset-0">
            {diagonalTiles.map((tile, idx) => (
              <div
                key={idx}
                style={{ top: tile.top, left: tile.left }}
                className="absolute -rotate-[18deg] whitespace-nowrap font-mono text-[10px] sm:text-xs font-bold tracking-wider text-white/25 sm:text-white/20 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              >
                {watermarkEmail}
              </div>
            ))}
          </div>

          {/* Layer 2: Dynamic moving forensic email trace pill (mobile-clamped) */}
          <div
            style={{
              top: activePos.top,
              left: activePos.left,
            }}
            className="absolute max-w-[88%] transition-all duration-1000 ease-in-out px-2.5 sm:px-3 py-1 rounded-lg bg-zinc-950/60 border border-amber-400/30 backdrop-blur-[2px] shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-[10px] sm:text-xs font-bold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400/90 shrink-0" />
              <span className="truncate">{watermarkEmail}</span>
              <span className="text-amber-300/75 hidden sm:inline shrink-0">
                • {sessionTrace}
                {clockStamp ? ` • ${clockStamp}` : ''}
              </span>
            </div>
          </div>

          {/* Layer 3: Subtle persistent corner forensic stamp */}
          <div className="absolute bottom-11 sm:bottom-12 right-2.5 sm:right-3 max-w-[75%] truncate px-2 sm:px-2.5 py-0.5 rounded bg-black/50 font-mono text-[9px] sm:text-[10px] font-semibold text-white/65 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            {studentName ? `${studentName} • ` : ''}
            {watermarkEmail}
          </div>
        </div>

        {/* Custom Protected Fullscreen Button (keeps watermark visible inside Fullscreen!) */}
        {!isShielded && (
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Protected Fullscreen' : 'Protected Fullscreen'}
            className="absolute top-3 right-3 z-30 px-2.5 py-1.5 rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-700/80 hover:border-amber-500/50 text-zinc-200 hover:text-amber-300 text-[11px] font-mono font-bold flex items-center gap-1.5 backdrop-blur-md shadow-lg transition cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>
        )}

        {/* Anti-Capture / Focus-Lost / Tamper Blackout Curtain */}
        {isShielded && (
          <div className="absolute inset-0 z-40 bg-zinc-950 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fade-in">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-xl ${
                shieldMode === 'focus-lost'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              }`}
            >
              {shieldMode === 'focus-lost' ? (
                <EyeOff className="w-7 h-7" />
              ) : (
                <ShieldAlert className="w-7 h-7" />
              )}
            </div>

            <div className="space-y-1.5 max-w-md">
              <span
                className={`inline-block px-3 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                  shieldMode === 'focus-lost'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {shieldMode === 'focus-lost'
                  ? 'Privacy Shield Active'
                  : shieldMode === 'tampered'
                  ? 'Watermark Integrity Alert'
                  : 'Capture Attempt Blocked'}
              </span>

              <h3 className="text-base sm:text-lg font-extrabold text-white">
                {shieldMode === 'focus-lost'
                  ? 'Lesson Video Shielded'
                  : 'Screen Capture & Recording Restricted'}
              </h3>

              <p className="text-xs text-zinc-400 leading-relaxed">
                {shieldReason ||
                  'Screenshots, screen recording, and unauthorized capture are prohibited under Guitart Academy copyright policy.'}
              </p>

              <p className="text-[11px] font-mono text-zinc-500 pt-1">
                Licensed Stream: <strong className="text-amber-400/90">{watermarkEmail}</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={handleRestorePlayback}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs transition flex items-center gap-2 shadow-lg shadow-amber-950/50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Resume Protected Lesson</span>
            </button>
          </div>
        )}
      </div>

      {/* Subtle Content Protection Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-zinc-900/70 border border-zinc-800/80 text-[11px] font-mono text-zinc-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Screen Capture Protection Active • Licensed to{' '}
            <strong className="text-amber-300">{watermarkEmail}</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
          <Lock className="w-3 h-3 text-amber-400/80" />
          <span>Forensic Watermark Locked</span>
        </div>
      </div>
    </div>
  );
};
