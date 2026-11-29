import { useState, useCallback } from 'react';

export function useStudioModals() {
  const [copied, setCopied] = useState<boolean>(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [showPrompterModal, setShowPrompterModal] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(false);
  const [isVaultSetupModalOpen, setIsVaultSetupModalOpen] = useState<boolean>(false);
  const [isImageGalleryOpen, setIsImageGalleryOpen] = useState<boolean>(false);
  const [isMissionSecurityOpen, setIsMissionSecurityOpen] = useState<boolean>(false);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false);

  const closeAllModals = useCallback(() => {
    setShowHtmlPreview(false);
    setIsExportModalOpen(false);
    setShowPrompterModal(false);
    setIsShortcutsOpen(false);
    setIsLegalModalOpen(false);
    setIsVaultSetupModalOpen(false);
    setIsImageGalleryOpen(false);
    setIsMissionSecurityOpen(false);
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
    isMissionSecurityOpen,
    setIsMissionSecurityOpen,
    isOnboardingOpen,
    setIsOnboardingOpen,
    closeAllModals
  };
}
