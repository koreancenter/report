import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Download,
  Copy,
  Check,
  Eye,
  FileText,
  Printer,
  Share2,
  FileCode,
  FileSpreadsheet,
  Globe,
  Link as LinkIcon,
  QrCode,
  MessageCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Lock,
  Unlock,
  EyeOff,
  ChevronDown,
  Smartphone,
} from 'lucide-react';
import { ExporterConfig, SlideData, SlideMasterConfig, SlideTheme } from '../types';
import {
  MissionSecurityConfig,
  DEFAULT_MISSION_SECURITY_CONFIG,
  runExportSecurityAudit,
  generateNeutralSlug,
  ExportPasscodeConfig,
} from '../utils/missionSecurity';
import { KakaoMobileSharePanel } from './KakaoMobileSharePanel';
import { SLIDE_THEMES } from '../data/slideThemes';

export interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownloadHtml: () => void;
  onCopyHtml: () => void;
  isCopiedHtml: boolean;
  onOpenSimulator: () => void;
  onExportPdf: () => void;
  isExportingPdf: boolean;
  pdfProgress?: string;
  onExportPngZip?: () => void;
  isExportingPng?: boolean;
  pngProgress?: string;
  onExportPptx?: () => void;
  isExportingPptx?: boolean;
  pptxProgress?: string;
  onPrintVectorPdf?: () => void;
  onDownloadMarkdown: () => void;
  htmlSizeKb?: number;
  htmlContent?: string;
  docTitle?: string;
  slides?: SlideData[];
  securityConfig?: MissionSecurityConfig;
  onChangeSecurityConfig?: (next: MissionSecurityConfig) => void;
  isSecurityEnabled?: boolean;
  securityMatchCount?: number;
  onToggleSecurity?: () => void;
  onOpenSecuritySettings?: () => void;
  onScrubEmbeddedExif?: () => Promise<number>;
  exportPasscodeConfig?: ExportPasscodeConfig;
  onChangeExportPasscodeConfig?: (next: ExportPasscodeConfig) => void;
  isEncryptingHtml?: boolean;
  initialStudioTab?: 'standard' | 'kakao';
  currentTheme?: SlideTheme;
  exportConfig?: ExporterConfig;
  masterConfig?: SlideMasterConfig;
  fontSetId?: string;
  activeAccentHex?: string;
  onToast?: (type: 'success' | 'error' | 'info', msg: string, title?: string) => void;
}

type MobileSectionTab = 'web' | 'offline';
type ExportStudioTab = 'standard' | 'kakao';

function generateSlugFromTitle(title?: string, preferNeutral = false): string {
  if (preferNeutral) {
    return generateNeutralSlug(title);
  }
  if (!title) return `mission-${new Date().getFullYear()}`;

  const clean = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-');

  if (clean && /^[a-z0-9-]{3,40}$/.test(clean)) {
    return clean;
  }

  const yearMatch = title.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? yearMatch[0] : new Date().getFullYear().toString();

  if (title.includes('메콩') || title.includes('mekong')) {
    return `mekong-${year}`;
  }
  if (title.includes('선교') || title.includes('mission')) {
    return `mission-${year}`;
  }
  if (title.includes('태국') || title.includes('thailand')) {
    return `thailand-${year}`;
  }
  return `report-${year}`;
}

