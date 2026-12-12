'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { BrandIcon } from '@/components/shared/BrandLogo';
import { ArrowRight } from 'lucide-react';
import { HomepageSection } from '@/lib/types';
import { RichCmsText } from '@/components/shared/RichCmsText';
import {
  getCmsFontClass,
  getCmsAlignClass,
  getCmsTitleScaleClass,
} from '@/lib/cmsFormatting';

export const CtaSection: React.FC<{ data?: HomepageSection }> = ({ data }) => {
  const { adminName, cmsSections } = useStore();
  const sectionData = data || cmsSections.find((s) => s.id === 'sec-cta');
  const style = sectionData?.style;
  const titleFontClass = getCmsFontClass(style?.titleFont);
  const bodyFontClass = getCmsFontClass(style?.bodyFont);
  const alignClass = getCmsAlignClass(style?.textAlign, 'center');
  const titleScaleClass = getCmsTitleScaleClass(style?.titleScale, 'section');
  const defaultHighlight = style?.highlightColor || 'amber';

  const rawTitle = sectionData?.title || 'Ready to Transform Your Guitar Technique?';
  const rawSubtitle = sectionData?.subtitle || '';
  const rawContent =
    sectionData?.content ||
    `Enroll today to get instant access to your student dashboard, level-based video modules, downloadable TAB sheets, and direct mentorship from ${adminName}.`;
  const buttonText = sectionData?.buttonText || 'Join Guitart Academy';
  const buttonLink = sectionData?.buttonLink || '/signup';

  const flexAlign =
    style?.textAlign === 'left'
      ? 'sm:justify-start'
      : style?.textAlign === 'right'
      ? 'sm:justify-end'
      : 'sm:justify-center';

  return (
    <section className="py-24 bg-zinc-950 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[300px] bg-amber-500/10 rounded-full blur-[150px] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className={`rounded-3xl bg-gradient-to-r from-zinc-900 via-amber-950/40 to-zinc-900 border border-amber-500/30 p-10 sm:p-16 ${alignClass} space-y-6 shadow-2xl gold-border-glow`}>
          <BrandIcon
            className={`w-14 h-14 rounded-2xl shadow-lg shadow-amber-950/60 ${
              style?.textAlign === 'left' ? '' : style?.textAlign === 'right' ? 'ml-auto' : 'mx-auto'
            }`}
            iconClassName="w-7 h-7"
          />

          {rawSubtitle.trim().length > 0 && (
            <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-300 font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30">
              <RichCmsText
                text={rawSubtitle}
                defaultHighlight={defaultHighlight}
                replaceAdminName={adminName}
              />
            </div>
          )}

          <h2 className={`${titleScaleClass} ${titleFontClass} font-black text-white tracking-tight leading-tight`}>
            <RichCmsText
              text={rawTitle}
              defaultHighlight={defaultHighlight}
              replaceAdminName={adminName}
            />
          </h2>

          <p
            className={`text-base sm:text-lg text-zinc-300 max-w-2xl ${
              style?.textAlign === 'left' ? '' : style?.textAlign === 'right' ? 'ml-auto' : 'mx-auto'
            } font-light leading-relaxed whitespace-pre-line ${bodyFontClass}`}
          >
            <RichCmsText
              text={rawContent}
              defaultHighlight={defaultHighlight}
              replaceAdminName={adminName}
            />
          </p>

          <div className={`flex flex-col sm:flex-row items-center justify-center ${flexAlign} gap-4 pt-4`}>
            <Link
              href={buttonLink}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-zinc-950 font-extrabold text-base transition shadow-xl shadow-amber-950/60 flex items-center justify-center gap-2 group"
            >
              <span>{buttonText}</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition" />
            </Link>

            <Link
              href="/login"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-base transition flex items-center justify-center"
            >
              Student Sign In
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
