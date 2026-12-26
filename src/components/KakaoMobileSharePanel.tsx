import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileCode,
  FileText,
  Globe,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  MessageCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ExporterConfig, SlideData, SlideMasterConfig, SlideTheme } from '../types';
import {
  MissionSecurityConfig,
  ExportPasscodeConfig,
  encryptHtmlForPasscode,
  generateNeutralSlug,
  applyMissionSecurityToText,
} from '../utils/missionSecurity';
import {
  MOBILE_RATIO_SPECS,
  MobileCardRatio,
  MobileReaderMode,
  PublicOgMetadata,
  analyzeMobileCards,
  buildDefaultPublicOg,
  generateKakaoSummaryMessage,
} from '../utils/mobileReportEngine';
import { generateMobileReportHtml } from '../utils/mobileHtmlExporter';
import { MobileCardRenderer, OgThumbnailCard } from './MobileCardRenderer';

export interface KakaoMobileSharePanelProps {
  slides: SlideData[];
  docTitle: string;
  currentTheme: SlideTheme;
  exportConfig: ExporterConfig;
  masterConfig?: SlideMasterConfig;
  fontSetId?: string;
  activeAccentHex?: string;
  securityConfig?: MissionSecurityConfig;
  exportPasscodeConfig?: ExportPasscodeConfig;
  onChangeExportPasscodeConfig?: (next: ExportPasscodeConfig) => void;
  slug: string;
  onChangeSlug: (next: string) => void;
  onOpenQr: (url: string) => void;
  onToast?: (type: 'success' | 'error' | 'info', msg: string, title?: string) => void;
}

