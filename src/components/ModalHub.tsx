import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, ExternalLink, X } from 'lucide-react';
import { ExporterConfig, SlideData, SlideMasterConfig, SlideTheme } from '../types';
import { ToastMessage, ToastContainer } from './Toast';
import { PresenterPrompterModal } from './PresenterPrompterModal';
import { ExportModal } from './ExportModal';
import { ShortcutsModal } from './ShortcutsModal';
import { LegalNoticeModal, LegalTabKey } from './LegalNoticeModal';
import { VaultPinSetupModal } from './VaultPinSetupModal';
import { WelcomeOnboardingModal } from './WelcomeOnboardingModal';
import { MissionSecurityModal } from './MissionSecurityModal';
import {
  MissionSecurityConfig,
  SecurityScanResult,
  ExportPasscodeConfig,
} from '../utils/missionSecurity';
import { LocalAccountProfile } from '../utils/vaultCrypto';
import { StudioThemeId } from '../utils/studioTheme';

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
  markdown?: string;
  onUpdateMarkdown?: (val: string) => void;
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
  onExportPngZip?: () => void;
  isExportingPng?: boolean;
  pngProgress?: string;
  onExportPptx?: () => void;
  isExportingPptx?: boolean;
  pptxProgress?: string;
  onPrintVectorPdf: () => void;
  onDownloadMarkdown: () => void;
  docTitle: string;
  exportInitialTab?: 'standard' | 'kakao';
  currentTheme?: SlideTheme;
  exportConfig?: ExporterConfig;
  masterConfig?: SlideMasterConfig;
  fontSetId?: string;
  activeAccentHex?: string;

  // Mission Security Modal
  isMissionSecurityOpen: boolean;
  onCloseMissionSecurity: () => void;
  securityConfig: MissionSecurityConfig;
  onChangeSecurityConfig: (next: MissionSecurityConfig) => void;
  securityScanResult: SecurityScanResult;
  onToggleSecurityEnabled: () => void;
  onOpenMissionSecurity: () => void;
  onScrubEmbeddedExif: () => Promise<number>;
  exportPasscodeConfig: ExportPasscodeConfig;
  onChangeExportPasscodeConfig: (next: ExportPasscodeConfig) => void;
  isEncryptingHtml: boolean;

  // Shortcuts Modal
  isShortcutsOpen: boolean;
  onCloseShortcuts: () => void;

  // Legal Notice Modal
  isLegalModalOpen: boolean;
  legalInitialTab?: LegalTabKey;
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
  onOpenLegalNotice: (tab?: LegalTabKey) => void;

  // Local Account & Guest Sandbox
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
  isGuestSession?: boolean;

  // Theme & UI Scale
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  uiFontScale?: number;
  onChangeUiFontScale?: (scale: number) => void;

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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-4 md:p-8"
          >
            <motion.div
              initial={{ scale: 0.98, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.98, y: 8, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-5xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] flex flex-col overflow-hidden max-h-[92vh] font-sans text-[var(--studio-ink)]"
            >
              <div className="flex items-center justify-between px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
                <div className="flex items-start gap-3">
                  <Eye className="w-4 h-4 text-[var(--studio-accent)] mt-1 shrink-0" strokeWidth={1.7} />
                  <div>
                    <h2 className="font-sans text-[18px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]">
                      단일 HTML 실시간 시뮬레이터
                    </h2>
                    <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                      {props.exportPasscodeConfig.enabled && props.exportPasscodeConfig.passcode.trim().length >= 4
                        ? 'AES-256-GCM 암호화 잠금이 적용된 배포 빌드입니다. 비밀번호를 입력해 복호화를 테스트할 수 있습니다.'
                        : '외부 서버 없이 브라우저 단독으로 구동되는 독립형 배포 빌드입니다.'}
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
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-transparent hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[var(--studio-ink)] text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-4 h-4 text-[var(--studio-accent)]" />
                    <span>새 탭에서 열기</span>
                  </button>

                  <button
                    type="button"
                    onClick={props.onCloseHtmlPreview}
                    className="p-2 rounded-[2px] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                    aria-label="닫기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-[340px] bg-[var(--studio-bg)] flex items-center justify-center p-6 sm:p-8 overflow-auto">
                <div className="w-full max-w-[960px] aspect-video rounded-[2px] border border-[var(--studio-border)] overflow-hidden shadow-[var(--studio-canvas-shadow)] bg-[var(--studio-surface-alt)]">
                  <iframe
                    srcDoc={props.generatedHtml}
                    className="w-full h-full border-0 select-none"
                    sandbox="allow-scripts allow-same-origin"
                    title="Live Presentation Simulator"
                  />
                </div>
              </div>

              <div className="px-6 sm:px-7 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex items-center justify-between text-[14px] text-[var(--studio-ink-secondary)] shrink-0">
                <span className="font-mono font-medium tabular-nums">
                  파일 크기: <strong className="text-[var(--studio-ink)] font-semibold">{htmlSizeKb.toFixed(1)} KB</strong>
                </span>
                <button
                  type="button"
                  onClick={props.onDownloadHtmlFile}
                  className="px-5 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-[14px] tracking-wide transition-opacity cursor-pointer whitespace-nowrap shrink-0"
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
        markdown={props.markdown || ''}
        onUpdateMarkdown={props.onUpdateMarkdown || (() => {})}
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
        onExportPngZip={props.onExportPngZip}
        isExportingPng={props.isExportingPng}
        pngProgress={props.pngProgress}
        onExportPptx={props.onExportPptx}
        isExportingPptx={props.isExportingPptx}
        pptxProgress={props.pptxProgress}
        onPrintVectorPdf={props.onPrintVectorPdf}
        onDownloadMarkdown={props.onDownloadMarkdown}
        htmlSizeKb={htmlSizeKb}
        htmlContent={props.generatedHtml}
        docTitle={props.docTitle}
        slides={props.slides}
        securityConfig={props.securityConfig}
        onChangeSecurityConfig={props.onChangeSecurityConfig}
        isSecurityEnabled={props.securityConfig.enabled}
        securityMatchCount={props.securityScanResult.totalMatches}
        onToggleSecurity={props.onToggleSecurityEnabled}
        onOpenSecuritySettings={() => {
          props.onCloseExportModal();
          props.onOpenMissionSecurity();
        }}
        onScrubEmbeddedExif={props.onScrubEmbeddedExif}
        exportPasscodeConfig={props.exportPasscodeConfig}
        onChangeExportPasscodeConfig={props.onChangeExportPasscodeConfig}
        isEncryptingHtml={props.isEncryptingHtml}
        initialStudioTab={props.exportInitialTab}
        currentTheme={props.currentTheme}
        exportConfig={props.exportConfig}
        masterConfig={props.masterConfig}
        fontSetId={props.fontSetId}
        activeAccentHex={props.activeAccentHex}
        onToast={props.onToast}
      />

      {/* Mission Security Term Masking Modal */}
      <MissionSecurityModal
        isOpen={props.isMissionSecurityOpen}
        onClose={props.onCloseMissionSecurity}
        config={props.securityConfig}
        onChangeConfig={props.onChangeSecurityConfig}
        scanResult={props.securityScanResult}
        onToast={props.onToast}
        localAccount={props.localAccount}
        isPinSet={props.isPinSet}
        isGuestSession={props.isGuestSession}
        onOpenLocalAccount={props.onOpenVaultSetup}
      />

      {/* Keyboard Shortcuts Cheatsheet Modal */}
      <ShortcutsModal
        isOpen={props.isShortcutsOpen}
        onClose={props.onCloseShortcuts}
      />

      {/* Studio Info & Legal Notice Modal */}
      <LegalNoticeModal
        isOpen={props.isLegalModalOpen}
        initialTab={props.legalInitialTab}
        onClose={props.onCloseLegalModal}
        localAccount={props.localAccount}
        isPinSet={props.isPinSet}
        isGuestSession={props.isGuestSession}
        onOpenLocalAccount={props.onOpenVaultSetup}
      />

      {/* Unified Create Local Account & My Account Modal */}
      <VaultPinSetupModal
        isOpen={props.isVaultSetupModalOpen}
        onClose={props.onCloseVaultSetup}
        onPinConfigured={props.onPinConfigured}
        onSessionLocked={props.onSessionLocked}
        onToast={props.onToast}
        onOpenMissionSecurity={props.onOpenMissionSecurity}
        onOpenLegalNotice={props.onOpenLegalNotice}
        onDownloadMarkdown={props.onDownloadMarkdown}
      />

      {/* Welcome Onboarding Modal (when opened manually inside workspace) */}
      <WelcomeOnboardingModal
        isOpen={props.isOnboardingOpen}
        mode="modal"
        onClose={props.onCloseOnboarding}
        onOpenVaultSetup={props.onOpenVaultSetup}
        onOpenLegalNotice={props.onOpenLegalNotice}
        onAccountConfigured={props.onPinConfigured}
        onToast={props.onToast}
        studioThemeId={props.studioThemeId}
        onChangeStudioTheme={props.onChangeStudioTheme}
        localAccount={props.localAccount}
        isPinSet={props.isPinSet}
        uiFontScale={props.uiFontScale}
        onChangeUiFontScale={props.onChangeUiFontScale}
      />

      {/* Toast Notification Container */}
      <ToastContainer toasts={props.toasts} onDismiss={props.onDismissToast} />
    </>
  );
});
