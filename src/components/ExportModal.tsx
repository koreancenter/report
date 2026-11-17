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
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl bg-[#111114] rounded-2xl shadow-[0_32px_96px_rgba(0,0,0,0.92)] overflow-hidden z-10 text-[#F2EFE9]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-7 py-5 bg-[#151519]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1C1C22] flex items-center justify-center text-[#DFD6C7]">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-medium tracking-tight text-[#F2EFE9]">
                    슬라이드 내보내기 및 웹 공유
                  </h2>
                  <p className="text-[11px] text-[#9E9A92] mt-0.5 font-normal">
                    고유 웹 링크 생성 및 오프라인 독립 파일 추출
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1E1E24] transition-colors cursor-pointer"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-7 space-y-6 max-h-[78vh] overflow-y-auto custom-scrollbar">

              {/* HERO SECTION: 1-Click URL Publishing */}
              <div className="p-5 rounded-2xl bg-[#17171D] shadow-[0_12px_32px_rgba(0,0,0,0.45)] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-[#DFD6C7]" />
                    <h3 className="text-sm font-medium text-[#F2EFE9] tracking-tight">
                      웹 링크로 바로 공유
                    </h3>
                  </div>
                  <span className="text-[11px] text-[#9E9A92]">
                    즉시 배포
                  </span>
                </div>

                <p className="text-xs text-[#9E9A92] leading-relaxed font-normal">
                  별도의 파일 전송 없이 성도님들과 후원 교회에 보낼 수 있는 고유 웹 링크를 한 번에 생성합니다.
                </p>

                {!publishedUrl ? (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl bg-[#121215] overflow-hidden">
                      <div className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#16161B] text-[#DFD6C7] text-xs font-mono shrink-0">
                        <LinkIcon className="w-3.5 h-3.5 text-[#DFD6C7]" />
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
                        className="flex-1 px-3.5 py-2.5 bg-transparent text-xs text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none font-mono tracking-wide"
                      />
                    </div>

                    {publishError && (
                      <p className="text-[11px] text-rose-400 leading-relaxed">
                        {publishError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={isPublishing || !slug.trim()}
                      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F2EFE9] hover:bg-white text-[#09090A] font-medium text-xs tracking-wide transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {isPublishing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-[#09090A]" />
                          <span>웹 링크 생성 및 배포 중...</span>
                        </>
                      ) : (
                        <>
                          <LinkIcon className="w-4 h-4 text-[#09090A]" />
                          <span>웹 링크 생성 및 배포</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5 pt-1">
                    <div className="p-4 rounded-xl bg-[#121215] flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          웹 링크 배포 완료
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPublishedUrl(null);
                            setPublishedLocalUrl(null);
                          }}
                          className="text-[11px] text-[#9E9A92] hover:text-[#F2EFE9] cursor-pointer flex items-center gap-1"
                          title="다른 주소로 다시 배포"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>주소 재설정</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#16161B]">
                        <span className="font-mono text-xs text-[#DFD6C7] truncate select-all">
                          {publishedUrl}
                        </span>
                        {publishedLocalUrl && (
                          <a
                            href={publishedLocalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-[#9E9A92] hover:text-[#F2EFE9] flex items-center gap-1 px-2.5 py-1 rounded bg-[#1E1E24] shrink-0 font-sans"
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
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isCopiedPublishedUrl
                            ? 'bg-emerald-500 text-[#09090A]'
                            : 'bg-[#F2EFE9] hover:bg-white text-[#09090A]'
                        }`}
                      >
                        {isCopiedPublishedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopiedPublishedUrl ? '복사 완료' : '링크 복사'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleKakaoShare}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          kakaoShareCopied
                            ? 'bg-[#24242B] text-[#F2EFE9]'
                            : 'bg-[#222228] hover:bg-[#2C2C34] text-[#DFD6C7]'
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{kakaoShareCopied ? '메시지 복사됨' : '카카오톡 공유'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1E1E24] hover:bg-[#26262E] text-xs font-medium text-[#F2EFE9] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#DFD6C7]" />
                        <span>QR코드 보기</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Secondary Choices: Offline Local Storage */}
              <div className="space-y-3.5">
                <div className="text-xs font-medium text-[#9E9A92] px-1">
                  오프라인 로컬 저장 옵션
                </div>

                {/* Option 1: Standalone HTML */}
                <div className="p-4 rounded-xl bg-[#16161B] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-[#DFD6C7]" />
                      <span className="text-xs font-medium text-[#F2EFE9]">
                        단일 HTML 파일 다운로드
                      </span>
                    </div>
                    {htmlSizeKb > 0 && (
                      <span className="text-[11px] text-[#6A665F] font-mono tabular-nums">
                        {htmlSizeKb.toFixed(1)} KB
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#9E9A92] leading-relaxed font-normal">
                    외부 라이브러리나 인터넷 없이 브라우저에서 영구 보존 가능한 독립 실행형 파일입니다.
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDownloadHtml();
                        onClose();
                      }}
                      className="col-span-2 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#1F1F26] hover:bg-[#282830] text-[#F2EFE9] font-medium text-xs tracking-wide transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#DFD6C7]" />
                      <span>index.html 다운로드</span>
                    </button>

                    <button
                      type="button"
                      onClick={onCopyHtml}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1A1A20] hover:bg-[#22222A] text-xs text-[#D6D2CA] hover:text-[#F2EFE9] transition-colors cursor-pointer font-medium"
                    >
                      {isCopiedHtml ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#9E9A92]" />
                      )}
                      <span>{isCopiedHtml ? '복사됨' : 'HTML 복사'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenSimulator();
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#121215] hover:bg-[#1A1A20] text-[11px] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#DFD6C7]" />
                    <span>단일 HTML 시뮬레이터로 미리보기</span>
                  </button>
                </div>

                {/* Option 2: 16:9 Wide PDF */}
                <div className="p-4 rounded-xl bg-[#16161B] space-y-3">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#DFD6C7]" />
                    <span className="text-xs font-medium text-[#F2EFE9]">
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
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1F1F26] hover:bg-[#282830] text-xs text-[#F2EFE9] transition-colors cursor-pointer font-medium"
                        title="브라우저 네이티브 무손실 벡터 인쇄"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#DFD6C7]" />
                        <span>무손실 벡터 인쇄</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onExportPdf}
                      disabled={isExportingPdf}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1F1F26] hover:bg-[#282830] text-xs text-[#F2EFE9] transition-colors disabled:opacity-40 cursor-pointer font-medium ${
                        !onPrintVectorPdf ? 'col-span-2' : ''
                      }`}
                    >
                      <Download className={`w-3.5 h-3.5 text-[#DFD6C7] ${isExportingPdf ? 'animate-spin' : ''}`} />
                      <span>{isExportingPdf ? (pdfProgress || '생성 중...') : '발표용 PDF 추출'}</span>
                    </button>
                  </div>
                </div>

                {/* Option 3: Markdown Source File */}
                <div className="p-4 rounded-xl bg-[#16161B] space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#DFD6C7]" />
                    <span className="text-xs font-medium text-[#F2EFE9]">
                      마크다운 원본 대본 (.md)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onDownloadMarkdown();
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#1F1F26] hover:bg-[#282830] text-xs text-[#F2EFE9] transition-colors cursor-pointer font-medium"
                  >
                    <Download className="w-3.5 h-3.5 text-[#DFD6C7]" />
                    <span>마크다운 대본 다운로드</span>
                  </button>
                </div>
              </div>

            </div>
          </motion.div>

          {/* QR Code Presentation Modal */}
          {showQrModal && (
            <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
              <div className="relative w-full max-w-sm bg-[#111114] rounded-2xl p-6 text-center shadow-[0_32px_96px_rgba(0,0,0,0.92)] space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#DFD6C7]" />
                    <span className="text-xs font-medium text-[#F2EFE9]">모바일 QR코드 공유</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(false)}
                    className="p-1.5 rounded-lg text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1E1E24] cursor-pointer"
                    aria-label="닫기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#9E9A92] leading-relaxed font-sans">
                  스마트폰 카메라로 스캔하거나 주보 및 예배 스크린에 넣어 즉시 공유하세요.
                </p>

                <div className="p-4 bg-white rounded-xl mx-auto w-fit">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=${encodeURIComponent(publishedUrl || `https://kwavemission.org/${slug}`)}`}
                    alt="Mission Report QR Code"
                    className="w-44 h-44 object-contain"
                  />
                </div>

                <div className="text-[11px] font-mono text-[#DFD6C7] bg-[#16161B] p-2.5 rounded-lg truncate">
                  {publishedUrl || `https://kwavemission.org/${slug}`}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyPublishedLink}
                    className="flex-1 py-2.5 px-3 rounded-lg bg-[#F2EFE9] hover:bg-white text-[#09090A] font-medium text-xs cursor-pointer"
                  >
                    {isCopiedPublishedUrl ? '링크 복사됨' : '웹 주소 복사'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(false)}
                    className="py-2.5 px-4 rounded-lg bg-[#1E1E24] hover:bg-[#26262E] text-[#F2EFE9] font-medium text-xs cursor-pointer"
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