export const KakaoMobileSharePanel: React.FC<KakaoMobileSharePanelProps> = ({
  slides,
  docTitle,
  currentTheme,
  exportConfig,
  masterConfig,
  fontSetId,
  activeAccentHex,
  securityConfig,
  exportPasscodeConfig,
  onChangeExportPasscodeConfig,
  slug,
  onChangeSlug,
  onOpenQr,
  onToast,
}) => {
  const [ratio, setRatio] = useState<MobileCardRatio>('4:5');
  const [readerMode, setReaderMode] = useState<MobileReaderMode>('swipe');
  const [previewPos, setPreviewPos] = useState<number>(0);

  // Compute initial recommendations
  const baseAnalysis = useMemo(() => analyzeMobileCards(slides), [slides]);

  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    baseAnalysis.recommendedIndices
  );

  // Keep selected indices valid when deck length changes
  useEffect(() => {
    setSelectedIndices((prev) => {
      const valid = prev.filter((idx) => idx >= 0 && idx < slides.length);
      if (valid.length > 0) return valid;
      return baseAnalysis.recommendedIndices;
    });
  }, [slides.length, baseAnalysis.recommendedIndices]);

  const summary = useMemo(
    () => analyzeMobileCards(slides, selectedIndices),
    [slides, selectedIndices]
  );

  // Public OG metadata (auto-masked if Mission Security is enabled)
  const defaultOg = useMemo(
    () => buildDefaultPublicOg(slides, docTitle, securityConfig),
    [slides, docTitle, securityConfig]
  );
  const [ogTitle, setOgTitle] = useState<string>(defaultOg.title);
  const [ogDescription, setOgDescription] = useState<string>(defaultOg.description);
  const [hasEditedOg, setHasEditedOg] = useState<boolean>(false);

  useEffect(() => {
    if (!hasEditedOg) {
      setOgTitle(defaultOg.title);
      setOgDescription(defaultOg.description);
    }
  }, [defaultOg, hasEditedOg]);

  const publicOg: PublicOgMetadata = useMemo(
    () => ({
      title: ogTitle.trim() || defaultOg.title,
      description: ogDescription.trim() || defaultOg.description,
      siteName: 'Report M',
    }),
    [ogTitle, ogDescription, defaultOg]
  );

  const isPinEnabled = Boolean(exportPasscodeConfig?.enabled);
  const cleanPasscode = (exportPasscodeConfig?.passcode || '').trim();
  const isPinValid = cleanPasscode.length >= 4;
  const isPinBlocked = isPinEnabled && !isPinValid;
  const isPinActive = isPinEnabled && isPinValid;

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishedLocalUrl, setPublishedLocalUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportStatus, setExportStatus] = useState<string>('');
  const [busyMode, setBusyMode] = useState<'none' | 'png' | 'pdf' | 'html'>('none');

  // Offscreen capture container refs
  const captureStageRef = useRef<HTMLDivElement | null>(null);
  const ogCardRef = useRef<HTMLDivElement | null>(null);
  const [renderCaptureStage, setRenderCaptureStage] = useState(false);

  const activeSelectedIndices = useMemo(() => {
    const valid = selectedIndices.filter((i) => i >= 0 && i < slides.length);
    return valid.length > 0 ? valid.sort((a, b) => a - b) : baseAnalysis.recommendedIndices;
  }, [selectedIndices, slides.length, baseAnalysis.recommendedIndices]);

  const safePreviewPos = Math.min(previewPos, Math.max(0, activeSelectedIndices.length - 1));
  const currentPreviewSlideIndex = activeSelectedIndices[safePreviewPos] ?? 0;
  const currentPreviewSlide = slides[currentPreviewSlideIndex];

  const shareUrl = publishedUrl || `https://kwavemission.org/${slug || generateNeutralSlug(docTitle)}`;

  const summaryMessage = useMemo(
    () =>
      generateKakaoSummaryMessage({
        slides,
        selectedIndices: activeSelectedIndices,
        publicOg,
        shareUrl,
        isPinProtected: isPinActive,
        securityConfig,
      }),
    [slides, activeSelectedIndices, publicOg, shareUrl, isPinActive, securityConfig]
  );

  const toggleCardSelection = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length <= 1) {
          onToast?.('info', '최소 1장의 카드는 선택되어야 합니다.');
          return prev;
        }
        return prev.filter((item) => item !== idx);
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const applyMaskToOg = () => {
    if (!securityConfig?.enabled) return;
    setOgTitle(applyMissionSecurityToText(ogTitle, securityConfig));
    setOgDescription(applyMissionSecurityToText(ogDescription, securityConfig));
    setHasEditedOg(true);
    onToast?.('success', '공개 OG 문구에 선교 보안 용어 치환을 적용했습니다.');
  };

  const waitForFontsAndFrame = async () => {
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    } catch (_) {}
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 120));
  };

  const buildMobileHtml = useCallback(async () => {
    const rawHtml = generateMobileReportHtml({
      slides,
      selectedIndices: activeSelectedIndices,
      config: {
        ...exportConfig,
        masterConfig,
        fontSetId: (fontSetId as any) || exportConfig.fontSetId,
        customAccentColor: activeAccentHex || exportConfig.customAccentColor,
      },
      publicOg,
      initialMode: readerMode,
      themeOverride: currentTheme,
      fontSetId,
    });

    if (isPinActive) {
      return encryptHtmlForPasscode(rawHtml, cleanPasscode, {
        hint: exportPasscodeConfig?.hint || '',
      });
    }
    return rawHtml;
  }, [
    slides,
    activeSelectedIndices,
    exportConfig,
    masterConfig,
    fontSetId,
    activeAccentHex,
    publicOg,
    readerMode,
    currentTheme,
    isPinActive,
    cleanPasscode,
    exportPasscodeConfig?.hint,
  ]);

  const captureOgThumbnailDataUrl = async (): Promise<string | undefined> => {
    try {
      setRenderCaptureStage(true);
      await waitForFontsAndFrame();
      const target = ogCardRef.current;
      if (!target) return undefined;
      const html2canvasModule = await import('html2canvas');
      const html2canvas = (html2canvasModule.default || html2canvasModule) as any;
      const canvas = await html2canvas(target, {
        scale: 1,
        useCORS: true,
        logging: false,
        backgroundColor: currentTheme.previewColors?.bg || '#FBF9F5',
      });
      return canvas.toDataURL('image/jpeg', 0.88);
    } catch (err) {
      console.warn('OG thumbnail capture skipped:', err);
      return undefined;
    } finally {
      setRenderCaptureStage(false);
    }
  };

  const handlePublishMobile = async () => {
    if (isPinBlocked) {
      setPublishError('본문 PIN 잠금이 켜져 있습니다. 비밀번호를 4자 이상 입력해 주세요.');
      return;
    }
    const cleanSlug = slug.trim().toLowerCase();
    if (!/^[a-zA-Z0-9-]{3,40}$/.test(cleanSlug)) {
      setPublishError('슬러그는 3자 이상 40자 이하의 영문, 숫자, 하이픈(-)만 가능합니다.');
      return;
    }

    setIsPublishing(true);
    setPublishError(null);
    try {
      const [htmlContent, ogImageBase64] = await Promise.all([
        buildMobileHtml(),
        captureOgThumbnailDataUrl(),
      ]);

      const response = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: cleanSlug,
          htmlContent,
          publicOg,
          ogImageBase64,
        }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setPublishedUrl(data.url);
        setPublishedLocalUrl(data.localUrl || `/${cleanSlug}`);
        onToast?.(
          'success',
          isPinActive
            ? '공개 OG 썸네일 + PIN 보호 모바일 링크가 생성되었습니다.'
            : '카카오톡 모바일 브리핑 링크가 생성되었습니다.',
          '모바일 웹 배포'
        );
      } else {
        setPublishError(data.error || '링크 생성 중 오류가 발생했습니다.');
      }
    } catch (err: any) {
      setPublishError(err?.message || '서버 통신에 실패했습니다.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryMessage);
      setCopiedSummary(true);
      onToast?.('success', '카카오톡 붙여넣기용 핵심 요약 메시지가 복사되었습니다.');
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch (_) {
      onToast?.('error', '클립보드 복사에 실패했습니다. 텍스트 영역을 직접 선택해 복사해 주세요.');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: publicOg.title,
          text: summaryMessage,
          url: shareUrl,
        });
        return;
      } catch (_) {}
    }
    await handleCopySummary();
  };

  const handleCopyLink = async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (_) {}
  };

  const handleDownloadMobileHtml = async () => {
    if (isPinBlocked) {
      onToast?.('error', '본문 PIN 잠금 비밀번호를 4자 이상 입력해 주세요.');
      return;
    }
    setBusyMode('html');
    setExportStatus('모바일 HTML 생성 중...');
    try {
      const html = await buildMobileHtml();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const fileBase = (securityConfig?.enabled || isPinActive
        ? generateNeutralSlug(docTitle)
        : (slug || 'mobile-brief')
      ).replace(/[^a-zA-Z0-9-_]/g, '_');
      a.href = url;
      a.download = `${fileBase}_mobile.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      onToast?.('success', '모바일 최적화 단일 HTML 파일이 저장되었습니다.');
    } catch (err) {
      console.error(err);
      onToast?.('error', '모바일 HTML 생성 중 오류가 발생했습니다.');
    } finally {
      setBusyMode('none');
      setExportStatus('');
    }
  };

  const handleExportVerticalPngZip = async () => {
    if (activeSelectedIndices.length === 0) return;
    setBusyMode('png');
    setRenderCaptureStage(true);
    setExportStatus('세로형 카드 렌더링 준비 중...');
    try {
      await waitForFontsAndFrame();
      const JSZipModule = await import('jszip');
      const JSZip = (JSZipModule.default || JSZipModule) as unknown as new () => import('jszip');
      const html2canvasModule = await import('html2canvas');
      const html2canvas = (html2canvasModule.default || html2canvasModule) as any;

      const zip = new JSZip();
      const folder = zip.folder(`kakao_cards_${ratio.replace(':', 'x')}`);

      for (let i = 0; i < activeSelectedIndices.length; i++) {
        setExportStatus(`카드 이미지 생성 중 (${i + 1}/${activeSelectedIndices.length})`);
        const el = document.getElementById(`kakao-capture-card-${i}`);
        if (!el) continue;
        const canvas = await html2canvas(el, {
          scale: 1,
          useCORS: true,
          logging: false,
          backgroundColor: currentTheme.previewColors?.bg || '#FBF9F5',
        });
        const blob: Blob | null = await new Promise((resolve) =>
          canvas.toBlob((b: Blob | null) => resolve(b), 'image/png')
        );
        if (!blob) continue;
        const slideTitle = (slides[activeSelectedIndices[i]]?.title || `card_${i + 1}`)
          .replace(/[\s/:*?"<>|]+/g, '_')
          .slice(0, 32);
        const name = `${String(i + 1).padStart(2, '0')}_${slideTitle}.png`;
        if (folder) folder.file(name, blob);
        else zip.file(name, blob);
      }

      setExportStatus('ZIP 파일 압축 중...');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(slug || 'report').replace(/[^a-zA-Z0-9-_]/g, '_')}_kakao_${ratio.replace(':', 'x')}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      onToast?.(
        'success',
        `세로형 카드뉴스 ${activeSelectedIndices.length}장이 ZIP으로 저장되었습니다.`,
        '카드뉴스 PNG 저장'
      );
    } catch (err) {
      console.error(err);
      onToast?.('error', '세로형 카드뉴스 PNG 추출 중 오류가 발생했습니다.');
    } finally {
      setRenderCaptureStage(false);
      setBusyMode('none');
      setExportStatus('');
    }
  };

  const handleExportPortraitPdf = async () => {
    if (activeSelectedIndices.length === 0) return;
    setBusyMode('pdf');
    setRenderCaptureStage(true);
    setExportStatus('세로형 PDF 소식지 준비 중...');
    try {
      await waitForFontsAndFrame();
      const { jsPDF } = await import('jspdf');
      const html2canvasModule = await import('html2canvas');
      const html2canvas = (html2canvasModule.default || html2canvasModule) as any;

      const spec = MOBILE_RATIO_SPECS[ratio];
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [spec.pdfWidthMm, spec.pdfHeightMm],
      });

      for (let i = 0; i < activeSelectedIndices.length; i++) {
        setExportStatus(`PDF 페이지 생성 중 (${i + 1}/${activeSelectedIndices.length})`);
        const el = document.getElementById(`kakao-capture-card-${i}`);
        if (!el) continue;
        const canvas = await html2canvas(el, {
          scale: 1,
          useCORS: true,
          logging: false,
          backgroundColor: currentTheme.previewColors?.bg || '#FBF9F5',
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        if (i > 0) pdf.addPage([spec.pdfWidthMm, spec.pdfHeightMm], 'portrait');
        pdf.addImage(imgData, 'JPEG', 0, 0, spec.pdfWidthMm, spec.pdfHeightMm, undefined, 'FAST');
      }

      pdf.save(`${(slug || 'report').replace(/[^a-zA-Z0-9-_]/g, '_')}_소식지_${ratio.replace(':', 'x')}.pdf`);
      onToast?.('success', `세로형 PDF 소식지(${activeSelectedIndices.length}쪽)가 저장되었습니다.`, '세로 PDF 저장');
    } catch (err) {
      console.error(err);
      onToast?.('error', '세로형 PDF 소식지 생성 중 오류가 발생했습니다.');
    } finally {
      setRenderCaptureStage(false);
      setBusyMode('none');
      setExportStatus('');
    }
  };

  // Preview scaling math (keeps full crisp 1080px layout scaled inside desktop modal)
  const previewDims = MOBILE_RATIO_SPECS[ratio];
  const previewTargetHeight = ratio === '9:16' ? 372 : 340;
  const previewScale = previewTargetHeight / previewDims.height;
  const previewTargetWidth = Math.round(previewDims.width * previewScale);

  const lengthToneClass =
    summary.deckLengthStatus === 'heavy'
      ? 'text-[var(--studio-accent)]'
      : 'text-[var(--studio-ink)]';

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 md:divide-x divide-[var(--studio-border)]">
      {/* LEFT COLUMN (7 cols): Brief Curation, Public OG Preview & PIN Hybrid Share, Summary Copy */}
      <div className="md:col-span-7 min-h-0 overflow-y-auto custom-scrollbar px-6 sm:px-8 py-5 space-y-6">
        {/* 1. Brevity Guide & Auto Card Selection */}
        <section className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                핵심 카드 선정 · 분량 가이드
              </h3>
              <p className={`text-[13px] mt-1 font-medium ${lengthToneClass} tabular-nums`}>
                선택 {summary.selectedCount}장 / 전체 {summary.totalSlides}장 · 약{' '}
                {summary.estimatedReadSeconds}초 · {summary.deckLengthLabel}
              </p>
              <p className="text-[12.5px] text-[var(--studio-ink-muted)] mt-0.5 leading-relaxed">
                {summary.deckLengthAdvice}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedIndices(baseAnalysis.recommendedIndices);
                  setPreviewPos(0);
                }}
                className="px-2.5 py-1 rounded-[2px] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-semibold text-[var(--studio-ink)] cursor-pointer whitespace-nowrap"
              >
                추천 5장
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedIndices(slides.map((_, i) => i));
                  setPreviewPos(0);
                }}
                className="px-2.5 py-1 rounded-[2px] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-medium text-[var(--studio-ink-secondary)] cursor-pointer whitespace-nowrap"
              >
                전체
              </button>
            </div>
          </div>

          <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)] max-h-[192px] overflow-y-auto custom-scrollbar">
            {summary.cards.map((card) => {
              const isSelected = activeSelectedIndices.includes(card.slideIndex);
              const isPreviewed = card.slideIndex === currentPreviewSlideIndex;
              return (
                <div
                  key={card.slideIndex}
                  className={`flex items-center gap-3 py-2.5 px-2 transition-colors ${
                    isPreviewed ? 'bg-[var(--studio-surface-alt)]' : 'hover:bg-[var(--studio-surface-hover)]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleCardSelection(card.slideIndex)}
                    aria-label={`${card.title} 카드 ${isSelected ? '제외' : '포함'}`}
                    aria-pressed={isSelected}
                    className={`w-5 h-5 rounded-[2px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                        : 'border-[var(--studio-border-strong)] bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const pos = activeSelectedIndices.indexOf(card.slideIndex);
                      if (pos >= 0) {
                        setPreviewPos(pos);
                      } else {
                        setSelectedIndices((prev) => [...prev, card.slideIndex].sort((a, b) => a - b));
                        setPreviewPos(activeSelectedIndices.length);
                      }
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-[12px] text-[var(--studio-ink-muted)] tabular-nums shrink-0">
                        {String(card.slideIndex + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[13.5px] font-semibold text-[var(--studio-ink)] truncate">
                        {card.title}
                      </span>
                      {card.isRecommended && (
                        <span className="text-[11.5px] font-medium text-[var(--studio-accent)] shrink-0">
                          추천
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] text-[var(--studio-ink-muted)] mt-0.5 truncate tabular-nums">
                      {card.layoutLabel} · {card.reflowDescription} · {card.charCount}자 ·{' '}
                      <span className={card.brevityLevel === 'long' ? 'text-[var(--studio-accent)] font-semibold' : ''}>
                        {card.brevityLabel}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Hybrid Public OG Preview + Body PIN Publish */}
        <section className="pt-4 border-t border-[var(--studio-border)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
              <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                카카오톡 공개 요약(OG) · 링크 배포
              </h3>
            </div>
            {onChangeExportPasscodeConfig && exportPasscodeConfig ? (
              <button
                type="button"
                onClick={() => {
                  setPublishedUrl(null);
                  setPublishedLocalUrl(null);
                  onChangeExportPasscodeConfig({
                    ...exportPasscodeConfig,
                    enabled: !isPinEnabled,
                  });
                }}
                className={`px-2.5 py-1 rounded-[2px] border text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                  isPinEnabled
                    ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                    : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>{isPinEnabled ? '본문 PIN 잠금 ON' : '본문 PIN 잠금'}</span>
              </button>
            ) : (
              <span className="text-[12px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap">
                {isPinActive ? '요약만 공개 · 본문 PIN 잠금' : '전체 공개 링크'}
              </span>
            )}
          </div>

          {onChangeExportPasscodeConfig && exportPasscodeConfig && isPinEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 py-2.5 border-t border-b border-[var(--studio-border)]">
              <div>
                <label className="block text-[12px] font-medium text-[var(--studio-ink-muted)] mb-1">
                  본문 열람 비밀번호 (4자 이상)
                </label>
                <input
                  type="password"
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
                  placeholder="비밀번호 입력"
                  autoComplete="new-password"
                  className="w-full px-2.5 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[13px] font-mono text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--studio-ink-muted)] mb-1">
                  비밀번호 힌트 (선택)
                </label>
                <input
                  type="text"
                  value={exportPasscodeConfig.hint}
                  maxLength={60}
                  onChange={(e) => {
                    setPublishedUrl(null);
                    setPublishedLocalUrl(null);
                    onChangeExportPasscodeConfig({
                      ...exportPasscodeConfig,
                      hint: e.target.value,
                    });
                  }}
                  placeholder="예: 모임 날짜 4자리"
                  className="w-full px-2.5 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[13px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-medium text-[var(--studio-ink-muted)] mb-1">
                공개 OG 제목 (카톡 미리보기)
              </label>
              <input
                type="text"
                value={ogTitle}
                maxLength={60}
                onChange={(e) => {
                  setOgTitle(e.target.value);
                  setHasEditedOg(true);
                }}
                className="w-full px-2.5 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[13.5px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--studio-ink-muted)] mb-1">
                웹 주소 슬러그
              </label>
              <input
                type="text"
                value={slug}
                maxLength={40}
                onChange={(e) => {
                  onChangeSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  setPublishedUrl(null);
                  setPublishedLocalUrl(null);
                  setPublishError(null);
                }}
                className="w-full px-2.5 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[13.5px] font-mono text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[12px] font-medium text-[var(--studio-ink-muted)]">
                공개 OG 한 줄 설명 (민감 정보 제외 권장)
              </label>
              {securityConfig?.enabled && (
                <button
                  type="button"
                  onClick={applyMaskToOg}
                  className="text-[12px] font-semibold text-[var(--studio-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>보안 치환 적용</span>
                </button>
              )}
            </div>
            <input
              type="text"
              value={ogDescription}
              maxLength={120}
              onChange={(e) => {
                setOgDescription(e.target.value);
                setHasEditedOg(true);
              }}
              className="w-full px-2.5 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[13.5px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          {/* Minimal KakaoTalk Link Card Mock Preview */}
          <div className="rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] overflow-hidden flex items-stretch">
            <div
              className="w-24 shrink-0 flex flex-col items-center justify-center p-2 text-center border-r border-[var(--studio-border)]"
              style={{
                backgroundColor: currentTheme.previewColors?.bg || '#FBF9F5',
                color: currentTheme.previewColors?.text || '#1C1917',
              }}
            >
              <span className="text-[10px] font-mono opacity-60 tabular-nums">
                {activeSelectedIndices.length}장
              </span>
              <span
                className="text-[12px] font-bold leading-tight mt-1 line-clamp-2"
                style={{ color: activeAccentHex || currentTheme.accentHex || currentTheme.previewColors?.accent }}
              >
                {publicOg.title.slice(0, 12)}
              </span>
            </div>
            <div className="min-w-0 flex-1 px-3 py-2.5">
              <div className="text-[13px] font-semibold text-[var(--studio-ink)] truncate">
                {publicOg.title}
              </div>
              <div className="text-[12px] text-[var(--studio-ink-muted)] truncate mt-0.5">
                {publicOg.description}
              </div>
              <div className="text-[11px] font-mono text-[var(--studio-ink-muted)] mt-1 flex items-center gap-1.5">
                <span className="truncate">kwavemission.org/{slug || '...'}</span>
                {isPinActive && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5 text-[var(--studio-accent)] font-semibold shrink-0">
                      <Lock className="w-3 h-3" /> 본문 PIN
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {publishError && (
            <p className="py-2 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] text-[12.5px] text-[var(--studio-accent)] font-medium">
              {publishError}
            </p>
          )}

          {!publishedUrl ? (
            <button
              type="button"
              disabled={isPublishing || isPinBlocked || !slug.trim()}
              onClick={handlePublishMobile}
              className="w-full min-h-[42px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-[14px] transition-opacity disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>썸네일 및 모바일 링크 생성 중...</span>
                </>
              ) : (
                <>
                  {isPinActive ? <Lock className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                  <span>
                    {isPinActive
                      ? '공개 OG + PIN 보호 모바일 링크 배포'
                      : '카카오톡 모바일 링크 생성 및 배포'}
                  </span>
                </>
              )}
            </button>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                <span className="font-mono text-[12.5px] font-medium text-[var(--studio-accent)] truncate select-all">
                  {publishedUrl}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {publishedLocalUrl && (
                    <a
                      href={publishedLocalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[12px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] inline-flex items-center gap-1 px-2 py-1 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)]"
                    >
                      <span>열기</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPublishedUrl(null);
                      setPublishedLocalUrl(null);
                    }}
                    className="p-1 text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] cursor-pointer"
                    title="다시 배포"
                    aria-label="다시 배포"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="py-2 px-3 rounded-[2px] bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? '링크 복사됨' : '모바일 링크 복사'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQr(publishedUrl)}
                  className="py-2 px-3 rounded-[2px] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                  <span>QR코드</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 3. Ready-to-Paste KakaoTalk Summary Text */}
        <section className="pt-4 border-t border-[var(--studio-border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.75} />
              <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                카카오톡 붙여넣기용 핵심 요약
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleNativeShare}
                className="px-2.5 py-1 rounded-[2px] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-medium text-[var(--studio-ink-secondary)] cursor-pointer whitespace-nowrap"
              >
                공유 창
              </button>
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-2.5 py-1 rounded-[2px] bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {copiedSummary ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSummary ? '복사됨' : '요약 복사'}</span>
              </button>
            </div>
          </div>

          <textarea
            readOnly
            value={summaryMessage}
            rows={5}
            aria-label="카카오톡 핵심 요약 메시지"
            className="w-full px-3 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[12.5px] leading-[1.6] text-[var(--studio-ink-secondary)] resize-none focus:outline-none select-all"
          />
        </section>
      </div>

      {/* RIGHT COLUMN (5 cols): Live Vertical Card Preview & Offline Vertical Exports */}
      <div className="md:col-span-5 min-h-0 overflow-y-auto custom-scrollbar px-5 sm:px-6 py-5 bg-[var(--studio-surface-elevated)] flex flex-col gap-4">
        {/* Ratio & Reader Mode Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center p-0.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)]">
            {(['4:5', '9:16'] as MobileCardRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRatio(r)}
                className={`px-2.5 py-1 rounded-[2px] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  ratio === r
                    ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                {r === '4:5' ? '4:5 카드' : '9:16 세로'}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-0.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)]">
            {(['swipe', 'scroll'] as MobileReaderMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setReaderMode(m)}
                className={`px-2 py-1 rounded-[2px] text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  readerMode === m
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                {m === 'swipe' ? '스와이프' : '스크롤'}
              </button>
            ))}
          </div>
        </div>

        {/* Live Vertical Reflow Card Preview */}
        <div className="flex flex-col items-center gap-2.5">
          <div
            className="border border-[var(--studio-border-strong)] rounded-[2px] overflow-hidden shadow-sm relative"
            style={{
              width: `${previewTargetWidth}px`,
              height: `${previewTargetHeight}px`,
              backgroundColor: currentTheme.previewColors?.bg || '#FBF9F5',
            }}
          >
            {currentPreviewSlide && (
              <div
                style={{
                  width: `${previewDims.width}px`,
                  height: `${previewDims.height}px`,
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <MobileCardRenderer
                  slide={currentPreviewSlide}
                  currentTheme={currentTheme}
                  cardIndex={safePreviewPos}
                  totalCards={activeSelectedIndices.length}
                  ratio={ratio}
                  masterConfig={masterConfig}
                  fontSetId={fontSetId}
                  activeAccentHex={activeAccentHex}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between w-full max-w-[280px]">
            <button
              type="button"
              disabled={safePreviewPos <= 0}
              onClick={() => setPreviewPos((p) => Math.max(0, p - 1))}
              className="w-8 h-8 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-center disabled:opacity-30 cursor-pointer"
              aria-label="이전 카드 미리보기"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[12.5px] font-medium text-[var(--studio-ink-muted)] tabular-nums">
              {String(safePreviewPos + 1).padStart(2, '0')} /{' '}
              {String(activeSelectedIndices.length).padStart(2, '0')} · {previewDims.width}×{previewDims.height}
            </span>
            <button
              type="button"
              disabled={safePreviewPos >= activeSelectedIndices.length - 1}
              onClick={() =>
                setPreviewPos((p) => Math.min(activeSelectedIndices.length - 1, p + 1))
              }
              className="w-8 h-8 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-center disabled:opacity-30 cursor-pointer"
              aria-label="다음 카드 미리보기"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Offline Vertical Export Buttons */}
        <div className="pt-3 border-t border-[var(--studio-border)] space-y-2 mt-auto">
          {exportStatus && (
            <div className="text-[12px] font-medium text-[var(--studio-accent)] flex items-center gap-1.5 pb-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span className="truncate">{exportStatus}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busyMode !== 'none'}
            onClick={handleExportVerticalPngZip}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 py-2 px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[13.5px] font-semibold text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <ImageIcon className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
            <span>세로형 카드뉴스 PNG 묶음 (.zip)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busyMode !== 'none'}
              onClick={handleExportPortraitPdf}
              className="min-h-[38px] flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
              <span>세로형 PDF</span>
            </button>

            <button
              type="button"
              disabled={busyMode !== 'none' || isPinBlocked}
              onClick={handleDownloadMobileHtml}
              className="min-h-[38px] flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink)] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {isPinActive ? (
                <Lock className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
              ) : (
                <FileCode className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
              )}
              <span>모바일 HTML</span>
            </button>
          </div>
          <p className="text-[11.5px] text-[var(--studio-ink-muted)] text-center pt-0.5">
            가로(16:9) 원고를 자동 재배치하여 {activeSelectedIndices.length}장으로 추출합니다.
          </p>
        </div>
      </div>

      {/* Offscreen Precision Capture Stage (only mounted during PNG / PDF / OG capture) */}
      {renderCaptureStage && (
        <div
          ref={captureStageRef}
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: '-12000px',
            pointerEvents: 'none',
            zIndex: -99999,
          }}
        >
          <div ref={ogCardRef} id="kakao-capture-og-card">
            <OgThumbnailCard
              publicOg={publicOg}
              currentTheme={currentTheme}
              activeAccentHex={activeAccentHex}
              fontSetId={fontSetId}
              totalCards={activeSelectedIndices.length}
              isPinProtected={isPinActive}
            />
          </div>
          {activeSelectedIndices.map((slideIdx, cardIdx) => {
            const slide = slides[slideIdx];
            if (!slide) return null;
            return (
              <div key={`${slideIdx}-${ratio}`} id={`kakao-capture-card-${cardIdx}`}>
                <MobileCardRenderer
                  slide={slide}
                  currentTheme={currentTheme}
                  cardIndex={cardIdx}
                  totalCards={activeSelectedIndices.length}
                  ratio={ratio}
                  masterConfig={masterConfig}
                  fontSetId={fontSetId}
                  activeAccentHex={activeAccentHex}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
