'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { DashboardHeader } from '@/components/shared/DashboardHeader';
import { UserAvatar } from '@/components/shared/SafeMedia';
import { RichCmsText, RichCmsDocument } from '@/components/shared/RichCmsText';
import { CmsRichEditor } from '@/components/admin/CmsRichEditor';
import {
  CmsTypographyPanel,
  CmsSectionLivePreview,
} from '@/components/admin/CmsSectionLivePreview';
import {
  HomepageSection,
  LegalPolicies,
  CmsTypographyStyle,
} from '@/lib/types';
import {
  CMS_FONT_MAP,
  CMS_HIGHLIGHT_MAP,
  hasRichCmsFormatting,
  stripCmsFormatting,
} from '@/lib/cmsFormatting';
import {
  Sliders,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Edit3,
  Save,
  X,
  Sparkles,
  Upload,
  Loader2,
  Image as ImageIcon,
  Trash2,
  FileText,
  ShieldCheck,
  Scale,
  Smartphone,
  ExternalLink,
  CheckCircle2,
  Star,
  GripVertical,
  RotateCcw,
  Search,
  Wand2,
  Type,
  Columns,
} from 'lucide-react';
import {
  uploadImageToCloudinary,
  deleteImageFromCloudinary,
  isCloudinaryUrl,
} from '@/lib/uploadClient';

const SECTION_LABELS: Record<string, { badge: string; hint: string }> = {
  'sec-hero': { badge: 'Hero Banner', hint: 'Top landing spotlight & CTA' },
  'sec-about': { badge: 'Philosophy', hint: 'Academy vision & image showcase' },
  'sec-instructor': { badge: 'Mentor Bio', hint: 'Lead instructor portrait & story' },
  'sec-process': { badge: 'Roadmap', hint: '4-stage guitar learning journey' },
  'sec-featured': { badge: 'Lessons', hint: 'Public masterclass previews header' },
  'sec-why': { badge: 'Benefits', hint: 'Why study at Guitart section' },
  'sec-testimonials': { badge: 'Reviews', hint: 'Student testimonials marquee header' },
  'sec-merch': { badge: 'Merch Store', hint: 'Featured gear & catalog CTA' },
  'sec-cta': { badge: 'Final CTA', hint: 'Bottom enrollment call-to-action' },
};

