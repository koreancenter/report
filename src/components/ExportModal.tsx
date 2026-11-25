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
} from 'lucide-react';
import { SlideData } from '../types';
import {
  MissionSecurityConfig,
  DEFAULT_MISSION_SECURITY_CONFIG,
  runExportSecurityAudit,
  generateNeutralSlug,
  ExportPasscodeConfig,
} from '../utils/missionSecurity';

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
}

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
}) => {
  const [slug, setSlug] = useState<string>('');
  const [hasCustomizedSlug, setHasCustomizedSlug] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishedLocalUrl, setPublishedLocalUrl] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isCopiedPublishedUrl, setIsCopiedPublishedUrl] = useState<boolean>(false);
  const [kakaoShareCopied, setKakaoShareCopied] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [isScrubbingExif, setIsScrubbingExif] = useState<boolean>(false);
  const [showExportPasscode, setShowExportPasscode] = useState<boolean>(false);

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
      if (!slug || (!hasCustomizedSlug && (isSecurityEnabled || slug === 'report-2026' || slug === 'mission-2026'))) {
        const initialSlug = generateSlugFromTitle(docTitle, isSecurityEnabled);
        setSlug(initialSlug);
      }
    }
  }, [isOpen, docTitle, isSecurityEnabled, hasCustomizedSlug]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto select-none font-sans">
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
            className="relative w-full max-w-xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden z-10 text-[var(--studio-ink)] flex flex-col max-h-[90vh]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <Share2 className="w-4 h-4 text-[var(--studio-accent)] mt-1 shrink-0" strokeWidth={1.6} />
                <div>
                  <h2
                    id="export-modal-title"
                    className="font-sans text-[17px] sm:text-lg font-semibold tracking-[-0.02em] text-[var(--studio-ink)]"
                  >
                    슬라이드 내보내기 및 웹 공유
                  </h2>
                  <p className="text-xs text-[var(--studio-ink-muted)] mt-1 font-normal">
                    고유 웹 링크 생성 및 오프라인 독립 파일 추출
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

            {/* Body (Flat Hairline-Divided Editorial Sections) */}
            <div className="p-6 sm:p-7 space-y-7 overflow-y-auto custom-scrollbar">
              {/* 1. Primary: 1-Click URL Publishing */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                    <h3 className="font-sans text-sm font-semibold text-[var(--studio-ink)] tracking-[-0.015em]">
                      웹 링크로 바로 공유
                    </h3>
                  </div>
                  <span className="text-[11px] text-[var(--studio-ink-muted)] font-mono uppercase tracking-wider">
                    {isEncryptionReady ? 'AES-256-GCM 잠금 배포' : '즉시 배포'}
                  </span>
                </div>

                <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.75]">
                  별도의 파일 전송 없이 성도님들과 후원 교회에 보낼 수 있는 고유 웹 링크를 한 번에 생성합니다.
                </p>

                {!publishedUrl ? (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 overflow-hidden focus-within:border-[var(--studio-accent)] transition-colors">
                      <div className="flex items-center gap-1.5 px-3.5 py-2.5 border-b sm:border-b-0 sm:border-r border-[var(--studio-border)] text-[var(--studio-accent)] text-xs font-mono shrink-0">
                        <LinkIcon className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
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
                        className="flex-1 px-3.5 py-2.5 bg-transparent text-xs text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none font-mono tracking-wide"
                      />
                    </div>

                    {publishError && (
                      <p className="py-2 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] text-[11px] text-[var(--studio-accent)] font-medium leading-relaxed">
                        {publishError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={isPublishing || !slug.trim() || isEncryptionBlocked}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-xs tracking-wide transition-opacity disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {isPublishing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>웹 링크 생성 및 배포 중...</span>
                        </>
                      ) : (
                        <>
                          {isEncryptionReady ? <Lock className="w-4 h-4" /> : <LinkIcon className="w-4 h-4" />}
                          <span>{isEncryptionReady ? '암호화된 웹 링크 생성 및 배포' : '웹 링크 생성 및 배포'}</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--studio-accent)] flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        웹 링크 배포 완료
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPublishedUrl(null);
                          setPublishedLocalUrl(null);
                        }}
                        className="text-[11px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer flex items-center gap-1"
                        title="다른 주소로 다시 배포"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>주소 재설정</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55">
                      <span className="font-mono text-xs text-[var(--studio-accent)] truncate select-all">
                        {publishedUrl}
                      </span>
                      {publishedLocalUrl && (
                        <a
                          href={publishedLocalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] shrink-0"
                          title="브라우저에서 바로 열기"
                        >
                          <span>열기</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={handleCopyPublishedLink}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap ${
                          isCopiedPublishedUrl
                            ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                            : 'bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)]'
                        }`}
                      >
                        {isCopiedPublishedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopiedPublishedUrl ? '복사 완료' : '링크 복사'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleKakaoShare}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        <span>{kakaoShareCopied ? '메시지 복사됨' : '카카오톡 공유'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-xs font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        <span>QR코드 보기</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* 2. Security & Encryption Hairline Controls */}
              {(onToggleSecurity || (exportPasscodeConfig && onChangeExportPasscodeConfig)) && (
                <section className="pt-6 border-t border-[var(--studio-border)] space-y-5">
                  {/* Mission Security Pre-Flight Audit */}
                  {onToggleSecurity && (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {isSecurityEnabled ? (
                            <ShieldCheck className="w-4 h-4 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.8} />
                          ) : (
                            <ShieldOff className="w-4 h-4 text-[var(--studio-ink-muted)] mt-0.5 shrink-0" strokeWidth={1.6} />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--studio-ink)]">
                              {isSecurityEnabled
                                ? `출고 전 선교 보안 점검 · ${exportAudit.issueCount === 0 ? '모든 항목 안전' : `${exportAudit.issueCount}개 확인 권장`}`
                                : `출고 전 보안 점검 · 기독교 용어 ${securityMatchCount}곳 원본 상태`}
                            </div>
                            <div className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5">
                              {isSecurityEnabled
                                ? '웹 링크 · HTML · PDF 파일명과 본문, 발표자 메모까지 마스킹이 적용됩니다.'
                                : '창의적 접근 지역이나 외부 공유 시 아래 항목을 점검해 주세요.'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={onToggleSecurity}
                            className={`px-3 py-1.5 rounded-[2px] border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                              isSecurityEnabled
                                ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                            }`}
                          >
                            {isSecurityEnabled ? '보안 ON' : '보안 켜기'}
                          </button>
                          {onOpenSecuritySettings && (
                            <button
                              type="button"
                              onClick={onOpenSecuritySettings}
                              className="px-2.5 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors whitespace-nowrap"
                            >
                              사전 설정
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)] text-[11.5px]">
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {isSecurityEnabled || securityMatchCount === 0 ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            )}
                            <span className="text-[var(--studio-ink-secondary)] truncate">
                              본문 · 제목{exportAudit.speakerNotesWithTermsCount > 0 ? ` · 발표자 메모(${exportAudit.speakerNotesWithTermsCount}장)` : ''}:{' '}
                              <strong className="text-[var(--studio-ink)] font-medium">
                                {isSecurityEnabled
                                  ? `${securityMatchCount}곳 안전 치환 적용됨`
                                  : securityMatchCount > 0
                                  ? `민감 용어 ${securityMatchCount}곳 원문 노출`
                                  : '민감 용어 없음'}
                              </strong>
                            </span>
                          </div>
                          {!isSecurityEnabled && securityMatchCount > 0 && (
                            <button
                              type="button"
                              onClick={onToggleSecurity}
                              className="text-[11px] font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              마스킹 적용
                            </button>
                          )}
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {exportAudit.riskySlugTerms.length === 0 ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            )}
                            <span className="text-[var(--studio-ink-secondary)] truncate">
                              웹 주소(Slug):{' '}
                              <strong className="text-[var(--studio-ink)] font-medium">
                                {exportAudit.riskySlugTerms.length > 0
                                  ? `민감 키워드(${exportAudit.riskySlugTerms.join(', ')}) 포함됨`
                                  : `중립 주소 사용 중 (/${slug || '...'})`}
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
                              className="text-[11px] font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              중립 주소로 변경
                            </button>
                          )}
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {exportAudit.mediaAudit.exifSafe ? (
                              <ImageIcon className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            )}
                            <span className="text-[var(--studio-ink-secondary)] truncate">
                              사진 EXIF 위치·기기 정보:{' '}
                              <strong className="text-[var(--studio-ink)] font-medium">
                                {exportAudit.mediaAudit.totalImages === 0
                                  ? '첨부 이미지 없음'
                                  : exportAudit.mediaAudit.rawDataImageCount > 0
                                  ? `미변환 이미지 ${exportAudit.mediaAudit.rawDataImageCount}장 EXIF 제거 필요`
                                  : exportAudit.mediaAudit.safeWebpOrCanvasCount > 0
                                  ? `로컬 사진 ${exportAudit.mediaAudit.safeWebpOrCanvasCount}장 위치정보 자동 제거 완료`
                                  : `외부 이미지 ${exportAudit.mediaAudit.externalImageCount}장 사용 중`}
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
                              className="text-[11px] font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-50"
                            >
                              {isScrubbingExif ? '제거 중...' : 'EXIF 즉시 제거'}
                            </button>
                          )}
                        </div>

                        {isSecurityEnabled && onChangeSecurityConfig && (
                          <div className="py-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {securityConfig.preventSearchIndexing ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                              )}
                              <span className="text-[var(--studio-ink-secondary)] truncate">
                                검색엔진 크롤러 차단 (noindex):{' '}
                                <strong className="text-[var(--studio-ink)] font-medium">
                                  {securityConfig.preventSearchIndexing ? '적용됨 (검색 노출 방지)' : '꺼짐'}
                                </strong>
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onChangeSecurityConfig({
                                  ...securityConfig,
                                  preventSearchIndexing: !securityConfig.preventSearchIndexing,
                                })
                              }
                              className="text-[11px] font-semibold text-[var(--studio-accent)] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              {securityConfig.preventSearchIndexing ? '해제' : '차단 켜기'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Zero-Knowledge AES-256-GCM Export Passcode Lock */}
                  {exportPasscodeConfig && onChangeExportPasscodeConfig && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {passcodeEnabled ? (
                            <Lock className="w-4 h-4 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.8} />
                          ) : (
                            <Unlock className="w-4 h-4 text-[var(--studio-ink-muted)] mt-0.5 shrink-0" strokeWidth={1.6} />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--studio-ink)] flex flex-wrap items-center gap-1.5">
                              <span>열람 비밀번호 잠금 (AES-256-GCM 암호화)</span>
                              {isEncryptionReady && (
                                <span className="text-[10.5px] font-mono text-[var(--studio-accent)] font-semibold">
                                  · 암호화 준비 완료
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5 leading-relaxed">
                              웹 링크와 HTML 파일 전체를 암호화하여, 소스 보기를 해도 원문과 사진이 노출되지 않습니다.
                            </p>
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
                          className={`px-3 py-1.5 rounded-[2px] border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                            passcodeEnabled
                              ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                              : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                          }`}
                        >
                          {passcodeEnabled ? '잠금 ON' : '잠금 켜기'}
                        </button>
                      </div>

                      {passcodeEnabled && (
                        <div className="pt-3 border-t border-[var(--studio-border)] space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-[var(--studio-ink-secondary)]">
                                열람 비밀번호 (4자 이상)
                              </label>
                              <div className="flex items-center rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 overflow-hidden focus-within:border-[var(--studio-accent)]">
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
                                  placeholder="예: mekong2026"
                                  autoComplete="new-password"
                                  className="flex-1 min-w-0 px-3 py-2 bg-transparent text-xs text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowExportPasscode((prev) => !prev)}
                                  className="px-2.5 py-2 border-l border-[var(--studio-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer"
                                  aria-label={showExportPasscode ? '비밀번호 숨기기' : '비밀번호 보기'}
                                >
                                  {showExportPasscode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-[var(--studio-ink-secondary)]">
                                비밀번호 힌트 (선택)
                              </label>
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
                                placeholder="예: 파송교회 전화번호 뒤 4자리"
                                maxLength={60}
                                className="w-full px-3 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 text-xs text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)]"
                              />
                            </div>
                          </div>

                          <div className="text-[11px]">
                            {!isPasscodeValid ? (
                              <span className="text-[var(--studio-accent)] font-medium">
                                비밀번호를 4자 이상 입력하면 암호화 배포가 활성화됩니다.
                              </span>
                            ) : isEncryptingHtml ? (
                              <span className="text-[var(--studio-ink-secondary)] flex items-center gap-1.5">
                                <Loader2 className="w-3 h-3 animate-spin text-[var(--studio-accent)]" />
                                <span>브라우저에서 AES-256-GCM 암호문 생성 중...</span>
                              </span>
                            ) : (
                              <span className="text-[var(--studio-ink-muted)]">
                                입력한 비밀번호는 브라우저에 저장되지 않으며 복호화 시에만 사용됩니다.
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* 3. Offline Local Storage Options */}
              <section className="pt-6 border-t border-[var(--studio-border)] space-y-4">
                <div className="text-[11px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] uppercase">
                  오프라인 로컬 저장 옵션
                </div>

                <div className="divide-y divide-[var(--studio-border)] border-t border-b border-[var(--studio-border)]">
                  {/* Option 1: Standalone HTML */}
                  <div className="py-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                        <span className="text-xs font-semibold text-[var(--studio-ink)]">
                          단일 HTML 파일 다운로드
                        </span>
                      </div>
                      {htmlSizeKb > 0 && (
                        <span className="text-[11px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
                          {htmlSizeKb.toFixed(1)} KB
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed">
                      외부 라이브러리나 인터넷 없이 브라우저에서 영구 보존 가능한 독립 실행형 파일입니다.
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={isEncryptionBlocked}
                        onClick={() => {
                          onDownloadHtml();
                          onClose();
                        }}
                        className="col-span-2 flex items-center justify-center gap-2 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-medium text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isEncryptionReady ? (
                          <Lock className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        )}
                        <span>{isEncryptionReady ? '암호화 HTML 다운로드' : 'index.html 다운로드'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isEncryptionBlocked}
                        onClick={onCopyHtml}
                        className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer font-medium disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isCopiedHtml ? (
                          <Check className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
                        )}
                        <span className={isCopiedHtml ? 'text-[var(--studio-accent)]' : ''}>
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
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[11px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Eye className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                      <span>
                        {isEncryptionReady
                          ? '암호화된 HTML 복호화 시뮬레이터 테스트'
                          : '단일 HTML 시뮬레이터로 미리보기'}
                      </span>
                    </button>
                  </div>

                  {/* Option 2: 16:9 Wide PDF */}
                  <div className="py-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                      <span className="text-xs font-semibold text-[var(--studio-ink)]">
                        16:9 와이드 PDF 문서
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {onPrintVectorPdf && (
                        <button
                          type="button"
                          onClick={() => {
                            onPrintVectorPdf();
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink)] transition-colors cursor-pointer font-medium whitespace-nowrap"
                          title="브라우저 네이티브 무손실 벡터 인쇄"
                        >
                          <Printer className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                          <span>무손실 벡터 인쇄</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onExportPdf}
                        disabled={isExportingPdf}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer font-medium whitespace-nowrap ${
                          !onPrintVectorPdf ? 'col-span-2' : ''
                        }`}
                      >
                        <Download className={`w-3.5 h-3.5 text-[var(--studio-accent)] ${isExportingPdf ? 'animate-spin' : ''}`} />
                        <span>{isExportingPdf ? (pdfProgress || '생성 중...') : '발표용 PDF 추출'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Option 3: Markdown Source File */}
                  <div className="py-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                      <span className="text-xs font-semibold text-[var(--studio-ink)]">
                        마크다운 원본 대본 (.md)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onDownloadMarkdown();
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink)] transition-colors cursor-pointer font-medium"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                      <span>마크다운 대본 다운로드</span>
                    </button>
                  </div>
                </div>
              </section>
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
                    <span className="font-sans text-sm font-semibold tracking-[-0.015em] text-[var(--studio-ink)]">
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

                <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed">
                  스마트폰 카메라로 스캔하거나 주보 및 예배 스크린에 넣어 즉시 공유하세요.
                </p>

                <div className="p-3 bg-white border border-[var(--studio-border)] rounded-[2px] mx-auto w-fit">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=${encodeURIComponent(publishedUrl || `https://kwavemission.org/${slug}`)}`}
                    alt="Mission Report QR Code"
                    referrerPolicy="no-referrer"
                    className="w-44 h-44 object-contain"
                  />
                </div>

                <div className="text-[11px] font-mono text-[var(--studio-accent)] border-t border-b border-[var(--studio-border)] py-2.5 truncate">
                  {publishedUrl || `https://kwavemission.org/${slug}`}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyPublishedLink}
                    className="flex-1 py-2.5 px-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-xs transition-opacity cursor-pointer"
                  >
                    {isCopiedPublishedUrl ? '링크 복사됨' : '웹 주소 복사'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(false)}
                    className="py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-medium text-xs cursor-pointer"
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
