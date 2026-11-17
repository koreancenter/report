import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, ExternalLink, X } from 'lucide-react';
import { SlideData } from '../types';
import { ToastMessage, ToastContainer } from './Toast';
import { PresenterPrompterModal } from './PresenterPrompterModal';
import { ExportModal } from './ExportModal';
import { ShortcutsModal } from './ShortcutsModal';
import { LegalNoticeModal } from './LegalNoticeModal';
import { VaultPinSetupModal } from './VaultPinSetupModal';
import { WelcomeOnboardingModal } from './WelcomeOnboardingModal';
import { LocalVaultLock } from './LocalVaultLock';

export interface ModalHubProps {

  // Simulator Modal
  showHtmlPreview: boolean;
  onCloseHtmlPreview: () => void;
  generatedHtml: string;
  onDownloadHtmlFile: () => void;

  // Prompter Modal
  showPrompterModal: boolean;
  onClosePrompter: () => void;
  slides: SlideData[];
  currentSlideIdx: number;
  onSelectSlide: (idx: number) => void;
  markdown: string;
  onUpdateMarkdown: (val: string) => void;
  timerSeconds: number;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  formatTimer: (sec: number) => string;

  // Export Modal
  isExportModalOpen: boolean;
  onCloseExportModal: () => void;
  onCopyHtml: () => void;
  isCopiedHtml: boolean;
  onOpenSimulator: () => void;
  onExportPdf: () => void;
  isExportingPdf: boolean;
  pdfProgress: string;
  onPrintVectorPdf: () => void;
  onDownloadMarkdown: () => void;
  docTitle: string;

  // Shortcuts Modal
  isShortcutsOpen: boolean;
  onCloseShortcuts: () => void;

  // Legal Notice Modal
  isLegalModalOpen: boolean;
  onCloseLegalModal: () => void;

  // Vault Setup Modal
  isVaultSetupModalOpen: boolean;
  onCloseVaultSetup: () => void;
  onPinConfigured: () => void;
  onSessionLocked: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string, title?: string) => void;

  // Onboarding Modal
  isOnboardingOpen: boolean;
  onCloseOnboarding: () => void;
  onOpenVaultSetup: () => void;
  onOpenLegalNotice: () => void;

  // Local Vault Lock
  isVaultLockedState: boolean;
  onUnlockVault: () => void;

  // Toasts
  toasts: ToastMessage[];
  onDismissToast: (id: string) => void;
}

export const ModalHub: React.FC<ModalHubProps> = React.memo((props) => {
  const htmlSizeKb = props.generatedHtml ? new Blob([props.generatedHtml]).size / 1024 : 0;

  return (
    <>
      {/* Standalone Live Simulator Modal */}
      <AnimatePresence>
        {props.showHtmlPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 md:p-8"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 12, opacity: 0 }}
              className="w-full max-w-5xl bg-[#111114] rounded-2xl shadow-[0_32px_96px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden max-h-[92vh] font-sans"
            >
              <div className="flex items-center justify-between px-6 py-4 bg-[#151519] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#1C1C22] flex items-center justify-center">
                    <Eye className="w-4 h-4 text-[#DFD6C7]" />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-[#F2EFE9] tracking-tight">
                      단일 HTML 실시간 시뮬레이터
                    </h2>
                    <p className="text-[11px] text-[#9E9A92] mt-0.5">
                      외부 서버 없이 브라우저 단독으로 구동되는 독립형 배포 빌드입니다.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const blob = new Blob([props.generatedHtml], { type: 'text/html;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 10000);
                      } catch (_) {}
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1C22] hover:bg-[#24242B] text-[#F2EFE9] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#DFD6C7]" />
                    <span>새 탭에서 열기</span>
                  </button>

                  <button
                    type="button"
                    onClick={props.onCloseHtmlPreview}
                    className="p-2 rounded-lg bg-[#1C1C22] hover:bg-[#24242B] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                    aria-label="닫기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-[340px] bg-[#09090A] flex items-center justify-center p-5 overflow-auto">
                <div className="w-full max-w-[960px] aspect-video rounded-xl overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.85)] bg-black">
                  <iframe
                    srcDoc={props.generatedHtml}
                    className="w-full h-full border-0 select-none"
                    sandbox="allow-scripts allow-same-origin"
                    title="Live Presentation Simulator"
                  />
                </div>
              </div>

              <div className="px-6 py-3.5 bg-[#151519] flex items-center justify-between text-xs text-[#9E9A92] shrink-0">
                <span className="font-mono tabular-nums">
                  파일 크기: <strong className="text-[#DFD6C7] font-medium">{htmlSizeKb.toFixed(1)} KB</strong>
                </span>
                <button
                  type="button"
                  onClick={props.onDownloadHtmlFile}
                  className="px-4 py-2 rounded-lg bg-[#F2EFE9] hover:bg-white text-[#09090A] font-medium text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  지금 다운로드
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Presenter Prompter Modal */}
      <PresenterPrompterModal
        isOpen={props.showPrompterModal}
        onClose={props.onClosePrompter}
        slides={props.slides}
        currentSlideIdx={props.currentSlideIdx}
        onSelectSlide={props.onSelectSlide}
        markdown={props.markdown}
        onUpdateMarkdown={props.onUpdateMarkdown}
        timerSeconds={props.timerSeconds}
        isTimerRunning={props.isTimerRunning}
        onToggleTimer={props.onToggleTimer}
        onResetTimer={props.onResetTimer}
        formatTimer={props.formatTimer}
      />

      {/* Unified Export & Share Modal */}
      <ExportModal
        isOpen={props.isExportModalOpen}
        onClose={props.onCloseExportModal}
        onDownloadHtml={props.onDownloadHtmlFile}
        onCopyHtml={props.onCopyHtml}
        isCopiedHtml={props.isCopiedHtml}
        onOpenSimulator={props.onOpenSimulator}
        onExportPdf={props.onExportPdf}
        isExportingPdf={props.isExportingPdf}
        pdfProgress={props.pdfProgress}
        onPrintVectorPdf={props.onPrintVectorPdf}
        onDownloadMarkdown={props.onDownloadMarkdown}
        htmlSizeKb={htmlSizeKb}
        htmlContent={props.generatedHtml}
        docTitle={props.docTitle}
      />

      {/* Keyboard Shortcuts Cheatsheet Modal */}
      <ShortcutsModal
        isOpen={props.isShortcutsOpen}
        onClose={props.onCloseShortcuts}
      />

      {/* Studio Info & Legal Notice Modal */}
      <LegalNoticeModal
        isOpen={props.isLegalModalOpen}
        onClose={props.onCloseLegalModal}
      />

      {/* Vault PIN Setup & Manage Modal */}
      <VaultPinSetupModal
        isOpen={props.isVaultSetupModalOpen}
        onClose={props.onCloseVaultSetup}
        onPinConfigured={props.onPinConfigured}
        onSessionLocked={props.onSessionLocked}
        onToast={props.onToast}
      />

      {/* Welcome Onboarding Modal */}
      <WelcomeOnboardingModal
        isOpen={props.isOnboardingOpen}
        onClose={props.onCloseOnboarding}
        onOpenVaultSetup={props.onOpenVaultSetup}
        onOpenLegalNotice={props.onOpenLegalNotice}
      />

      {/* Local Session Passcode Lock Screen */}
      <LocalVaultLock
        isLocked={props.isVaultLockedState}
        onUnlock={props.onUnlockVault}
      />

      {/* Toast Notification Container */}
      <ToastContainer toasts={props.toasts} onDismiss={props.onDismissToast} />
    </>
  );
});
