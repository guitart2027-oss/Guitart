'use client';

import React from 'react';
import { CmsHighlightColor, CmsTypographyStyle } from '@/lib/types';
import {
  RichCmsNode,
  parseRichCmsNodes,
  getCmsFontClass,
  getCmsHighlightClass,
} from '@/lib/cmsFormatting';

interface RichCmsTextProps {
  text: string;
  defaultHighlight?: CmsHighlightColor;
  replaceAdminName?: string;
  className?: string;
}

function renderNodes(
  nodes: RichCmsNode[],
  defaultHighlight: CmsHighlightColor,
  keyPrefix: string
): React.ReactNode {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case 'text':
        return <React.Fragment key={key}>{node.value}</React.Fragment>;
      case 'bold':
        return (
          <strong key={key} className="font-extrabold text-white">
            {renderNodes(node.children, defaultHighlight, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderNodes(node.children, defaultHighlight, key)}
          </em>
        );
      case 'underline':
        return (
          <span
            key={key}
            className="underline decoration-amber-400/75 decoration-2 underline-offset-4"
          >
            {renderNodes(node.children, defaultHighlight, key)}
          </span>
        );
      case 'strike':
        return (
          <span key={key} className="line-through opacity-75">
            {renderNodes(node.children, defaultHighlight, key)}
          </span>
        );
      case 'highlight': {
        const hlClass = getCmsHighlightClass(node.color || defaultHighlight);
        return (
          <mark key={key} className={`bg-transparent ${hlClass}`}>
            {renderNodes(node.children, defaultHighlight, key)}
          </mark>
        );
      }
      case 'font':
        return (
          <span key={key} className={getCmsFontClass(node.font)}>
            {renderNodes(node.children, defaultHighlight, key)}
          </span>
        );
      default:
        return null;
    }
  });
}

export const RichCmsText: React.FC<RichCmsTextProps> = ({
  text,
  defaultHighlight = 'amber',
  replaceAdminName,
  className,
}) => {
  const prepared = replaceAdminName
    ? (text || '').replace(/Ershad Zaman/g, replaceAdminName)
    : text || '';

  const nodes = parseRichCmsNodes(prepared);

  if (!className) {
    return <>{renderNodes(nodes, defaultHighlight, 'rcms')}</>;
  }

  return <span className={className}>{renderNodes(nodes, defaultHighlight, 'rcms')}</span>;
};

interface RichCmsDocumentProps {
  content: string;
  style?: CmsTypographyStyle;
  replaceAdminName?: string;
}

export const RichCmsDocument: React.FC<RichCmsDocumentProps> = ({
  content,
  style,
  replaceAdminName,
}) => {
  const titleFontClass = getCmsFontClass(style?.titleFont || 'mono');
  const bodyFontClass = getCmsFontClass(style?.bodyFont || 'sans');
  const defaultHighlight = style?.highlightColor || 'amber';

  const rawText = (content || '').trim();
  if (!rawText) return null;

  // Split by ### headings while preserving intro text if any
  const hasHeadings = rawText.includes('### ');
  if (!hasHeadings) {
    return (
      <div
        className={`p-6 sm:p-8 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-4 shadow-xl ${bodyFontClass}`}
      >
        <div className="text-sm text-zinc-300 leading-relaxed font-light whitespace-pre-line">
          <RichCmsText
            text={rawText}
            defaultHighlight={defaultHighlight}
            replaceAdminName={replaceAdminName}
          />
        </div>
      </div>
    );
  }

  const sections = rawText.split(/(?:^|\n)### /);

  return (
    <>
      {sections.map((sec, idx) => {
        const trimmed = sec.trim();
        if (!trimmed) return null;

        // If the document didn't start with ### , index 0 is an intro block
        if (idx === 0 && !rawText.startsWith('### ')) {
          return (
            <div
              key={idx}
              className={`p-6 sm:p-8 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-3 shadow-xl ${bodyFontClass}`}
            >
              <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                <RichCmsText
                  text={trimmed}
                  defaultHighlight={defaultHighlight}
                  replaceAdminName={replaceAdminName}
                />
              </div>
            </div>
          );
        }

        const lines = trimmed.split('\n');
        const heading = lines[0]?.trim() || '';
        const bodyLines = lines.slice(1);

        return (
          <div
            key={idx}
            className="p-6 sm:p-8 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-4 shadow-xl"
          >
            <h2
              className={`text-lg sm:text-xl font-bold text-white flex items-center gap-3 ${titleFontClass}`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span>
                <RichCmsText
                  text={heading}
                  defaultHighlight={defaultHighlight}
                  replaceAdminName={replaceAdminName}
                />
              </span>
            </h2>

            <div className={`text-sm text-zinc-300 leading-relaxed space-y-2.5 ${bodyFontClass}`}>
              {bodyLines.map((line, lineIdx) => {
                const cleanLine = line.trim();
                if (!cleanLine) return <div key={lineIdx} className="h-1" />;

                if (cleanLine.startsWith('- ') || cleanLine.startsWith('• ')) {
                  const bulletText = cleanLine.slice(2);
                  return (
                    <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80 mt-2 shrink-0" />
                      <p className="flex-1">
                        <RichCmsText
                          text={bulletText}
                          defaultHighlight={defaultHighlight}
                          replaceAdminName={replaceAdminName}
                        />
                      </p>
                    </div>
                  );
                }

                const orderedMatch = /^(\d+)\.\s+(.*)$/.exec(cleanLine);
                if (orderedMatch) {
                  return (
                    <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                      <span className="text-xs font-mono font-bold text-amber-400 mt-0.5 shrink-0 min-w-[1.25rem]">
                        {orderedMatch[1]}.
                      </span>
                      <p className="flex-1">
                        <RichCmsText
                          text={orderedMatch[2]}
                          defaultHighlight={defaultHighlight}
                          replaceAdminName={replaceAdminName}
                        />
                      </p>
                    </div>
                  );
                }

                return (
                  <p key={lineIdx}>
                    <RichCmsText
                      text={cleanLine}
                      defaultHighlight={defaultHighlight}
                      replaceAdminName={replaceAdminName}
                    />
                  </p>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
};
