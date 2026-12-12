import {
  CmsFontKey,
  CmsHighlightColor,
  CmsTextAlign,
  CmsTitleScale,
  CmsTypographyStyle,
} from './types';

export interface CmsFontMeta {
  key: CmsFontKey;
  label: string;
  tagline: string;
  className: string;
  sample: string;
}

export const CMS_FONTS: CmsFontMeta[] = [
  {
    key: 'sans',
    label: 'Inter Sans',
    tagline: 'Clean Modern Studio',
    className: 'cms-font-sans',
    sample: 'Modern Clarity',
  },
  {
    key: 'display',
    label: 'Space Grotesk',
    tagline: 'Futuristic Tech Display',
    className: 'cms-font-display',
    sample: 'Next-Gen Sound',
  },
  {
    key: 'editorial',
    label: 'Playfair Display',
    tagline: 'Luxury Editorial Serif',
    className: 'cms-font-editorial',
    sample: 'Maestro Tone',
  },
  {
    key: 'stage',
    label: 'Oswald Stage',
    tagline: 'Bold Concert Headline',
    className: 'cms-font-stage',
    sample: 'STAGE ENERGY',
  },
  {
    key: 'classic',
    label: 'Lora Classic',
    tagline: 'Acoustic Warm Serif',
    className: 'cms-font-classic',
    sample: 'Warm Acoustic',
  },
  {
    key: 'mono',
    label: 'JetBrains Mono',
    tagline: 'Precision Tab Mono',
    className: 'cms-font-mono',
    sample: 'BPM // 128',
  },
];

export interface CmsHighlightMeta {
  key: CmsHighlightColor;
  label: string;
  swatchClass: string;
  renderClass: string;
}

export const CMS_HIGHLIGHTS: CmsHighlightMeta[] = [
  {
    key: 'amber',
    label: 'Amber Glow',
    swatchClass: 'bg-amber-400',
    renderClass:
      'bg-amber-400/20 text-amber-200 px-1.5 py-0.5 rounded-md border border-amber-400/35 shadow-[0_0_12px_rgba(245,158,11,0.18)] box-decoration-clone',
  },
  {
    key: 'gradient',
    label: 'Gold Gradient',
    swatchClass: 'bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500',
    renderClass:
      'bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 bg-clip-text text-transparent font-extrabold',
  },
  {
    key: 'emerald',
    label: 'Emerald Pulse',
    swatchClass: 'bg-emerald-400',
    renderClass:
      'bg-emerald-400/20 text-emerald-200 px-1.5 py-0.5 rounded-md border border-emerald-400/35 box-decoration-clone',
  },
  {
    key: 'sky',
    label: 'Electric Cyan',
    swatchClass: 'bg-sky-400',
    renderClass:
      'bg-sky-400/20 text-sky-200 px-1.5 py-0.5 rounded-md border border-sky-400/35 box-decoration-clone',
  },
  {
    key: 'rose',
    label: 'Crimson Stage',
    swatchClass: 'bg-rose-400',
    renderClass:
      'bg-rose-400/20 text-rose-200 px-1.5 py-0.5 rounded-md border border-rose-400/35 box-decoration-clone',
  },
  {
    key: 'violet',
    label: 'Neon Violet',
    swatchClass: 'bg-violet-400',
    renderClass:
      'bg-violet-400/20 text-violet-200 px-1.5 py-0.5 rounded-md border border-violet-400/35 box-decoration-clone',
  },
];

export const CMS_FONT_MAP: Record<CmsFontKey, CmsFontMeta> = CMS_FONTS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<CmsFontKey, CmsFontMeta>
);

export const CMS_HIGHLIGHT_MAP: Record<CmsHighlightColor, CmsHighlightMeta> =
  CMS_HIGHLIGHTS.reduce((acc, item) => {
    acc[item.key] = item;
    return acc;
  }, {} as Record<CmsHighlightColor, CmsHighlightMeta>);

export function isCmsFontKey(value: string | undefined): value is CmsFontKey {
  return Boolean(value && value in CMS_FONT_MAP);
}

export function isCmsHighlightColor(value: string | undefined): value is CmsHighlightColor {
  return Boolean(value && value in CMS_HIGHLIGHT_MAP);
}

export function getCmsFontClass(font?: CmsFontKey): string {
  if (!font || !CMS_FONT_MAP[font]) return 'cms-font-sans';
  return CMS_FONT_MAP[font].className;
}

