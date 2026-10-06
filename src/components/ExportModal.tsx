import React, { useEffect } from 'react';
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
  FileSpreadsheet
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
  htmlSizeKb = 0
}) => {
  // ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto select-none font-sans">
          {/* Backdrop with quiet blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-lg bg-[#141519] border border-white/[0.08] rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden z-10 text-[#f3efe6]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-white/[0.07] bg-[#17181d]/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#c8a97e]">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold tracking-wide text-white">
                    슬라이드 내보내기 & 배포
                  </h2>
                  <p className="text-[11px] text-stone-400 font-normal">
                    오프라인 단일 HTML, 고선명 PDF, 마크다운 원본 추출
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body: 3 Consolidated Sections */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
              
              {/* Option 1: Standalone HTML (Primary) */}
              <div className="p-4 rounded-xl bg-[#18191e] border border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-[#c8a97e]" />
                    <span className="text-xs font-semibold text-stone-100">
                      단일 HTML 영구 배포
                    </span>
                  </div>
                  <span className="text-[10px] text-[#c8a97e] font-mono tracking-widest uppercase">
                    100% OFFLINE · 0MS
                  </span>
                </div>

                <p className="text-[11px] text-stone-400 leading-relaxed font-normal">
                  외부 라이브러리나 서버 종속성 없이 브라우저에서 즉시 열리는 독립 실행형 번들입니다.
                  {htmlSizeKb > 0 && (
                    <span className="ml-1.5 font-mono text-stone-500">({htmlSizeKb.toFixed(1)} KB)</span>
                  )}
                </p>

                {/* Primary Action Button */}
                <button
                  type="button"
                  onClick={() => {
                    onDownloadHtml();
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#c8a97e] hover:bg-[#d4b992] text-[#0e0f12] font-semibold text-xs tracking-wide transition-all shadow-[0_2px_14px_rgba(200,169,126,0.25)] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>index.html 파일 다운로드</span>
                </button>

                {/* Secondary Action Buttons (Simulator & Copy) */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSimulator();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-stone-200 hover:text-white transition-all cursor-pointer font-medium"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#c8a97e]" />
                    <span>실시간 시뮬레이터</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCopyHtml}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-stone-200 hover:text-white transition-all cursor-pointer font-medium"
                  >
                    {isCopiedHtml ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-stone-400" />
                    )}
                    <span>{isCopiedHtml ? '복사 완료!' : 'HTML 복사'}</span>
                  </button>
                </div>
              </div>

              {/* Option 2: 16:9 Wide PDF */}
              <div className="p-4 rounded-xl bg-[#18191e] border border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-stone-400" />
                    <span className="text-xs font-semibold text-stone-100">
                      16:9 와이드 PDF 문서
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-400 font-mono tracking-widest uppercase">
                    PRINT READY
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Browser Native Vector PDF (Ctrl+P) */}
                  {onPrintVectorPdf && (
                    <button
                      type="button"
                      onClick={() => {
                        onPrintVectorPdf();
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-stone-200 hover:text-white transition-all cursor-pointer font-medium"
                      title="브라우저 네이티브 무손실 벡터 인쇄"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#c8a97e]" />
                      <span>무손실 벡터 인쇄</span>
                    </button>
                  )}

                  {/* Raster PDF Bundle */}
                  <button
                    type="button"
                    onClick={onExportPdf}
                    disabled={isExportingPdf}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-stone-200 hover:text-white transition-all disabled:opacity-40 cursor-pointer font-medium ${
                      !onPrintVectorPdf ? 'col-span-2' : ''
                    }`}
                  >
                    <Download className={`w-3.5 h-3.5 text-stone-400 ${isExportingPdf ? 'animate-spin' : ''}`} />
                    <span>{isExportingPdf ? (pdfProgress || '생성 중...') : '발표용 PDF 추출'}</span>
                  </button>
                </div>
              </div>

              {/* Option 3: Markdown Source File */}
              <div className="p-4 rounded-xl bg-[#18191e] border border-white/[0.07] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-stone-400" />
                    <span className="text-xs font-semibold text-stone-100">
                      마크다운 원본 대본 (.md)
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-500 font-mono tracking-widest uppercase">
                    RAW SOURCE
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onDownloadMarkdown();
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-stone-200 hover:text-white transition-all cursor-pointer font-medium"
                >
                  <Download className="w-3.5 h-3.5 text-stone-400" />
                  <span>마크다운 대본 다운로드</span>
                </button>
              </div>

            </div>

            {/* Footer Notice */}
            <div className="px-6 py-3 border-t border-white/[0.06] bg-[#121316] flex items-center justify-between text-[11px] text-stone-500 font-mono">
              <span>SLIDE STUDIO · ATELIER</span>
              <span>LOCAL-FIRST ZERO LATENCY</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
});
