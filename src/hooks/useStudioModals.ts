import { useState, useCallback } from 'react';
import { isVaultPinSet } from '../utils/vaultCrypto';

export function useStudioModals() {
  const [copied, setCopied] = useState<boolean>(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [showPrompterModal, setShowPrompterModal] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(false);
  const [isVaultSetupModalOpen, setIsVaultSetupModalOpen] = useState<boolean>(false);
  const [isImageGalleryOpen, setIsImageGalleryOpen] = useState<boolean>(false);
  const [isAgendaGeneratorOpen, setIsAgendaGeneratorOpen] = useState<boolean>(false);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    const isPinSet = isVaultPinSet();
    try {
      const hasSeen = localStorage.getItem('slideos_welcome_completed') === 'true' || 
                      localStorage.getItem('atelier_has_seen_onboarding') === 'true';
      return !isPinSet && !hasSeen;
    } catch {
      return !isPinSet;
    }
  });

  const closeAllModals = useCallback(() => {
    setShowHtmlPreview(false);
    setIsExportModalOpen(false);
    setShowPrompterModal(false);
    setIsShortcutsOpen(false);
    setIsLegalModalOpen(false);
    setIsVaultSetupModalOpen(false);
    setIsImageGalleryOpen(false);
    setIsAgendaGeneratorOpen(false);
    setIsOnboardingOpen(false);
  }, []);

  return {
    copied,
    setCopied,
    showHtmlPreview,
    setShowHtmlPreview,
    isExportModalOpen,
    setIsExportModalOpen,
    showPrompterModal,
    setShowPrompterModal,
    isShortcutsOpen,
    setIsShortcutsOpen,
    isLegalModalOpen,
    setIsLegalModalOpen,
    isVaultSetupModalOpen,
    setIsVaultSetupModalOpen,
    isImageGalleryOpen,
    setIsImageGalleryOpen,
    isAgendaGeneratorOpen,
    setIsAgendaGeneratorOpen,
    isOnboardingOpen,
    setIsOnboardingOpen,
    closeAllModals
  };
}