export const ExportModal: React.FC<ExportModalProps> = React.memo(({
  isOpen,
  onClose,
  onDownloadHtml,
  onCopyHtml,
  isCopiedHtml,
  onOpenSimulator,
  onExportPdf,
  isExportingPdf,
  pdfProgress = '',
  onExportPngZip,
  isExportingPng = false,
  pngProgress = '',
  onExportPptx,
  isExportingPptx = false,
  pptxProgress = '',
  onPrintVectorPdf,
  onDownloadMarkdown,
  htmlSizeKb = 0,
  htmlContent = '',
  docTitle = '',
  slides = [],
  securityConfig = DEFAULT_MISSION_SECURITY_CONFIG,
  onChangeSecurityConfig,
  isSecurityEnabled = false,
  securityMatchCount = 0,
  onToggleSecurity,
  onOpenSecuritySettings,
  onScrubEmbeddedExif,
  exportPasscodeConfig,
  onChangeExportPasscodeConfig,
  isEncryptingHtml = false,
  initialStudioTab = 'standard',
  currentTheme,
  exportConfig,
  masterConfig,
  fontSetId,
  activeAccentHex,
  onToast,
}) => {
  const [studioTab, setStudioTab] = useState<ExportStudioTab>(initialStudioTab);
  const [mobileTab, setMobileTab] = useState<MobileSectionTab>('web');
  const [slug, setSlug] = useState<string>('');
  const [hasCustomizedSlug, setHasCustomizedSlug] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishedLocalUrl, setPublishedLocalUrl] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isCopiedPublishedUrl, setIsCopiedPublishedUrl] = useState<boolean>(false);
  const [kakaoShareCopied, setKakaoShareCopied] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [qrUrlOverride, setQrUrlOverride] = useState<string | null>(null);
  const [isScrubbingExif, setIsScrubbingExif] = useState<boolean>(false);
  const [showExportPasscode, setShowExportPasscode] = useState<boolean>(false);
  const [isAuditExpanded, setIsAuditExpanded] = useState<boolean>(false);

  const resolvedTheme = currentTheme || SLIDE_THEMES[exportConfig?.themeId || 'sejong-editorial'] || SLIDE_THEMES['sejong-editorial'];
  const resolvedExportConfig: ExporterConfig = exportConfig || {
    themeId: resolvedTheme.id,
    transition: 'fade',
    includeNavigation: true,
    slideIndicator: true,
  };

  const passcodeEnabled = Boolean(exportPasscodeConfig?.enabled);
  const cleanPasscode = (exportPasscodeConfig?.passcode || '').trim();
  const isPasscodeValid = cleanPasscode.length >= 4;
  const isEncryptionBlocked = passcodeEnabled && (!isPasscodeValid || isEncryptingHtml);
  const isEncryptionReady = passcodeEnabled && isPasscodeValid && !isEncryptingHtml;

  const exportAudit = React.useMemo(
    () => runExportSecurityAudit(slides, docTitle, slug, securityConfig),
    [slides, docTitle, slug, securityConfig]
  );

  useEffect(() => {
    if (isOpen) {
      setStudioTab(initialStudioTab);
      if (!slug || (!hasCustomizedSlug && (isSecurityEnabled || slug === 'report-2026' || slug === 'mission-2026'))) {
        const initialSlug = generateSlugFromTitle(docTitle, isSecurityEnabled);
        setSlug(initialSlug);
      }
      setIsAuditExpanded(false);
    }
  }, [isOpen, initialStudioTab, docTitle, isSecurityEnabled, hasCustomizedSlug, slug]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showQrModal) {
          setShowQrModal(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showQrModal, onClose]);

  const handlePublish = async () => {
    if (isEncryptionBlocked) {
      setPublishError(
        !isPasscodeValid
          ? '열람 비밀번호 잠금이 켜져 있습니다. 비밀번호를 4자 이상 입력해 주세요.'
          : 'AES-256-GCM 암호화를 완료하는 중입니다. 잠시 후 다시 시도해 주세요.'
      );
      return;
    }

    const cleanSlug = slug.trim().toLowerCase();
    const slugRegex = /^[a-zA-Z0-9-]{3,40}$/;

    if (!cleanSlug || !slugRegex.test(cleanSlug)) {
      setPublishError('슬러그는 3자 이상 40자 이하의 영문, 숫자, 하이픈(-)만 가능합니다.');
      return;
    }

    setIsPublishing(true);
    setPublishError(null);

    try {
      const response = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: cleanSlug,
          htmlContent: htmlContent,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setPublishedUrl(data.url);
        setPublishedLocalUrl(data.localUrl || `/${cleanSlug}`);
      } else {
        setPublishError(data.error || '웹 링크 생성 중 서버 오류가 발생했습니다.');
      }
    } catch (err: any) {
      console.error('Publish error:', err);
      setPublishError(err?.message || '서버 통신에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyPublishedLink = async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setIsCopiedPublishedUrl(true);
      setTimeout(() => setIsCopiedPublishedUrl(false), 2200);
    } catch (_) {}
  };

  const handleKakaoShare = async () => {
    const targetUrl = publishedUrl || `https://kwavemission.org/${slug}`;
    const titleText = docTitle || '2026 선교 사역 보고서';
    const message = `[선교 사역 보고]\n"${titleText}" 현장 사역 보고 슬라이드가 도착했습니다.\n\n웹 링크 바로가기:\n${targetUrl}\n\n(스마트폰과 PC에서 설치 없이 즉시 열람 가능합니다)`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: titleText,
          text: `[선교 사역 보고] "${titleText}" 현장 사역 보고 슬라이드입니다.`,
          url: targetUrl,
        });
        return;
      } catch (_) {}
    }

    try {
      await navigator.clipboard.writeText(message);
      setKakaoShareCopied(true);
      setTimeout(() => setKakaoShareCopied(false), 2500);
    } catch (_) {}
  };

  const securitySummaryText = isSecurityEnabled
    ? exportAudit.issueCount === 0
      ? '모든 항목 안전'
      : `확인 권장 ${exportAudit.issueCount}건`
    : securityMatchCount > 0
    ? `용어 ${securityMatchCount}곳 원본`
    : '민감 용어 없음';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 select-none font-[family-name:var(--font-editorial-sans)]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[var(--studio-backdrop)]"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.985, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-4xl h-[min(680px,90vh)] bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden z-10 text-[var(--studio-ink)] flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-8 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <Share2 className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                <div>
                  <h2
                    id="export-modal-title"
                    className="text-[18px] sm:text-[19px] font-bold tracking-[-0.02em] text-[var(--studio-ink)]"
                  >
                    슬라이드 내보내기 및 웹 공유
                  </h2>
                  <p className="text-[13px] text-[var(--studio-ink-muted)] mt-1 font-medium">
                    고유 웹 링크 배포 및 오프라인 독립 파일 추출
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 -mr-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Primary Studio Mode Switcher: Standard 16:9 vs KakaoTalk Mobile */}
            <div
              role="tablist"
              aria-label="배포 스튜디오 모드"
              className="flex items-center gap-6 px-6 sm:px-8 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)] shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={studioTab === 'standard'}
                onClick={() => setStudioTab('standard')}
                className={`py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  studioTab === 'standard'
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                    : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>가로(16:9) · 파일 추출</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={studioTab === 'kakao'}
                onClick={() => setStudioTab('kakao')}
                className={`py-2.5 text-[13.5px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  studioTab === 'kakao'
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                    : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>카카오톡 모바일 배포</span>
              </button>
            </div>

            {studioTab === 'kakao' ? (
              <KakaoMobileSharePanel
                slides={slides}
                docTitle={docTitle}
                currentTheme={resolvedTheme}
                exportConfig={resolvedExportConfig}
                masterConfig={masterConfig}
                fontSetId={fontSetId}
                activeAccentHex={activeAccentHex}
                securityConfig={securityConfig}
                exportPasscodeConfig={exportPasscodeConfig}
                onChangeExportPasscodeConfig={onChangeExportPasscodeConfig}
                slug={slug}
                onChangeSlug={(next) => {
                  setSlug(next);
                  setHasCustomizedSlug(true);
                }}
                onOpenQr={(url) => {
                  setQrUrlOverride(url);
                  setShowQrModal(true);
                }}
                onToast={onToast}
              />
            ) : (
            <>
            {/* Mobile-only Compact Switcher (Desktop shows 2-column spread simultaneously with zero scroll) */}
            <div
              role="tablist"
              aria-label="내보내기 방식"
              className="flex md:hidden items-center gap-6 px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'web'}
                onClick={() => setMobileTab('web')}
                className={`py-3 text-[14px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                  mobileTab === 'web'
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                    : 'border-transparent text-[var(--studio-ink-muted)]'
                }`}
              >
                웹 링크 공유 · 보안
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'offline'}
                onClick={() => setMobileTab('offline')}
                className={`py-3 text-[14px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                  mobileTab === 'offline'
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                    : 'border-transparent text-[var(--studio-ink-muted)]'
                }`}
              >
                오프라인 파일 추출
              </button>
            </div>

            {/* Stable Two-Column Editorial Spread Body */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 md:divide-x divide-[var(--studio-border)]">
              {/* LEFT COLUMN (6 cols): Web Link Publishing & Compact Security Controls */}
              <div
                className={`md:col-span-6 min-h-0 overflow-y-auto custom-scrollbar px-6 sm:px-8 py-6 space-y-6 ${
                  mobileTab === 'web' ? 'block' : 'hidden md:block'
                }`}
              >
                {/* 1. Web Link Publishing */}
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
                      <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                        웹 링크로 바로 공유
                      </h3>
                    </div>
                    <span className="text-[13px] font-mono font-medium tracking-wide text-[var(--studio-ink-muted)] whitespace-nowrap">
                      {isEncryptionReady ? 'AES-256-GCM 잠금' : '즉시 배포'}
                    </span>
                  </div>

                  <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.65]">
                    별도 파일 전송 없이 스마트폰·PC에서 바로 여는 고유 웹 링크를 생성합니다.
                  </p>

                  {!publishedUrl ? (
                    <div className="space-y-3">
                      <div className="flex items-center rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] overflow-hidden focus-within:border-[var(--studio-accent)] transition-colors">
                        <div className="flex items-center gap-1.5 px-3 py-2.5 border-r border-[var(--studio-border)] text-[var(--studio-accent)] text-[13px] font-mono font-medium shrink-0">
                          <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>kwavemission.org/</span>
                        </div>
                        <input
                          type="text"
                          value={slug}
                          onChange={(e) => {
                            const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                            setSlug(val);
                            setHasCustomizedSlug(true);
                            setPublishError(null);
                          }}
                          placeholder="custom-slug"
                          maxLength={40}
                          className="flex-1 min-w-0 px-3 py-2.5 bg-transparent text-[14px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none font-mono tracking-wide"
                        />
                      </div>

                      {publishError && (
                        <p className="py-2 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] text-[13px] text-[var(--studio-accent)] font-medium leading-relaxed">
                          {publishError}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={handlePublish}
                        disabled={isPublishing || !slug.trim() || isEncryptionBlocked}
                        className="w-full min-h-[42px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-[14px] tracking-wide transition-opacity disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isPublishing ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>웹 링크 생성 중...</span>
                          </>
                        ) : (
                          <>
                            {isEncryptionReady ? <Lock className="w-4 h-4" /> : <LinkIcon className="w-4 h-4" />}
                            <span>{isEncryptionReady ? '암호화된 웹 링크 생성' : '웹 링크 생성 및 배포'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold text-[var(--studio-accent)] flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          웹 링크 배포 완료
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPublishedUrl(null);
                            setPublishedLocalUrl(null);
                          }}
                          className="text-[13px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer flex items-center gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>주소 재설정</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                        <span className="font-mono text-[13px] font-medium text-[var(--studio-accent)] truncate select-all">
                          {publishedUrl}
                        </span>
                        {publishedLocalUrl && (
                          <a
                            href={publishedLocalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] shrink-0"
                          >
                            <span>열기</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={handleCopyPublishedLink}
                          className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-[2px] text-[13px] font-semibold transition-opacity cursor-pointer whitespace-nowrap ${
                            isCopiedPublishedUrl
                              ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                              : 'bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)]'
                          }`}
                        >
                          {isCopiedPublishedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{isCopiedPublishedUrl ? '복사됨' : '링크 복사'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleKakaoShare}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                          <span>{kakaoShareCopied ? '복사됨' : '카톡 공유'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowQrModal(true)}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <QrCode className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                          <span>QR코드</span>
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                {/* 2. Compact Security & AES-256-GCM Encryption Summary */}
                {(onToggleSecurity || (exportPasscodeConfig && onChangeExportPasscodeConfig)) && (
                  <section className="pt-5 border-t border-[var(--studio-border)] divide-y divide-[var(--studio-border)]">
                    {/* Row A: Pre-Publish Security Audit (Compact Row + Expandable Drawer) */}
                    {onToggleSecurity && (
                      <div className="pb-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isSecurityEnabled ? (
                              <ShieldCheck className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
                            ) : (
                              <ShieldOff className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.7} />
                            )}
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                                출고 전 보안 점검
                              </div>
                              <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] truncate mt-0.5">
                                {securitySummaryText}
                                {exportAudit.mediaAudit.rawDataImageCount > 0
                                  ? ` · EXIF ${exportAudit.mediaAudit.rawDataImageCount}장`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setIsAuditExpanded((prev) => !prev)}
                              className="px-2.5 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                              aria-expanded={isAuditExpanded}
                            >
                              <span>상세</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                  isAuditExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={onToggleSecurity}
                              className={`px-3 py-1.5 rounded-[2px] border text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                                isSecurityEnabled
                                  ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                  : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                              }`}
                            >
                              {isSecurityEnabled ? '보안 ON' : '보안 켜기'}
                            </button>
                          </div>
                        </div>

                        {isAuditExpanded && (
                          <div className="pt-2 border-t border-[var(--studio-border)] divide-y divide-[var(--studio-border)] text-[13px]">
                            <div className="py-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {isSecurityEnabled || securityMatchCount === 0 ? (
                                  <CheckCircle2 className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                )}
                                <span className="text-[var(--studio-ink-secondary)] truncate">
                                  본문 · 메모:{' '}
                                  <strong className="text-[var(--studio-ink)] font-semibold">
                                    {isSecurityEnabled
                                      ? `${securityMatchCount}곳 치환됨`
                                      : securityMatchCount > 0
                                      ? `민감 용어 ${securityMatchCount}곳`
                                      : '이상 없음'}
                                  </strong>
                                </span>
                              </div>
                              {!isSecurityEnabled && securityMatchCount > 0 && (
                                <button
                                  type="button"
                                  onClick={onToggleSecurity}
                                  className="font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0"
                                >
                                  마스킹
                                </button>
                              )}
                            </div>

                            <div className="py-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {exportAudit.riskySlugTerms.length === 0 ? (
                                  <CheckCircle2 className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                )}
                                <span className="text-[var(--studio-ink-secondary)] truncate">
                                  Slug:{' '}
                                  <strong className="text-[var(--studio-ink)] font-semibold">
                                    {exportAudit.riskySlugTerms.length > 0
                                      ? exportAudit.riskySlugTerms.join(', ')
                                      : `/${slug || '...'}`}
                                  </strong>
                                </span>
                              </div>
                              {exportAudit.riskySlugTerms.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSlug(exportAudit.recommendedNeutralSlug);
                                    setHasCustomizedSlug(true);
                                  }}
                                  className="font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0"
                                >
                                  중립 변경
                                </button>
                              )}
                            </div>

                            <div className="py-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {exportAudit.mediaAudit.exifSafe ? (
                                  <ImageIcon className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                )}
                                <span className="text-[var(--studio-ink-secondary)] truncate">
                                  사진 EXIF:{' '}
                                  <strong className="text-[var(--studio-ink)] font-semibold">
                                    {exportAudit.mediaAudit.totalImages === 0
                                      ? '이미지 없음'
                                      : exportAudit.mediaAudit.rawDataImageCount > 0
                                      ? `미제거 ${exportAudit.mediaAudit.rawDataImageCount}장`
                                      : '안전함'}
                                  </strong>
                                </span>
                              </div>
                              {exportAudit.mediaAudit.rawDataImageCount > 0 && onScrubEmbeddedExif && (
                                <button
                                  type="button"
                                  disabled={isScrubbingExif}
                                  onClick={async () => {
                                    setIsScrubbingExif(true);
                                    try {
                                      await onScrubEmbeddedExif();
                                    } finally {
                                      setIsScrubbingExif(false);
                                    }
                                  }}
                                  className="font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0 disabled:opacity-50"
                                >
                                  {isScrubbingExif ? '제거 중...' : 'EXIF 제거'}
                                </button>
                              )}
                            </div>

                            <div className="pt-2.5 flex items-center justify-between gap-2">
                              {isSecurityEnabled && onChangeSecurityConfig ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeSecurityConfig({
                                      ...securityConfig,
                                      preventSearchIndexing: !securityConfig.preventSearchIndexing,
                                    })
                                  }
                                  className="text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] font-medium cursor-pointer"
                                >
                                  검색 차단 (noindex):{' '}
                                  <strong className="text-[var(--studio-ink)] font-semibold">
                                    {securityConfig.preventSearchIndexing ? 'ON' : 'OFF'}
                                  </strong>
                                </button>
                              ) : (
                                <span className="font-medium text-[var(--studio-ink-muted)]">용어 치환 사전 관리</span>
                              )}

                              {onOpenSecuritySettings && (
                                <button
                                  type="button"
                                  onClick={onOpenSecuritySettings}
                                  className="font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0"
                                >
                                  사전 상세 설정 →
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Row B: Zero-Knowledge AES-256-GCM Export Passcode Lock */}
                    {exportPasscodeConfig && onChangeExportPasscodeConfig && (
                      <div className="pt-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {passcodeEnabled ? (
                              <Lock className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
                            ) : (
                              <Unlock className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.7} />
                            )}
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                                열람 비밀번호 잠금 (AES-256-GCM)
                              </div>
                              <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] truncate mt-0.5">
                                {isEncryptionReady
                                  ? '암호화 준비 완료 · 소스 보기로 원문 노출 차단'
                                  : passcodeEnabled
                                  ? '비밀번호를 4자 이상 입력해 주세요'
                                  : '웹 링크 및 HTML 파일 전체 암호화'}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setPublishedUrl(null);
                              setPublishedLocalUrl(null);
                              onChangeExportPasscodeConfig({
                                ...exportPasscodeConfig,
                                enabled: !passcodeEnabled,
                              });
                            }}
                            className={`px-3 py-1.5 rounded-[2px] border text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                              passcodeEnabled
                                ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                            }`}
                          >
                            {passcodeEnabled ? '잠금 ON' : '잠금 켜기'}
                          </button>
                        </div>

                        {passcodeEnabled && (
                          <div className="pt-2.5 border-t border-[var(--studio-border)] space-y-2.5">
                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="flex items-center rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] overflow-hidden focus-within:border-[var(--studio-accent)]">
                                <input
                                  type={showExportPasscode ? 'text' : 'password'}
                                  value={exportPasscodeConfig.passcode}
                                  onChange={(e) => {
                                    setPublishedUrl(null);
                                    setPublishedLocalUrl(null);
                                    setPublishError(null);
                                    onChangeExportPasscodeConfig({
                                      ...exportPasscodeConfig,
                                      passcode: e.target.value,
                                    });
                                  }}
                                  placeholder="비밀번호 (4자+)"
                                  autoComplete="new-password"
                                  aria-label="열람 비밀번호"
                                  className="flex-1 min-w-0 px-2.5 py-2 bg-transparent text-[14px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowExportPasscode((prev) => !prev)}
                                  className="px-2.5 py-2 border-l border-[var(--studio-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer"
                                  aria-label={showExportPasscode ? '비밀번호 숨기기' : '비밀번호 보기'}
                                >
                                  {showExportPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                              </div>

                              <input
                                type="text"
                                value={exportPasscodeConfig.hint}
                                onChange={(e) => {
                                  setPublishedUrl(null);
                                  setPublishedLocalUrl(null);
                                  onChangeExportPasscodeConfig({
                                    ...exportPasscodeConfig,
                                    hint: e.target.value,
                                  });
                                }}
                                placeholder="힌트 (선택)"
                                aria-label="비밀번호 힌트"
                                maxLength={60}
                                className="w-full px-2.5 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[14px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)]"
                              />
                            </div>

                            {!isPasscodeValid ? (
                              <p className="text-[13px] text-[var(--studio-accent)] font-medium">
                                비밀번호를 4자 이상 입력하면 암호화 배포가 활성화됩니다.
                              </p>
                            ) : isEncryptingHtml ? (
                              <p className="text-[13px] font-medium text-[var(--studio-ink-secondary)] flex items-center gap-1.5">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--studio-accent)]" />
                                <span>AES-256-GCM 암호문 생성 중...</span>
                              </p>
                            ) : (
                              <p className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                                비밀번호는 브라우저에 저장되지 않으며 복호화 시에만 사용됩니다.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* RIGHT COLUMN (6 cols): Offline Independent Exports (3 Clean Hairline-Divided Groups) */}
              <div
                className={`md:col-span-6 min-h-0 overflow-y-auto custom-scrollbar px-6 sm:px-8 py-6 bg-[var(--studio-surface-elevated)] ${
                  mobileTab === 'offline' ? 'block' : 'hidden md:block'
                }`}
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] uppercase">
                    오프라인 파일 추출
                  </span>
                  <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                    외부 서버 연결 불필요
                  </span>
                </div>

                <div className="divide-y divide-[var(--studio-border)] border-t border-[var(--studio-border)]">
                  {/* Group 1: Single Standalone HTML */}
                  <section className="py-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
                        <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                          단일 독립 HTML
                        </h3>
                      </div>
                      {htmlSizeKb > 0 && (
                        <span className="px-2 py-0.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[13px] font-medium text-[var(--studio-ink-muted)] font-mono tabular-nums">
                          {htmlSizeKb.toFixed(1)} KB
                        </span>
                      )}
                    </div>

                    <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.65]">
                      인터넷 없이 브라우저만으로 영구 보관 및 실행 가능한 단일 HTML 파일입니다.
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={isEncryptionBlocked}
                        onClick={() => {
                          onDownloadHtml();
                          onClose();
                        }}
                        className="col-span-2 flex items-center justify-center gap-2 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-semibold text-[14px] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isEncryptionReady ? (
                          <Lock className="w-4 h-4 text-[var(--studio-accent)]" />
                        ) : (
                          <Download className="w-4 h-4 text-[var(--studio-accent)]" />
                        )}
                        <span>{isEncryptionReady ? '암호화 HTML 다운로드' : 'index.html 다운로드'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isEncryptionBlocked}
                        onClick={onCopyHtml}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[13px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer font-medium disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isCopiedHtml ? (
                          <Check className="w-4 h-4 text-[var(--studio-accent)]" />
                        ) : (
                          <Copy className="w-4 h-4 text-[var(--studio-ink-muted)]" />
                        )}
                        <span className={isCopiedHtml ? 'text-[var(--studio-accent)] font-semibold' : ''}>
                          {isCopiedHtml ? '복사됨' : 'HTML 복사'}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isEncryptionBlocked}
                      onClick={() => {
                        onOpenSimulator();
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Eye className="w-4 h-4 text-[var(--studio-accent)]" />
                      <span>
                        {isEncryptionReady
                          ? '암호화 HTML 복호화 시뮬레이터 테스트'
                          : '단일 HTML 시뮬레이터로 미리보기'}
                      </span>
                    </button>
                  </section>

                  {/* Group 2: 16:9 Widescreen PDF, PowerPoint & PNG */}
                  <section className="py-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
                      <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                        PDF · PowerPoint · 이미지
                      </h3>
                    </div>

                    {onExportPptx && (
                      <button
                        type="button"
                        onClick={onExportPptx}
                        disabled={isExportingPptx || isExportingPdf || isExportingPng}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-accent)] hover:text-[var(--studio-accent-ink)] hover:border-[var(--studio-accent)] text-[14px] text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer font-semibold whitespace-nowrap"
                        title="PowerPoint에서 텍스트·표·발표자 노트를 바로 편집할 수 있는 .pptx 파일로 내보내기"
                      >
                        {isExportingPptx ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Download className="w-4 h-4 shrink-0" />
                        )}
                        <span className="truncate">
                          {isExportingPptx ? (pptxProgress || 'PPTX 생성 중...') : '편집 가능한 PowerPoint 내보내기 (.pptx)'}
                        </span>
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      {onPrintVectorPdf && (
                        <button
                          type="button"
                          onClick={() => {
                            onPrintVectorPdf();
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[14px] text-[var(--studio-ink)] transition-colors cursor-pointer font-medium whitespace-nowrap"
                          title="브라우저 네이티브 무손실 벡터 인쇄"
                        >
                          <Printer className="w-4 h-4 text-[var(--studio-accent)]" />
                          <span>무손실 벡터 인쇄</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onExportPdf}
                        disabled={isExportingPdf || isExportingPng || isExportingPptx}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[14px] text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer font-medium whitespace-nowrap ${
                          !onPrintVectorPdf ? 'col-span-2' : ''
                        }`}
                      >
                        <Download className={`w-4 h-4 text-[var(--studio-accent)] ${isExportingPdf ? 'animate-spin' : ''}`} />
                        <span>{isExportingPdf ? (pdfProgress || '생성 중...') : '발표용 PDF 추출'}</span>
                      </button>
                    </div>

                    {onExportPngZip && (
                      <button
                        type="button"
                        onClick={onExportPngZip}
                        disabled={isExportingPng || isExportingPdf || isExportingPptx}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[14px] text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer font-medium whitespace-nowrap"
                        title="모든 슬라이드를 고화질 16:9 PNG 파일로 묶어 ZIP으로 다운로드"
                      >
                        {isExportingPng ? (
                          <Loader2 className="w-4 h-4 text-[var(--studio-accent)] animate-spin shrink-0" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                        )}
                        <span className="truncate">
                          {isExportingPng ? (pngProgress || 'PNG 생성 중...') : '슬라이드별 PNG 일괄 다운로드 (.zip)'}
                        </span>
                      </button>
                    )}
                  </section>

                  {/* Group 3: Markdown Script */}
                  <section className="pt-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
                      <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                        마크다운 대본 (.md)
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onDownloadMarkdown();
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[14px] text-[var(--studio-ink)] transition-colors cursor-pointer font-medium"
                    >
                      <Download className="w-4 h-4 text-[var(--studio-accent)]" />
                      <span>마크다운 대본 다운로드</span>
                    </button>
                  </section>
                </div>
              </div>
            </div>
            </>
            )}

            {/* Quiet Editorial Footer */}
            <div className="px-6 sm:px-8 py-3.5 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex items-center justify-between gap-4 shrink-0">
              <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] truncate">
                모든 내보내기는 브라우저 내부에서 처리되며 외부 AI로 전송되지 않습니다.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] text-[var(--studio-ink)] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                닫기
              </button>
            </div>
          </motion.div>

          {/* QR Code Presentation Modal */}
          {showQrModal && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-[var(--studio-backdrop)]"
              onClick={() => setShowQrModal(false)}
            >
              <div
                className="relative w-full max-w-sm bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] p-6 text-center shadow-[var(--studio-canvas-shadow)] space-y-4 text-[var(--studio-ink)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-3 border-b border-[var(--studio-border)]">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[var(--studio-accent)]" />
                    <span className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                      모바일 QR코드 공유
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(false)}
                    className="p-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] cursor-pointer"
                    aria-label="닫기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-relaxed">
                  스마트폰 카메라로 스캔하거나 주보 및 예배 스크린에 넣어 즉시 공유하세요.
                </p>

                <div className="p-3 bg-[#ffffff] border border-[var(--studio-border)] rounded-[2px] mx-auto w-fit">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=${encodeURIComponent(qrUrlOverride || publishedUrl || `https://kwavemission.org/${slug}`)}`}
                    alt="Mission Report QR Code"
                    referrerPolicy="no-referrer"
                    className="w-44 h-44 object-contain"
                  />
                </div>

                <div className="text-[13px] font-medium font-mono text-[var(--studio-accent)] border-t border-b border-[var(--studio-border)] py-2.5 truncate">
                  {qrUrlOverride || publishedUrl || `https://kwavemission.org/${slug}`}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      const target = qrUrlOverride || publishedUrl || `https://kwavemission.org/${slug}`;
                      try {
                        await navigator.clipboard.writeText(target);
                        setIsCopiedPublishedUrl(true);
                        setTimeout(() => setIsCopiedPublishedUrl(false), 2000);
                      } catch (_) {}
                    }}
                    className="flex-1 py-2.5 px-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-[14px] transition-opacity cursor-pointer"
                  >
                    {isCopiedPublishedUrl ? '링크 복사됨' : '웹 주소 복사'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQrModal(false);
                      setQrUrlOverride(null);
                    }}
                    className="py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-medium text-[14px] cursor-pointer"
                  >
                    닫기
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
});
