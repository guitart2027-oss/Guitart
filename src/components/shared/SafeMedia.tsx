'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Package, User as UserIcon, Music } from 'lucide-react';
import { resolveLessonThumbnail } from '@/lib/utils';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  fallbackClassName?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  className = 'w-10 h-10 rounded-full',
  fallbackClassName,
}) => {
  const cleanSrc = (src || '').trim();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [cleanSrc]);

  const initials = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (cleanSrc && !hasError) {
    return (
      <img
        src={cleanSrc}
        alt={name || 'User'}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`${className} object-cover`}
      />
    );
  }

  return (
    <div
      className={`${className} ${
        fallbackClassName ||
        'bg-gradient-to-br from-amber-500/20 via-zinc-800 to-zinc-900 text-amber-400 border border-amber-500/30'
      } flex items-center justify-center font-bold select-none shrink-0`}
      aria-label={name || 'User'}
    >
      {initials ? (
        <span className="text-xs font-mono tracking-tight">{initials}</span>
      ) : (
        <UserIcon className="w-4 h-4" />
      )}
    </div>
  );
};

interface LessonThumbnailProps {
  thumbnail?: string | null;
  videoUrl?: string | null;
  title?: string;
  className?: string;
  compact?: boolean;
}

export const LessonThumbnail: React.FC<LessonThumbnailProps> = ({
  thumbnail,
  videoUrl,
  title = 'Lesson cover',
  className = 'w-full h-full object-cover',
  compact = false,
}) => {
  const resolved = resolveLessonThumbnail({
    thumbnail: thumbnail || '',
    videoUrl: videoUrl || '',
  });
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolved]);

  if (resolved && !hasError) {
    return (
      <img
        src={resolved}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-amber-950/30 to-zinc-950 flex flex-col items-center justify-center text-amber-400/70 gap-1.5 select-none">
      {compact ? (
        <BookOpen className="w-4 h-4" />
      ) : (
        <>
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <Music className="w-6 h-6 text-amber-400" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            Guitart Lesson
          </span>
        </>
      )}
    </div>
  );
};

interface ProductImageProps {
  src?: string | null;
  alt?: string;
  className?: string;
  compact?: boolean;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt = 'Product image',
  className = 'w-full h-full object-cover',
  compact = false,
}) => {
  const cleanSrc = (src || '').trim();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [cleanSrc]);

  if (cleanSrc && !hasError) {
    return (
      <img
        src={cleanSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 flex flex-col items-center justify-center text-zinc-600 gap-1.5 select-none">
      <Package className={compact ? 'w-4 h-4' : 'w-8 h-8 text-amber-400/50'} />
      {!compact && (
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          No Photo Uploaded
        </span>
      )}
    </div>
  );
};
