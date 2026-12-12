'use client';

import React, { useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Monitor,
  Smartphone,
  Sparkles,
  ArrowRight,
  Type,
  Palette,
  Image as ImageIcon,
} from 'lucide-react';
import {
  CmsFontKey,
  CmsHighlightColor,
  CmsTextAlign,
  CmsTitleScale,
  CmsTypographyStyle,
} from '@/lib/types';
import {
  CMS_FONTS,
  CMS_HIGHLIGHTS,
  getCmsFontClass,
  getCmsAlignClass,
} from '@/lib/cmsFormatting';
import { RichCmsText } from '@/components/shared/RichCmsText';

interface CmsTypographyPanelProps {
  style: CmsTypographyStyle;
  onChange: (next: CmsTypographyStyle) => void;
  showLayoutControls?: boolean;
}

export const CmsTypographyPanel: React.FC<CmsTypographyPanelProps> = ({
  style,
  onChange,
  showLayoutControls = true,
}) => {
  const activeTitleFont: CmsFontKey = style.titleFont || 'sans';
  const activeBodyFont: CmsFontKey = style.bodyFont || 'sans';
  const activeHighlight: CmsHighlightColor = style.highlightColor || 'amber';
  const activeAlign: CmsTextAlign = style.textAlign || 'center';
  const activeScale: CmsTitleScale = style.titleScale || 'md';

  const update = (patch: Partial<CmsTypographyStyle>) => {
    onChange({ ...style, ...patch });
  };

  return (
    <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
          <Type className="w-4 h-4 text-amber-400" />
          <span>Typography & Style Engine</span>
        </div>
        <button
          type="button"
          onClick={() => onChange({})}
          className="text-[10px] font-mono text-zinc-400 hover:text-amber-400 transition cursor-pointer"
        >
          Reset Styles
        </button>
      </div>

      {/* Headline Font Selector */}
      <div className="space-y-2">
        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
          Headline Font Family
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CMS_FONTS.map((font) => {
            const active = activeTitleFont === font.key;
            return (
              <button
                key={font.key}
                type="button"
                onClick={() => update({ titleFont: font.key })}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 border-amber-400/70 shadow-[0_0_16px_-4px_rgba(245,158,11,0.45)]'
                    : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className={`text-sm font-bold text-white leading-tight ${font.className}`}>
                  {font.label}
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5 truncate">{font.tagline}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body Font Selector */}
      <div className="space-y-2">
        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
          Body Copy Font Family
        </label>
        <div className="flex flex-wrap gap-1.5">
          {CMS_FONTS.map((font) => {
            const active = activeBodyFont === font.key;
            return (
              <button
                key={font.key}
                type="button"
                onClick={() => update({ bodyFont: font.key })}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${font.className} ${
                  active
                    ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                    : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {font.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Default Highlight Color Palette */}
      <div className="space-y-2">
        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
          <Palette className="w-3 h-3 text-amber-400" />
          <span>Default Highlight Theme (==text==)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {CMS_HIGHLIGHTS.map((hl) => {
            const active = activeHighlight === hl.key;
            return (
              <button
                key={hl.key}
                type="button"
                onClick={() => update({ highlightColor: hl.key })}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-zinc-800 border-amber-400 text-white'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span className={`w-3 h-3 rounded-full ${hl.swatchClass}`} />
                <span>{hl.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Alignment & Title Scale */}
      {showLayoutControls && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              Text Alignment
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
              {(
                [
                  { key: 'left', icon: AlignLeft, label: 'Left' },
                  { key: 'center', icon: AlignCenter, label: 'Center' },
                  { key: 'right', icon: AlignRight, label: 'Right' },
                ] as const
              ).map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => update({ textAlign: key })}
                  className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                    activeAlign === key
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              Headline Size Scale
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
              {(['sm', 'md', 'lg', 'xl'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => update({ titleScale: sc })}
                  className={`py-1.5 rounded-lg text-[11px] font-mono font-bold uppercase transition cursor-pointer ${
                    activeScale === sc
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CmsSectionLivePreviewProps {
  sectionId: string;
  title: string;
  subtitle: string;
  content: string;
  imageUrl?: string;
  buttonText?: string;
  style: CmsTypographyStyle;
  adminName: string;
}

export const CmsSectionLivePreview: React.FC<CmsSectionLivePreviewProps> = ({
  sectionId,
  title,
  subtitle,
  content,
  imageUrl,
  buttonText,
  style,
  adminName,
}) => {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  const defaultAlign: CmsTextAlign =
    sectionId === 'sec-about' ||
    sectionId === 'sec-instructor' ||
    sectionId === 'sec-featured' ||
    sectionId === 'sec-testimonials' ||
    sectionId === 'sec-merch'
      ? 'left'
      : 'center';

  const alignClass = getCmsAlignClass(style.textAlign, defaultAlign);
  const effectiveAlign = style.textAlign || defaultAlign;
  const titleFontClass = getCmsFontClass(style.titleFont);
  const bodyFontClass = getCmsFontClass(style.bodyFont);
  const defaultHighlight = style.highlightColor || 'amber';

  const previewHeadingSize =
    style.titleScale === 'sm'
      ? 'text-xl sm:text-2xl'
      : style.titleScale === 'lg'
      ? 'text-3xl sm:text-4xl'
      : style.titleScale === 'xl'
      ? 'text-4xl sm:text-5xl'
      : 'text-2xl sm:text-3xl';

  return (
    <div className="rounded-3xl bg-zinc-950 border border-zinc-800 overflow-hidden shadow-2xl flex flex-col">
      {/* Studio Browser Chrome */}
      <div className="px-4 py-3 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="px-2.5 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-zinc-400 truncate">
            live-preview://{sectionId}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            WYSIWYG
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-950 border border-zinc-800">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`p-1 rounded-md transition cursor-pointer ${
              viewport === 'desktop'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
            title="Desktop Preview"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`p-1 rounded-md transition cursor-pointer ${
              viewport === 'mobile'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
            title="Mobile Preview"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Rendered Stage */}
      <div className="p-5 bg-zinc-950 subtle-fret-bg relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 bg-amber-500/10 blur-[80px] pointer-events-none" />

        <div
          className={`relative z-10 mx-auto transition-all duration-300 ${
            viewport === 'mobile' ? 'max-w-[340px]' : 'w-full'
          }`}
        >
          <div
            className={`rounded-2xl bg-zinc-900/75 border border-zinc-800/90 backdrop-blur-md p-6 space-y-4 ${alignClass}`}
          >
            {/* Subtitle Badge */}
            {subtitle.trim().length > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono font-bold text-amber-300">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                <span>
                  <RichCmsText
                    text={subtitle}
                    defaultHighlight={defaultHighlight}
                    replaceAdminName={adminName}
                  />
                </span>
              </div>
            )}

            {/* Main Headline */}
            <h3
              className={`${previewHeadingSize} ${titleFontClass} font-black text-white tracking-tight leading-tight`}
            >
              {title.trim().length > 0 ? (
                <RichCmsText
                  text={title}
                  defaultHighlight={defaultHighlight}
                  replaceAdminName={adminName}
                />
              ) : (
                <span className="text-zinc-600 italic">Untitled section headline...</span>
              )}
            </h3>

            {/* Content Body */}
            <p
              className={`text-sm text-zinc-300 font-light leading-relaxed whitespace-pre-line ${bodyFontClass}`}
            >
              {content.trim().length > 0 ? (
                <RichCmsText
                  text={content}
                  defaultHighlight={defaultHighlight}
                  replaceAdminName={adminName}
                />
              ) : (
                <span className="text-zinc-600 italic">Add section copy to preview...</span>
              )}
            </p>

            {/* Optional Media Preview */}
            {imageUrl && imageUrl.trim().length > 0 && (
              <div className="pt-2">
                <div className="relative rounded-xl overflow-hidden border border-zinc-800 aspect-[16/9] bg-zinc-950">
                  <img
                    src={imageUrl}
                    alt="Section media preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-zinc-950/80 border border-zinc-700 text-[10px] font-mono text-zinc-300 flex items-center gap-1">
                    <ImageIcon className="w-3 h-3 text-amber-400" />
                    <span>Section Media</span>
                  </div>
                </div>
              </div>
            )}

            {/* Optional CTA Button */}
            {buttonText && buttonText.trim().length > 0 && (
              <div
                className={`pt-2 flex ${
                  effectiveAlign === 'center'
                    ? 'justify-center'
                    : effectiveAlign === 'right'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-zinc-950 font-extrabold text-xs shadow-lg shadow-amber-950/50">
                  <span>{buttonText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Syntax Quick Guide */}
      <div className="px-4 py-3 bg-zinc-900/60 border-t border-zinc-800 flex flex-wrap items-center gap-2 text-[10px] font-mono text-zinc-400">
        <span className="text-zinc-500 uppercase font-bold">Tokens:</span>
        <code className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-200">
          **bold**
        </code>
        <code className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-200">
          *italic*
        </code>
        <code className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-200">
          __underline__
        </code>
        <code className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-amber-300">
          ==highlight==
        </code>
        <code className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-sky-300">
          {'{{font:editorial}}text{{/font}}'}
        </code>
      </div>
    </div>
  );
};