export default function AdminCmsPage() {
  const {
    adminName,
    cmsSections,
    refreshCms,
    refreshBilling,
    refreshReviews,
    updateCmsSection,
    toggleCmsSection,
    moveCmsSection,
    reorderCmsSections,
    resetCmsSection,
    legalPolicies,
    updateLegalPolicy,
    reviews,
    deleteReview,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'homepage' | 'reviews' | 'policies'>('homepage');
  const [selectedPolicyKey, setSelectedPolicyKey] = useState<keyof LegalPolicies>('privacyPolicy');

  // Search/filter & section busy state
  const [sectionSearch, setSectionSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<'all' | 'enabled' | 'hidden' | 'styled'>('all');
  const [busySectionId, setBusySectionId] = useState<string | null>(null);

  // Drag & drop reorder state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Homepage Studio Modal states
  const [editingSection, setEditingSection] = useState<HomepageSection | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [buttonText, setButtonText] = useState('');
  const [buttonLink, setButtonLink] = useState('');
  const [sectionStyle, setSectionStyle] = useState<CmsTypographyStyle>({});
  const [isSavingSection, setIsSavingSection] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Policy CMS Form states
  const currentPolicy = legalPolicies?.[selectedPolicyKey] || {
    title: '',
    subtitle: '',
    lastUpdated: 'March 2026',
    content: '',
    style: {},
  };

  const [policyTitle, setPolicyTitle] = useState(currentPolicy.title);
  const [policySubtitle, setPolicySubtitle] = useState(currentPolicy.subtitle);
  const [policyLastUpdated, setPolicyLastUpdated] = useState(currentPolicy.lastUpdated);
  const [policyContent, setPolicyContent] = useState(currentPolicy.content);
  const [policyStyle, setPolicyStyle] = useState<CmsTypographyStyle>(currentPolicy.style || {});
  const [showPolicyPreview, setShowPolicyPreview] = useState(true);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);

  // Live MongoDB sync on mount
  useEffect(() => {
    Promise.allSettled([refreshCms(), refreshBilling(), refreshReviews()]);
  }, [refreshCms, refreshBilling, refreshReviews]);

  // Update policy form states when selectedPolicyKey or legalPolicies change
  useEffect(() => {
    if (legalPolicies?.[selectedPolicyKey]) {
      const p = legalPolicies[selectedPolicyKey];
      setPolicyTitle(p.title);
      setPolicySubtitle(p.subtitle);
      setPolicyLastUpdated(p.lastUpdated);
      setPolicyContent(p.content);
      setPolicyStyle(p.style || {});
    }
  }, [selectedPolicyKey, legalPolicies]);

  const sortedSections = useMemo(
    () => [...cmsSections].sort((a, b) => a.order - b.order),
    [cmsSections]
  );

  const isSectionCustomStyled = (sec: HomepageSection) => {
    const s = sec.style || {};
    return Boolean(
      (s.titleFont && s.titleFont !== 'sans') ||
        (s.bodyFont && s.bodyFont !== 'sans') ||
        s.highlightColor ||
        s.textAlign ||
        s.titleScale ||
        hasRichCmsFormatting(sec.title) ||
        hasRichCmsFormatting(sec.subtitle || '') ||
        hasRichCmsFormatting(sec.content)
    );
  };

  const filteredSections = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    return sortedSections.filter((sec) => {
      if (sectionFilter === 'enabled' && !sec.enabled) return false;
      if (sectionFilter === 'hidden' && sec.enabled) return false;
      if (sectionFilter === 'styled' && !isSectionCustomStyled(sec)) return false;

      if (!q) return true;
      const meta = SECTION_LABELS[sec.id];
      return (
        sec.id.toLowerCase().includes(q) ||
        stripCmsFormatting(sec.title).toLowerCase().includes(q) ||
        stripCmsFormatting(sec.subtitle || '').toLowerCase().includes(q) ||
        stripCmsFormatting(sec.content).toLowerCase().includes(q) ||
        (meta?.badge.toLowerCase().includes(q) ?? false)
      );
    });
  }, [sortedSections, sectionSearch, sectionFilter]);

  const enabledCount = sortedSections.filter((s) => s.enabled).length;
  const styledCount = sortedSections.filter(isSectionCustomStyled).length;

  const handleOpenEdit = (sec: HomepageSection) => {
    setEditingSection(sec);
    setTitle(sec.title);
    setSubtitle(sec.subtitle || '');
    setContent(sec.content);
    setImageUrl(sec.imageUrl || '');
    setButtonText(sec.buttonText || '');
    setButtonLink(sec.buttonLink || '');
    setSectionStyle(sec.style ? { ...sec.style } : {});
    setUploadError('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    setUploadError('');

    try {
      const res = await uploadImageToCloudinary(file, 'guitart_academy/cms');
      if (res.url) {
        setImageUrl(res.url);
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload section image to Cloudinary.');
    } finally {
      setIsUploadingImage(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveImage = async () => {
    if (!imageUrl) return;

    setIsDeletingImage(true);
    setUploadError('');

    try {
      if (isCloudinaryUrl(imageUrl)) {
        await deleteImageFromCloudinary(imageUrl);
      }
      setImageUrl('');
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to delete section image from Cloudinary.');
    } finally {
      setIsDeletingImage(false);
    }
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;

    setIsSavingSection(true);
    try {
      const res = await updateCmsSection(editingSection.id, {
        title,
        subtitle,
        content,
        imageUrl,
        buttonText,
        buttonLink,
        style: sectionStyle,
      });

      if (res.success) {
        setEditingSection(null);
      }
    } finally {
      setIsSavingSection(false);
    }
  };

  const handleToggleSection = async (id: string) => {
    setBusySectionId(id);
    try {
      await toggleCmsSection(id);
    } finally {
      setBusySectionId(null);
    }
  };

  const handleMoveSection = async (id: string, dir: 'up' | 'down') => {
    setBusySectionId(id);
    try {
      await moveCmsSection(id, dir);
    } finally {
      setBusySectionId(null);
    }
  };

  const handleResetSection = async (sec: HomepageSection) => {
    if (
      !confirm(
        `Reset "${stripCmsFormatting(sec.title)}" (${sec.id}) back to its default copy and typography?`
      )
    ) {
      return;
    }
    setBusySectionId(sec.id);
    try {
      const res = await resetCmsSection(sec.id);
      if (res.success && editingSection?.id === sec.id) {
        setEditingSection(null);
      }
    } finally {
      setBusySectionId(null);
    }
  };

  const handleDropOnSection = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const ids = sortedSections.map((s) => s.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx < 0 || toIdx < 0) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const nextIds = [...ids];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);

    setDraggedId(null);
    setDragOverId(null);
    setBusySectionId(moved);
    try {
      await reorderCmsSections(nextIds);
    } finally {
      setBusySectionId(null);
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPolicy(true);
    try {
      await updateLegalPolicy(selectedPolicyKey, {
        title: policyTitle,
        subtitle: policySubtitle,
        lastUpdated: policyLastUpdated,
        content: policyContent,
        style: policyStyle,
      });
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const policyPublicUrls: { [key in keyof LegalPolicies]: string } = {
    privacyPolicy: '/privacy-policy',
    termsOfService: '/terms-of-service',
    bkashFaq: '/bkash-faq',
  };

  const canDragReorder = sectionSearch.trim() === '' && sectionFilter === 'all';

  return (
    <div className="space-y-8 font-sans pb-16">
      <DashboardHeader
        title="Content Management Studio (CMS)"
        subtitle="Futuristic rich-text editor, custom typography engine, & real-time MongoDB sync across every public page."
      />

      <div className="px-6 space-y-6 max-w-7xl mx-auto">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-zinc-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('homepage')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'homepage'
                ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-950/40'
                : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Homepage Studio ({sortedSections.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'reviews'
                ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-950/40'
                : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Student Reviews ({reviews?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('policies')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'policies'
                ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-950/40'
                : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Legal Policies & FAQ Studio</span>
          </button>
        </div>

        {/* TAB 1: Homepage CMS Studio */}
        {activeTab === 'homepage' && (
          <div className="space-y-6 animate-fade-in">
            {/* Feature Callout Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-zinc-900/90 to-sky-500/10 border border-amber-500/30 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 text-amber-200">
                <Wand2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                <p className="leading-relaxed">
                  <strong className="text-amber-300">All 9 Landing Modules Connected:</strong> Drag cards to reorder atomically, or click <strong className="text-white">Customize</strong> to style text with <strong className="text-white">Bold</strong>, <em className="text-white">Italic</em>, <span className="px-1 rounded bg-amber-400/20 text-amber-200 border border-amber-400/30">Highlights</span>, &amp; custom <span className="cms-font-editorial text-sky-300 font-bold">Google Fonts</span> with instant live preview.
                </p>
              </div>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={sectionSearch}
                  onChange={(e) => setSectionSearch(e.target.value)}
                  placeholder="Search modules by title, copy, or section key..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                {(
                  [
                    { key: 'all', label: `All (${sortedSections.length})` },
                    { key: 'enabled', label: `Live (${enabledCount})` },
                    { key: 'hidden', label: `Hidden (${sortedSections.length - enabledCount})` },
                    { key: 'styled', label: `Styled (${styledCount})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSectionFilter(item.key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      sectionFilter === item.key
                        ? 'bg-amber-500 text-zinc-950'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sections List */}
            <div className="p-5 sm:p-6 rounded-3xl bg-zinc-900/90 border border-zinc-800 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  <span>Homepage Module Stack ({filteredSections.length})</span>
                </h3>
                <span className="text-[11px] font-mono text-zinc-500">
                  {canDragReorder
                    ? 'Tip: Drag the grip handle or use arrows to reorder'
                    : 'Clear search/filter to enable drag-and-drop'}
                </span>
              </div>

              {filteredSections.length === 0 ? (
                <div className="p-10 rounded-2xl bg-zinc-950/60 border border-zinc-800 text-center text-xs text-zinc-400">
                  No homepage sections match your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSections.map((sec) => {
                    const globalIdx = sortedSections.findIndex((s) => s.id === sec.id);
                    const meta = SECTION_LABELS[sec.id] || {
                      badge: sec.id,
                      hint: 'Landing module',
                    };
                    const isBusy = busySectionId === sec.id;
                    const titleFontMeta = sec.style?.titleFont
                      ? CMS_FONT_MAP[sec.style.titleFont]
                      : null;
                    const hlMeta = sec.style?.highlightColor
                      ? CMS_HIGHLIGHT_MAP[sec.style.highlightColor]
                      : null;
                    const formatted =
                      hasRichCmsFormatting(sec.title) ||
                      hasRichCmsFormatting(sec.subtitle || '') ||
                      hasRichCmsFormatting(sec.content);

                    return (
                      <div
                        key={sec.id}
                        draggable={canDragReorder}
                        onDragStart={() => canDragReorder && setDraggedId(sec.id)}
                        onDragOver={(e) => {
                          if (!canDragReorder) return;
                          e.preventDefault();
                          if (dragOverId !== sec.id) setDragOverId(sec.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverId === sec.id) setDragOverId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropOnSection(sec.id);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverId(null);
                        }}
                        className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                          dragOverId === sec.id && draggedId !== sec.id
                            ? 'border-amber-400 bg-amber-500/10 scale-[1.005]'
                            : sec.enabled
                            ? 'bg-zinc-950/85 border-zinc-800 hover:border-amber-500/40'
                            : 'bg-zinc-950/35 border-zinc-900 opacity-65'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          {/* Drag Handle & Order Arrows */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {canDragReorder && (
                              <div
                                className="p-1.5 rounded-lg text-zinc-600 hover:text-amber-400 cursor-grab active:cursor-grabbing"
                                title="Drag to reorder"
                              >
                                <GripVertical className="w-4 h-4" />
                              </div>
                            )}

                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveSection(sec.id, 'up')}
                                disabled={globalIdx <= 0 || isBusy}
                                className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 disabled:opacity-30 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveSection(sec.id, 'down')}
                                disabled={globalIdx >= sortedSections.length - 1 || isBusy}
                                className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 disabled:opacity-30 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center font-mono text-xs font-black text-amber-400 shrink-0">
                            #{sec.order}
                          </div>

                          {/* Optional Media Thumb */}
                          {sec.imageUrl && (
                            <img
                              src={sec.imageUrl}
                              alt={stripCmsFormatting(sec.title)}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-xl object-cover border border-zinc-800 shrink-0 hidden sm:block"
                            />
                          )}

                          {/* Live Copy Preview & Style Badges */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[10px] font-mono font-bold text-amber-300 uppercase">
                                {meta.badge}
                              </span>
                              {titleFontMeta && titleFontMeta.key !== 'sans' && (
                                <span
                                  className={`px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/30 text-[10px] text-sky-300 ${titleFontMeta.className}`}
                                >
                                  {titleFontMeta.label}
                                </span>
                              )}
                              {hlMeta && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                                  <span className={`w-2 h-2 rounded-full ${hlMeta.swatchClass}`} />
                                  <span>{hlMeta.label}</span>
                                </span>
                              )}
                              {formatted && (
                                <span className="px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/30 text-[10px] font-mono text-violet-300">
                                  Rich Text
                                </span>
                              )}
                            </div>

                            <h4
                              className={`text-sm font-bold text-white leading-snug ${
                                titleFontMeta?.className || ''
                              }`}
                            >
                              <RichCmsText
                                text={sec.title}
                                defaultHighlight={sec.style?.highlightColor || 'amber'}
                                replaceAdminName={adminName}
                              />
                            </h4>

                            {sec.subtitle && (
                              <p className="text-xs text-zinc-400 line-clamp-1">
                                <RichCmsText
                                  text={sec.subtitle}
                                  defaultHighlight={sec.style?.highlightColor || 'amber'}
                                  replaceAdminName={adminName}
                                />
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleSection(sec.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                              sec.enabled
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25'
                                : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:text-zinc-200'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : sec.enabled ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                            <span>{sec.enabled ? 'Live' : 'Hidden'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResetSection(sec)}
                            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-rose-300 transition cursor-pointer disabled:opacity-50"
                            title="Restore Section Default"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(sec)}
                            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs transition flex items-center gap-1.5 shadow-md shadow-amber-950/40 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Customize</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Student Reviews Management */}
        {activeTab === 'reviews' && (
          <div className="space-y-6 animate-fade-in">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                <p className="leading-relaxed">
                  <span className="font-bold">Student Reviews Showcase:</span> All student feedback and star ratings submitted from the student portal appear live in the landing page marquee.
                </p>
              </div>
              <div className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 font-mono font-bold text-xs shrink-0">
                {reviews?.length || 0} Total Reviews
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="p-10 rounded-3xl bg-zinc-900 border border-zinc-800 text-center text-xs text-zinc-400">
                No student reviews have been submitted yet. Approved student reviews will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between space-y-4 shadow-xl relative"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-amber-400">
                          {[...Array(rev.rating || 5)].map((_, i) => (
                            <Star key={i} className="w-4 h-4 fill-current" />
                          ))}
                          <span className="text-xs font-mono font-bold text-zinc-400 ml-1.5">
                            {rev.rating}.0 / 5.0
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              confirm(
                                `Are you sure you want to delete the review by "${rev.name}"?`
                              )
                            ) {
                              deleteReview(rev.id);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition cursor-pointer"
                          title="Delete Review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-zinc-300 italic leading-relaxed">
                        &quot;{rev.comment}&quot;
                      </p>
                    </div>

                    <div className="flex items-center gap-3 pt-3 border-t border-zinc-800">
                      <UserAvatar
                        src={rev.avatar}
                        name={rev.name}
                        className="w-10 h-10 rounded-full border border-amber-500/40 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-white flex items-center gap-1 truncate">
                          {rev.name} <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        </h4>
                        <p className="text-[11px] text-amber-400 font-mono truncate">{rev.level}</p>
                        <p className="text-[10px] text-zinc-500 font-mono truncate">
                          {rev.studentEmail}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Legal Policies & FAQ Studio */}
        {activeTab === 'policies' && (
          <div className="space-y-6 animate-fade-in">
            {/* Policy Selector Sub-tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPolicyKey('privacyPolicy')}
                  className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                    selectedPolicyKey === 'privacyPolicy'
                      ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-950/40'
                      : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Privacy Policy</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPolicyKey('termsOfService')}
                  className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                    selectedPolicyKey === 'termsOfService'
                      ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-950/40'
                      : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                  <span>Terms of Service</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPolicyKey('bkashFaq')}
                  className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                    selectedPolicyKey === 'bkashFaq'
                      ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-950/40'
                      : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>bKash Payment FAQ</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPolicyPreview((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                    showPolicyPreview
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span>{showPolicyPreview ? 'Split Preview On' : 'Show Live Preview'}</span>
                </button>

                <Link
                  href={policyPublicUrls[selectedPolicyKey]}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:underline font-bold"
                >
                  <span>Live Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Policy Editor + Split Live Preview */}
            <form onSubmit={handleSavePolicy} className="space-y-6">
              <div
                className={`grid grid-cols-1 ${
                  showPolicyPreview ? 'xl:grid-cols-12' : ''
                } gap-6 items-start`}
              >
                {/* Left: Policy Editor */}
                <div
                  className={`${
                    showPolicyPreview ? 'xl:col-span-7' : ''
                  } p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-5 shadow-xl`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2 font-mono">
                        <FileText className="w-4 h-4 text-amber-400" />
                        <span>Editing: {stripCmsFormatting(policyTitle || currentPolicy.title)}</span>
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Supports Bold, Italic, Underline, Highlights, Fonts, ### Headings, &amp; Lists.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingPolicy}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs transition flex items-center gap-2 shadow-lg shadow-amber-950/40 cursor-pointer disabled:opacity-60"
                    >
                      {isSavingPolicy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>{isSavingPolicy ? 'Syncing...' : 'Save & Publish'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CmsRichEditor
                      label="Page Main Title"
                      value={policyTitle}
                      onChange={setPolicyTitle}
                      required
                      defaultHighlight={policyStyle.highlightColor || 'amber'}
                      previewFont={policyStyle.titleFont || 'mono'}
                      adminName={adminName}
                    />

                    <div className="space-y-2">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 block">
                        Last Updated Display
                      </label>
                      <input
                        type="text"
                        value={policyLastUpdated}
                        onChange={(e) => setPolicyLastUpdated(e.target.value)}
                        placeholder="e.g. March 2026"
                        className="w-full px-4 py-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <CmsRichEditor
                    label="Page Subtitle / Overview"
                    value={policySubtitle}
                    onChange={setPolicySubtitle}
                    defaultHighlight={policyStyle.highlightColor || 'amber'}
                    previewFont={policyStyle.bodyFont || 'sans'}
                    adminName={adminName}
                  />

                  <CmsRichEditor
                    label="Policy Body Content"
                    value={policyContent}
                    onChange={setPolicyContent}
                    multiline
                    rows={14}
                    required
                    enableBlockTools
                    defaultHighlight={policyStyle.highlightColor || 'amber'}
                    previewFont={policyStyle.bodyFont || 'sans'}
                    adminName={adminName}
                    helperText="Use ### for sections, - for bullets, toolbar for styles"
                  />

                  <CmsTypographyPanel
                    style={policyStyle}
                    onChange={setPolicyStyle}
                    showLayoutControls={false}
                  />

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingPolicy}
                      className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs transition flex items-center gap-2 shadow-lg shadow-amber-950/40 cursor-pointer disabled:opacity-60"
                    >
                      {isSavingPolicy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>{isSavingPolicy ? 'Syncing to MongoDB...' : 'Save & Publish Policy'}</span>
                    </button>
                  </div>
                </div>

                {/* Right: Live Policy Preview */}
                {showPolicyPreview && (
                  <div className="xl:col-span-5 space-y-4 xl:sticky xl:top-6">
                    <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl space-y-5 max-h-[82vh] overflow-y-auto">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span>Live Public Policy Preview</span>
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {policyPublicUrls[selectedPolicyKey]}
                        </span>
                      </div>

                      <div className="space-y-2 border-b border-zinc-800/80 pb-4">
                        <h2
                          className={`text-2xl font-extrabold text-white ${
                            CMS_FONT_MAP[policyStyle.titleFont || 'mono']?.className || ''
                          }`}
                        >
                          <RichCmsText
                            text={policyTitle || 'Untitled Policy'}
                            defaultHighlight={policyStyle.highlightColor || 'amber'}
                            replaceAdminName={adminName}
                          />
                        </h2>
                        <p
                          className={`text-xs text-zinc-400 ${
                            CMS_FONT_MAP[policyStyle.bodyFont || 'sans']?.className || ''
                          }`}
                        >
                          <RichCmsText
                            text={policySubtitle}
                            defaultHighlight={policyStyle.highlightColor || 'amber'}
                            replaceAdminName={adminName}
                          />
                        </p>
                      </div>

                      <div className="space-y-4">
                        <RichCmsDocument
                          content={policyContent}
                          style={policyStyle}
                          replaceAdminName={adminName}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Split-Pane Studio Modal for Editing a Homepage CMS Section */}
      {editingSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-6xl w-full shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-zinc-950/90 border-b border-zinc-800 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <Wand2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2 truncate">
                    <span>
                      Studio Editor:{' '}
                      {SECTION_LABELS[editingSection.id]?.badge || editingSection.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-amber-400">
                      {editingSection.id}
                    </span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 truncate">
                    Customize text formatting, highlights, fonts, alignment, &amp; media with instant WYSIWYG preview.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResetSection(editingSection)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-rose-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="Reset section copy & styles to default"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset Default</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Split-Pane Body */}
            <form
              onSubmit={handleSaveSection}
              className="flex-1 overflow-y-auto p-5 sm:p-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Rich Editors + Typography + Media */}
                <div className="lg:col-span-7 space-y-5">
                  <CmsRichEditor
                    label="Section Headline / Title"
                    value={title}
                    onChange={setTitle}
                    required
                    defaultHighlight={sectionStyle.highlightColor || 'amber'}
                    previewFont={sectionStyle.titleFont || 'sans'}
                    adminName={adminName}
                    helperText="Select text + click Bold, Italic, Highlight, or Font"
                  />

                  <CmsRichEditor
                    label="Subtitle / Badge Copy"
                    value={subtitle}
                    onChange={setSubtitle}
                    defaultHighlight={sectionStyle.highlightColor || 'amber'}
                    previewFont={sectionStyle.bodyFont || 'sans'}
                    adminName={adminName}
                  />

                  <CmsRichEditor
                    label="Content Body"
                    value={content}
                    onChange={setContent}
                    multiline
                    rows={4}
                    required
                    defaultHighlight={sectionStyle.highlightColor || 'amber'}
                    previewFont={sectionStyle.bodyFont || 'sans'}
                    adminName={adminName}
                  />

                  {/* Typography & Style Controls */}
                  <CmsTypographyPanel
                    style={sectionStyle}
                    onChange={setSectionStyle}
                    showLayoutControls={true}
                  />

                  {/* CTA Button Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800">
                    <div>
                      <label className="block text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider mb-1.5">
                        Button Copy
                      </label>
                      <input
                        type="text"
                        value={buttonText}
                        onChange={(e) => setButtonText(e.target.value)}
                        placeholder="e.g. Explore Curriculum"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-white text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-zinc-400 font-mono font-bold uppercase tracking-wider mb-1.5">
                        Button Link
                      </label>
                      <input
                        type="text"
                        value={buttonLink}
                        onChange={(e) => setButtonLink(e.target.value)}
                        placeholder="#curriculum or /signup"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Section Media Upload */}
                  <div className="p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] text-zinc-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                        <span>Section Image (Cloudinary)</span>
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isUploadingImage}
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isUploadingImage ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Image</span>
                            </>
                          )}
                        </button>

                        {imageUrl && (
                          <button
                            type="button"
                            disabled={isDeletingImage || isUploadingImage}
                            onClick={handleRemoveImage}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {isDeletingImage ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            )}
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt="Section Preview"
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover border border-zinc-700 shrink-0 bg-zinc-900"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                      <input
                        type="text"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://res.cloudinary.com/..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {uploadError && (
                      <p className="text-xs text-rose-400 font-medium">{uploadError}</p>
                    )}
                  </div>
                </div>

                {/* Right Column: Sticky Live Preview */}
                <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-4">
                  <CmsSectionLivePreview
                    sectionId={editingSection.id}
                    title={title}
                    subtitle={subtitle}
                    content={content}
                    imageUrl={imageUrl}
                    buttonText={buttonText}
                    style={sectionStyle}
                    adminName={adminName}
                  />

                  <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 flex items-center justify-between gap-3">
                    <div className="text-[11px] text-zinc-400 flex items-center gap-2">
                      <Type className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Changes sync live across MongoDB &amp; all open tabs.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer Actions */}
              <div className="mt-6 pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSection}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-zinc-950 font-extrabold text-xs shadow-lg shadow-amber-950/50 transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSavingSection ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Syncing to MongoDB...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save &amp; Sync Live</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