export function getCmsHighlightClass(color?: CmsHighlightColor): string {
  if (!color || !CMS_HIGHLIGHT_MAP[color]) return CMS_HIGHLIGHT_MAP.amber.renderClass;
  return CMS_HIGHLIGHT_MAP[color].renderClass;
}

export function getCmsAlignClass(align?: CmsTextAlign, fallback: CmsTextAlign = 'left'): string {
  const effective = align || fallback;
  if (effective === 'center') return 'text-center';
  if (effective === 'right') return 'text-right';
  return 'text-left';
}

export function getCmsTitleScaleClass(
  scale?: CmsTitleScale,
  variant: 'hero' | 'section' = 'section'
): string {
  if (variant === 'hero') {
    switch (scale) {
      case 'sm':
        return 'text-3xl sm:text-5xl lg:text-6xl';
      case 'lg':
        return 'text-5xl sm:text-7xl lg:text-8xl';
      case 'xl':
        return 'text-5xl sm:text-7xl lg:text-[5.5rem]';
      case 'md':
      default:
        return 'text-4xl sm:text-6xl lg:text-7xl';
    }
  }
  switch (scale) {
    case 'sm':
      return 'text-2xl sm:text-4xl';
    case 'lg':
      return 'text-4xl sm:text-6xl';
    case 'xl':
      return 'text-4xl sm:text-6xl lg:text-7xl';
    case 'md':
    default:
      return 'text-3xl sm:text-5xl';
  }
}

export function normalizeCmsStyle(style?: CmsTypographyStyle | null): CmsTypographyStyle {
  if (!style || typeof style !== 'object') return {};
  const cleaned: CmsTypographyStyle = {};
  if (isCmsFontKey(style.titleFont)) cleaned.titleFont = style.titleFont;
  if (isCmsFontKey(style.bodyFont)) cleaned.bodyFont = style.bodyFont;
  if (isCmsHighlightColor(style.highlightColor)) cleaned.highlightColor = style.highlightColor;
  if (style.textAlign === 'left' || style.textAlign === 'center' || style.textAlign === 'right') {
    cleaned.textAlign = style.textAlign;
  }
  if (
    style.titleScale === 'sm' ||
    style.titleScale === 'md' ||
    style.titleScale === 'lg' ||
    style.titleScale === 'xl'
  ) {
    cleaned.titleScale = style.titleScale;
  }
  return cleaned;
}

export type RichCmsNode =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: RichCmsNode[] }
  | { type: 'italic'; children: RichCmsNode[] }
  | { type: 'underline'; children: RichCmsNode[] }
  | { type: 'strike'; children: RichCmsNode[] }
  | { type: 'highlight'; color?: CmsHighlightColor; children: RichCmsNode[] }
  | { type: 'font'; font: CmsFontKey; children: RichCmsNode[] };

interface MatchSpec {
  index: number;
  endIndex: number;
  nodeType: 'bold' | 'italic' | 'underline' | 'strike' | 'highlight' | 'font';
  inner: string;
  color?: CmsHighlightColor;
  font?: CmsFontKey;
}

const FONT_TAG_REGEX = /\{\{font:(sans|display|editorial|stage|classic|mono)\}\}([\s\S]+?)\{\{\/font\}\}/;
const HIGHLIGHT_REGEX = /==(?:\[(amber|gradient|emerald|sky|rose|violet)\])?([\s\S]+?)==/;
const BOLD_REGEX = /\*\*([\s\S]+?)\*\*/;
const UNDERLINE_REGEX = /__([\s\S]+?)__/;
const STRIKE_REGEX = /~~([\s\S]+?)~~/;
// Single asterisk italic that does not begin with another asterisk
const ITALIC_REGEX = /(?<!\*)\*(?!\*)([^*\n]+?)\*(?!\*)/;

