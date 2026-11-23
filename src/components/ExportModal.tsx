import React, { useState, useEffect, useId } from 'react';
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
  Sparkles,
  RefreshCw
} from 'lucide-react';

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
}

function generateSlugFromTitle(title?: string): string {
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
  docTitle = ''
}) => {
  // 1-Click Cloudflare Publishing State
  const [slug, setSlug] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishedLocalUrl, setPublishedLocalUrl] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isCopiedPublishedUrl, setIsCopiedPublishedUrl] = useState<boolean>(false);
  const [kakaoShareCopied, setKakaoShareCopied] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);

  // Initialize slug when opening or when docTitle changes
  useEffect(() => {
    if (isOpen) {
      if (!slug || slug === 'report-2026' || slug === 'mission-2026') {
        const initialSlug = generateSlugFromTitle(docTitle);
        setSlug(initialSlug);
      }
    }
  }, [isOpen, docTitle]);

  // ESC key to close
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

  // Handle 1-Click Publishing to /api/publish
  const handlePublish = async () => {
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
          htmlContent: htmlContent
        })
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
          url: targetUrl
        });
        return;
      } catch (_) {
        // User cancelled or share dismissed
      }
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto select-none font-sans">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[2px] shadow-[0_20px_56px_rgba(0,0,0,0.45)] overflow-hidden z-10 text-[var(--studio-ink)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)]">
              <div className="flex items-start gap-3">
                <Share2 className="w-4 h-4 text-[var(--studio-accent)] mt-1 shrink-0" strokeWidth={1.6} />
                <div>
                  <h2 className="font-serif text-[17px] sm:text-lg font-semibold tracking-[-0.015em] text-[var(--studio-ink)]">
                    슬라이드 내보내기 및 웹 공유
                  </h2>
                  <p className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5 font-normal">
                    고유 웹 링크 생성 및 오프라인 독립 파일 추출
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto custom-scrollbar">

              {/* HERO SECTION: 1-Click URL Publishing */}
              <div className="p-5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border-strong)] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                    <h3 className="font-serif text-sm font-semibold text-[var(--studio-ink)] tracking-tight">
                      웹 링크로 바로 공유
                    </h3>
                  </div>
                  <span className="text-[11px] text-[var(--studio-ink-muted)] font-mono uppercase tracking-wider">
                    즉시 배포
                  </span>
                </div>

                <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed font-normal">
                  별도의 파일 전송 없이 성도님들과 후원 교회에 보낼 수 있는 고유 웹 링크를 한 번에 생성합니다.
                </p>

                {!publishedUrl ? (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-bg)] overflow-hidden">
                      <div className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[var(--studio-surface)] border-b sm:border-b-0 sm:border-r border-[var(--studio-border)] text-[var(--studio-accent)] text-xs font-mono shrink-0">
                        <LinkIcon className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        <span>kwavemission.org/</span>
                      </div>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                          setSlug(val);
                          setPublishError(null);
                        }}
                        placeholder="custom-slug"
                        maxLength={40}
                        className="flex-1 px-3.5 py-2.5 bg-transparent text-xs text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none font-mono tracking-wide"
                      />
                    </div>

                    {publishError && (
                      <p className="px-3 py-2 rounded-[2px] border border-[var(--studio-accent)]/40 bg-[var(--studio-surface)] text-[11px] text-[var(--studio-accent)] font-medium leading-relaxed">
                        {publishError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={isPublishing || !slug.trim()}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-medium text-xs tracking-wide transition-opacity disabled:opacity-40 cursor-pointer"
                    >
                      {isPublishing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>웹 링크 생성 및 배포 중...</span>
                        </>
                      ) : (
                        <>
                          <LinkIcon className="w-4 h-4" />
                          <span>웹 링크 생성 및 배포</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="p-3.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--studio-accent)] flex items-center gap-1.5">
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

                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-bg)]">
                        <span className="font-mono text-xs text-[var(--studio-accent)] truncate select-all">
                          {publishedUrl}
                        </span>
                        {publishedLocalUrl && (
                          <a
                            href={publishedLocalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] shrink-0 font-sans"
                            title="브라우저에서 바로 열기"
                          >
                            <span>열기</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={handleCopyPublishedLink}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] text-xs font-medium transition-opacity cursor-pointer whitespace-nowrap ${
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
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        <span>{kakaoShareCopied ? '메시지 복사됨' : '카카오톡 공유'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        <span>QR코드 보기</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Secondary Choices: Offline Local Storage (Unified Hairline Index) */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold tracking-wider text-[var(--studio-ink-muted)] uppercase px-0.5">
                  오프라인 로컬 저장 옵션
                </div>

                <div className="rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] divide-y divide-[var(--studio-border)]">
                  {/* Option 1: Standalone HTML */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                        <span className="text-xs font-medium text-[var(--studio-ink)]">
                          단일 HTML 파일 다운로드
                        </span>
                      </div>
                      {htmlSizeKb > 0 && (
                        <span className="text-[11px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
                          {htmlSizeKb.toFixed(1)} KB
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed font-normal">
                      외부 라이브러리나 인터넷 없이 브라우저에서 영구 보존 가능한 독립 실행형 파일입니다.
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDownloadHtml();
                          onClose();
                        }}
                        className="col-span-2 flex items-center justify-center gap-2 py-2 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-medium text-xs tracking-wide transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                        <span>index.html 다운로드</span>
                      </button>

                      <button
                        type="button"
                        onClick={onCopyHtml}
                        className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer font-medium"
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
                      onClick={() => {
                        onOpenSimulator();
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-[11px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                      <span>단일 HTML 시뮬레이터로 미리보기</span>
                    </button>
                  </div>

                  {/* Option 2: 16:9 Wide PDF */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                      <span className="text-xs font-medium text-[var(--studio-ink)]">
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
                          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink)] transition-colors cursor-pointer font-medium"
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
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer font-medium ${
                          !onPrintVectorPdf ? 'col-span-2' : ''
                        }`}
                      >
                        <Download className={`w-3.5 h-3.5 text-[var(--studio-accent)] ${isExportingPdf ? 'animate-spin' : ''}`} />
                        <span>{isExportingPdf ? (pdfProgress || '생성 중...') : '발표용 PDF 추출'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Option 3: Markdown Source File */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} />
                      <span className="text-xs font-medium text-[var(--studio-ink)]">
                        마크다운 원본 대본 (.md)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onDownloadMarkdown();
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink)] transition-colors cursor-pointer font-medium"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                      <span>마크다운 대본 다운로드</span>
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>

          {/* QR Code Presentation Modal */}
          {showQrModal && (
            <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75">
              <div className="relative w-full max-w-sm bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[2px] p-6 text-center shadow-[0_20px_56px_rgba(0,0,0,0.45)] space-y-4">
                <div className="flex items-center justify-between pb-2.5 border-b border-[var(--studio-border)]">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[var(--studio-accent)]" />
                    <span className="font-serif text-sm font-semibold text-[var(--studio-ink)]">모바일 QR코드 공유</span>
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

                <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed font-sans">
                  스마트폰 카메라로 스캔하거나 주보 및 예배 스크린에 넣어 즉시 공유하세요.
                </p>

                <div className="p-4 bg-white border border-[var(--studio-border)] rounded-[2px] mx-auto w-fit">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=${encodeURIComponent(publishedUrl || `https://kwavemission.org/${slug}`)}`}
                    alt="Mission Report QR Code"
                    referrerPolicy="no-referrer"
                    className="w-44 h-44 object-contain"
                  />
                </div>

                <div className="text-[11px] font-mono text-[var(--studio-accent)] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] p-2.5 rounded-[2px] truncate">
                  {publishedUrl || `https://kwavemission.org/${slug}`}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyPublishedLink}
                    className="flex-1 py-2.5 px-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-medium text-xs transition-opacity cursor-pointer"
                  >
                    {isCopiedPublishedUrl ? '링크 복사됨' : '웹 주소 복사'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(false)}
                    className="py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-medium text-xs cursor-pointer"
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
