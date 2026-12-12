'use client';

import React, { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Highlighter,
  Type,
  Heading3,
  List,
  RemoveFormatting,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { CmsFontKey, CmsHighlightColor } from '@/lib/types';
import {
  CMS_FONTS,
  CMS_HIGHLIGHTS,
  FormatAction,
  applyFormatToSelection,
  getCmsFontClass,
} from '@/lib/cmsFormatting';
import { RichCmsText } from '@/components/shared/RichCmsText';

interface CmsRichEditorProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  required?: boolean;
  defaultHighlight?: CmsHighlightColor;
  previewFont?: CmsFontKey;
  enableBlockTools?: boolean;
  showInlinePreview?: boolean;
  adminName?: string;
  helperText?: string;
}

export const CmsRichEditor: React.FC<CmsRichEditorProps> = ({
  label,
  value,
  onChange,
  multiline = false,
  rows = 4,
  placeholder,
  required = false,
  defaultHighlight = 'amber',
  previewFont = 'sans',
  enableBlockTools = false,
  showInlinePreview = false,
  adminName,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [openMenu, setOpenMenu] = useState<'none' | 'highlight' | 'font'>('none');

  const runFormat = (action: FormatAction, option?: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;

    const result = applyFormatToSelection(value, start, end, action, option);
    onChange(result.nextValue);
    setOpenMenu('none');

    requestAnimationFrame(() => {
      const target = inputRef.current;
      if (target) {
        target.focus();
        try {
          target.setSelectionRange(result.nextSelectionStart, result.nextSelectionEnd);
        } catch {
          // ignore if selection range unsupported
        }
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 'b') {
      e.preventDefault();
      runFormat('bold');
    } else if (key === 'i') {
      e.preventDefault();
      runFormat('italic');
    } else if (key === 'u') {
      e.preventDefault();
      runFormat('underline');
    } else if (key === 'h') {
      e.preventDefault();
      runFormat('highlight', defaultHighlight);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
          <span>{label}</span>
          {required && <span className="text-amber-400">*</span>}
        </label>
        {helperText && (
          <span className="text-[10px] font-mono text-zinc-500">{helperText}</span>
        )}
      </div>

      {/* Futuristic Rich-Text Container */}
      <div className="rounded-2xl bg-zinc-950/95 border border-zinc-800 focus-within:border-amber-500/60 focus-within:shadow-[0_0_24px_-6px_rgba(245,158,11,0.3)] transition overflow-visible">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-zinc-800/90 bg-zinc-900/70 rounded-t-2xl relative">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runFormat('bold')}
            title="Bold (Ctrl+B)"
            className="p-1.5 rounded-lg text-zinc-300 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runFormat('italic')}
            title="Italic (Ctrl+I)"
            className="p-1.5 rounded-lg text-zinc-300 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runFormat('underline')}
            title="Underline (Ctrl+U)"
            className="p-1.5 rounded-lg text-zinc-300 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runFormat('strike')}
            title="Strikethrough"
            className="p-1.5 rounded-lg text-zinc-300 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-zinc-800 mx-0.5" />

          {/* Highlight Picker */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                setOpenMenu((prev) => (prev === 'highlight' ? 'none' : 'highlight'))
              }
              title="Highlight Selected Text (Ctrl+H)"
              className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                openMenu === 'highlight'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-zinc-300 hover:text-amber-300 hover:bg-zinc-800'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Highlight</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {openMenu === 'highlight' && (
              <div className="absolute left-0 top-full mt-1.5 z-40 w-56 p-2.5 rounded-2xl bg-zinc-900 border border-zinc-700 shadow-2xl space-y-2 animate-fade-in">
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 px-1">
                  Highlight Style
                </p>
                <div className="grid grid-cols-1 gap-1">
                  {CMS_HIGHLIGHTS.map((hl) => (
                    <button
                      key={hl.key}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => runFormat('highlight', hl.key)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950/70 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/40 flex items-center justify-between gap-2 text-left transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full shrink-0 ${hl.swatchClass}`} />
                        <span className="text-[11px] font-semibold text-zinc-200">{hl.label}</span>
                      </span>
                      <span className={`text-[10px] ${hl.renderClass}`}>Aa</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Inline Font Picker */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOpenMenu((prev) => (prev === 'font' ? 'none' : 'font'))}
              title="Apply Custom Font to Selected Text"
              className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                openMenu === 'font'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-zinc-300 hover:text-amber-300 hover:bg-zinc-800'
              }`}
            >
              <Type className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Font</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {openMenu === 'font' && (
              <div className="absolute left-0 top-full mt-1.5 z-40 w-60 p-2.5 rounded-2xl bg-zinc-900 border border-zinc-700 shadow-2xl space-y-2 animate-fade-in">
                <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 px-1">
                  Inline Font Override
                </p>
                <div className="grid grid-cols-1 gap-1">
                  {CMS_FONTS.map((font) => (
                    <button
                      key={font.key}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => runFormat('font', font.key)}
                      className="w-full px-2.5 py-2 rounded-xl bg-zinc-950/70 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/40 flex items-center justify-between gap-2 text-left transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className={`text-xs font-bold text-white ${font.className}`}>
                          {font.label}
                        </div>
                        <div className="text-[10px] text-zinc-500">{font.tagline}</div>
                      </div>
                      <span className={`text-xs text-amber-300 shrink-0 ${font.className}`}>
                        Aa
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {enableBlockTools && (
            <>
              <div className="w-px h-4 bg-zinc-800 mx-0.5" />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runFormat('heading')}
                title="Insert Section Heading (###)"
                className="p-1.5 rounded-lg text-zinc-300 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
              >
                <Heading3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runFormat('bullet')}
                title="Insert Bullet Point"
                className="p-1.5 rounded-lg text-zinc-300 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runFormat('clear')}
              title="Clear formatting from selection (or entire field)"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <RemoveFormatting className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Input / Textarea */}
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setOpenMenu('none')}
            placeholder={placeholder}
            required={required}
            className="w-full px-3.5 py-3 bg-transparent text-zinc-100 text-xs leading-relaxed font-mono focus:outline-none resize-y rounded-b-2xl"
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setOpenMenu('none')}
            placeholder={placeholder}
            required={required}
            className="w-full px-3.5 py-2.5 bg-transparent text-white text-xs font-semibold focus:outline-none rounded-b-2xl"
          />
        )}
      </div>

      {/* Optional compact live strip preview */}
      {showInlinePreview && value.trim().length > 0 && (
        <div className="px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <div className={`text-xs text-zinc-200 leading-relaxed ${getCmsFontClass(previewFont)}`}>
            <RichCmsText
              text={value}
              defaultHighlight={defaultHighlight}
              replaceAdminName={adminName}
            />
          </div>
        </div>
      )}
    </div>
  );
};