function findEarliestToken(input: string): MatchSpec | null {
  const candidates: MatchSpec[] = [];

  const fontMatch = FONT_TAG_REGEX.exec(input);
  if (fontMatch && fontMatch.index !== undefined) {
    candidates.push({
      index: fontMatch.index,
      endIndex: fontMatch.index + fontMatch[0].length,
      nodeType: 'font',
      font: fontMatch[1] as CmsFontKey,
      inner: fontMatch[2],
    });
  }

  const hlMatch = HIGHLIGHT_REGEX.exec(input);
  if (hlMatch && hlMatch.index !== undefined) {
    candidates.push({
      index: hlMatch.index,
      endIndex: hlMatch.index + hlMatch[0].length,
      nodeType: 'highlight',
      color: hlMatch[1] as CmsHighlightColor | undefined,
      inner: hlMatch[2],
    });
  }

  const boldMatch = BOLD_REGEX.exec(input);
  if (boldMatch && boldMatch.index !== undefined) {
    candidates.push({
      index: boldMatch.index,
      endIndex: boldMatch.index + boldMatch[0].length,
      nodeType: 'bold',
      inner: boldMatch[1],
    });
  }

  const underlineMatch = UNDERLINE_REGEX.exec(input);
  if (underlineMatch && underlineMatch.index !== undefined) {
    candidates.push({
      index: underlineMatch.index,
      endIndex: underlineMatch.index + underlineMatch[0].length,
      nodeType: 'underline',
      inner: underlineMatch[1],
    });
  }

  const strikeMatch = STRIKE_REGEX.exec(input);
  if (strikeMatch && strikeMatch.index !== undefined) {
    candidates.push({
      index: strikeMatch.index,
      endIndex: strikeMatch.index + strikeMatch[0].length,
      nodeType: 'strike',
      inner: strikeMatch[1],
    });
  }

  const italicMatch = ITALIC_REGEX.exec(input);
  if (italicMatch && italicMatch.index !== undefined) {
    candidates.push({
      index: italicMatch.index,
      endIndex: italicMatch.index + italicMatch[0].length,
      nodeType: 'italic',
      inner: italicMatch[1],
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.index - b.index);
  return candidates[0];
}

/**
 * Deterministic, 100% XSS-safe inline rich-text parser supporting:
 * **bold**, *italic*, __underline__, ~~strike~~,
 * ==highlight==, ==[color]highlight==, and {{font:key}}text{{/font}}.
 */
export function parseRichCmsNodes(input: string, depth: number = 0): RichCmsNode[] {
  if (!input) return [];
  if (depth >= 6) return [{ type: 'text', value: input }];

  const nodes: RichCmsNode[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    const slice = input.slice(cursor);
    const match = findEarliestToken(slice);
    if (!match) {
      nodes.push({ type: 'text', value: slice });
      break;
    }

    if (match.index > 0) {
      nodes.push({ type: 'text', value: slice.slice(0, match.index) });
    }

    const children = parseRichCmsNodes(match.inner, depth + 1);
    if (match.nodeType === 'font' && match.font) {
      nodes.push({ type: 'font', font: match.font, children });
    } else if (match.nodeType === 'highlight') {
      nodes.push({ type: 'highlight', color: match.color, children });
    } else if (match.nodeType === 'bold') {
      nodes.push({ type: 'bold', children });
    } else if (match.nodeType === 'italic') {
      nodes.push({ type: 'italic', children });
    } else if (match.nodeType === 'underline') {
      nodes.push({ type: 'underline', children });
    } else if (match.nodeType === 'strike') {
      nodes.push({ type: 'strike', children });
    }

    cursor += match.endIndex;
  }

  return nodes;
}

export function stripCmsFormatting(input: string): string {
  if (!input) return '';
  let out = input;
  for (let pass = 0; pass < 4; pass++) {
    out = out
      .replace(/\{\{font:(?:sans|display|editorial|stage|classic|mono)\}\}([\s\S]*?)\{\{\/font\}\}/g, '$1')
      .replace(/==(?:\[(?:amber|gradient|emerald|sky|rose|violet)\])?([\s\S]*?)==/g, '$1')
      .replace(/\*\*([\s\S]*?)\*\*/g, '$1')
      .replace(/__([\s\S]*?)__/g, '$1')
      .replace(/~~([\s\S]*?)~~/g, '$1')
      .replace(/(?<!\*)\*(?!\*)([^*\n]+?)\*(?!\*)/g, '$1');
  }
  return out;
}

export function hasRichCmsFormatting(input: string): boolean {
  if (!input) return false;
  return stripCmsFormatting(input) !== input;
}

export type FormatAction =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'highlight'
  | 'font'
  | 'heading'
  | 'bullet'
  | 'clear';

export interface SelectionFormatResult {
  nextValue: string;
  nextSelectionStart: number;
  nextSelectionEnd: number;
}

export function applyFormatToSelection(
  value: string,
  start: number,
  end: number,
  action: FormatAction,
  option?: string
): SelectionFormatResult {
  const safeStart = Math.max(0, Math.min(start, value.length));
  const safeEnd = Math.max(safeStart, Math.min(end, value.length));
  const before = value.slice(0, safeStart);
  const selected = value.slice(safeStart, safeEnd);
  const after = value.slice(safeEnd);

  if (action === 'clear') {
    if (selected.length > 0) {
      const cleaned = stripCmsFormatting(selected);
      return {
        nextValue: `${before}${cleaned}${after}`,
        nextSelectionStart: safeStart,
        nextSelectionEnd: safeStart + cleaned.length,
      };
    }
    const cleanedAll = stripCmsFormatting(value);
    return {
      nextValue: cleanedAll,
      nextSelectionStart: 0,
      nextSelectionEnd: cleanedAll.length,
    };
  }

  if (action === 'heading') {
    const prefix = before.length > 0 && !before.endsWith('\n') ? '\n### ' : '### ';
    const content = selected || 'Section Heading';
    const nextValue = `${before}${prefix}${content}${after}`;
    return {
      nextValue,
      nextSelectionStart: safeStart + prefix.length,
      nextSelectionEnd: safeStart + prefix.length + content.length,
    };
  }

  if (action === 'bullet') {
    if (selected.includes('\n')) {
      const bulleted = selected
        .split('\n')
        .map((line) => (line.trim() ? (line.trim().startsWith('- ') ? line : `- ${line}`) : line))
        .join('\n');
      return {
        nextValue: `${before}${bulleted}${after}`,
        nextSelectionStart: safeStart,
        nextSelectionEnd: safeStart + bulleted.length,
      };
    }
    const prefix = before.length > 0 && !before.endsWith('\n') ? '\n- ' : '- ';
    const content = selected || 'List item';
    const nextValue = `${before}${prefix}${content}${after}`;
    return {
      nextValue,
      nextSelectionStart: safeStart + prefix.length,
      nextSelectionEnd: safeStart + prefix.length + content.length,
    };
  }

  let openTag = '';
  let closeTag = '';
  let placeholder = 'styled text';

  switch (action) {
    case 'bold':
      openTag = '**';
      closeTag = '**';
      placeholder = 'bold text';
      break;
    case 'italic':
      openTag = '*';
      closeTag = '*';
      placeholder = 'italic text';
      break;
    case 'underline':
      openTag = '__';
      closeTag = '__';
      placeholder = 'underlined text';
      break;
    case 'strike':
      openTag = '~~';
      closeTag = '~~';
      placeholder = 'struck text';
      break;
    case 'highlight': {
      const color = isCmsHighlightColor(option) ? option : undefined;
      openTag = color ? `==[${color}]` : '==';
      closeTag = '==';
      placeholder = 'highlighted text';
      break;
    }
    case 'font': {
      const fontKey = isCmsFontKey(option) ? option : 'editorial';
      openTag = `{{font:${fontKey}}}`;
      closeTag = '{{/font}}';
      placeholder = 'custom font text';
      break;
    }
  }

  // Toggle unwrap if the selection is already wrapped by the exact same tags
  if (
    selected.length > 0 &&
    before.endsWith(openTag) &&
    after.startsWith(closeTag)
  ) {
    const nextBefore = before.slice(0, before.length - openTag.length);
    const nextAfter = after.slice(closeTag.length);
    return {
      nextValue: `${nextBefore}${selected}${nextAfter}`,
      nextSelectionStart: nextBefore.length,
      nextSelectionEnd: nextBefore.length + selected.length,
    };
  }

  if (
    selected.length >= openTag.length + closeTag.length &&
    selected.startsWith(openTag) &&
    selected.endsWith(closeTag)
  ) {
    const unwrapped = selected.slice(openTag.length, selected.length - closeTag.length);
    return {
      nextValue: `${before}${unwrapped}${after}`,
      nextSelectionStart: safeStart,
      nextSelectionEnd: safeStart + unwrapped.length,
    };
  }

  const inner = selected || placeholder;
  const wrapped = `${openTag}${inner}${closeTag}`;
  return {
    nextValue: `${before}${wrapped}${after}`,
    nextSelectionStart: safeStart + openTag.length,
    nextSelectionEnd: safeStart + openTag.length + inner.length,
  };
}
