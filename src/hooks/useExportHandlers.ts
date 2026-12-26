import { useState, useCallback } from 'react';
import { SlideData, SlideTheme } from '../types';
import { generateNeutralSlug } from '../utils/missionSecurity';

export interface UseExportHandlersParams {
  displaySlides: SlideData[];
  displayDocTitle: string;
  currentTheme: SlideTheme;
  activeAccentHex: string;
  slideFontScale: number;
  effectiveExportHtml: string;
  isPasscodeEnabled: boolean;
  isPasscodeEncryptionActive: boolean;
  isEncryptingHtml: boolean;
  encryptedHtml: string;
  isSecurityEnabled: boolean;
  addToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export function useExportHandlers({
  displaySlides,
  displayDocTitle,
  currentTheme,
  activeAccentHex,
  slideFontScale,
  effectiveExportHtml,
  isPasscodeEnabled,
  isPasscodeEncryptionActive,
  isEncryptingHtml,
  encryptedHtml,
  isSecurityEnabled,
  addToast,
}: UseExportHandlersParams) {
  const [copied, setCopied] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState('');
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [pngProgress, setPngProgress] = useState('');
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [pptxProgress, setPptxProgress] = useState('');

  const handleCopyCode = useCallback(async () => {
    if (isPasscodeEnabled && (!isPasscodeEncryptionActive || isEncryptingHtml || !encryptedHtml)) {
      addToast('error', '열람 비밀번호(4자 이상) 암호화가 완료된 뒤 복사할 수 있습니다.');
      return;
    }
    try {
      await navigator.clipboard.writeText(effectiveExportHtml);
      setCopied(true);
      addToast(
        'success',
        isPasscodeEncryptionActive
          ? 'AES-256-GCM 암호화가 적용된 HTML 코드가 복사되었습니다.'
          : '단일 배포용 HTML 코드가 클립보드에 복사되었습니다.',
        '코드 복사'
      );
      setTimeout(() => setCopied(false), 2400);
    } catch (_) {
      addToast('error', '클립보드 복사 중 오류가 발생했습니다.');
    }
  }, [effectiveExportHtml, isPasscodeEnabled, isPasscodeEncryptionActive, isEncryptingHtml, encryptedHtml, addToast]);

  const handleDownloadFile = useCallback(() => {
    if (isPasscodeEnabled && (!isPasscodeEncryptionActive || isEncryptingHtml || !encryptedHtml)) {
      addToast('error', '열람 비밀번호(4자 이상) 암호화가 완료된 뒤 다운로드할 수 있습니다.');
      return;
    }
    try {
      const blob = new Blob([effectiveExportHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const downloadFilename =
        isSecurityEnabled || isPasscodeEncryptionActive
          ? `${generateNeutralSlug(displayDocTitle)}.html`
          : 'index.html';
      link.href = url;
      link.download = downloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      addToast(
        'success',
        isPasscodeEncryptionActive
          ? `${downloadFilename} (AES-256-GCM 암호화 적용) 다운로드가 시작되었습니다.`
          : `${downloadFilename} 다운로드가 시작되었습니다.`,
        '배포 파일 생성'
      );
    } catch (_) {
      addToast('error', '다운로드 생성 중 오류가 발생했습니다.');
    }
  }, [
    effectiveExportHtml,
    isPasscodeEnabled,
    isPasscodeEncryptionActive,
    isEncryptingHtml,
    encryptedHtml,
    isSecurityEnabled,
    displayDocTitle,
    addToast,
  ]);

  const handleExportToPdf = useCallback(async () => {
    if (displaySlides.length === 0) return;
    try {
      setIsExportingPdf(true);
      setPdfProgress('PDF 엔진 로딩 중...');
      await new Promise((r) => setTimeout(r, 600));

      const { jsPDF } = await import('jspdf');
      const html2canvasModule = await import('html2canvas');
      const html2canvas = (html2canvasModule.default || html2canvasModule) as any;

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [297, 167.06],
      });

      for (let i = 0; i < displaySlides.length; i++) {
        setPdfProgress(`슬라이드 캡처 렌더링 중... (${i + 1}/${displaySlides.length})`);
        const slideEl = document.getElementById(`pdf-slide-page-${i}`);
        if (!slideEl) continue;

        const canvas = await html2canvas(slideEl, {
          scale: 1.5,
          useCORS: true,
          logging: false,
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, 297, 167.06, undefined, 'FAST');
      }

      setPdfProgress('PDF 파일 패키징 중...');
      const cleanTitle = (displaySlides[0]?.title || 'Report_M_Presentation').replace(/[\s/:*?"<>|]/g, '_');
      pdf.save(`${cleanTitle}.pdf`);

      setPdfProgress('PDF 문서 저장이 완료되었습니다!');
      setTimeout(() => {
        setPdfProgress('');
        setIsExportingPdf(false);
      }, 1200);
    } catch (err) {
      console.error(err);
      setIsExportingPdf(false);
      setPdfProgress('');
      addToast('error', 'PDF 추출 중 오류가 발생했습니다.');
    }
  }, [displaySlides, addToast]);

  const handleExportPngZip = useCallback(async () => {
    if (displaySlides.length === 0) return;
    try {
      setIsExportingPng(true);
      setPngProgress('PNG 변환 엔진 로딩 중...');
      await new Promise((r) => setTimeout(r, 600));

      const JSZipModule = await import('jszip');
      const JSZip = (JSZipModule.default || JSZipModule) as unknown as new () => import('jszip');
      const html2canvasModule = await import('html2canvas');
      const html2canvas = (html2canvasModule.default || html2canvasModule) as any;

      const zip = new JSZip();
      const folder = zip.folder('slides');

      for (let i = 0; i < displaySlides.length; i++) {
        setPngProgress(`슬라이드 PNG 변환 중... (${i + 1}/${displaySlides.length})`);
        const slideEl = document.getElementById(`pdf-slide-page-${i}`);
        if (!slideEl) continue;

        const canvas = await html2canvas(slideEl, {
          scale: 1.5,
          useCORS: true,
          logging: false,
        });
        const blob: Blob | null = await new Promise((resolve) =>
          canvas.toBlob((b: Blob | null) => resolve(b), 'image/png')
        );
        if (!blob) continue;

        const rawTitle =
          (displaySlides[i]?.title || `slide_${i + 1}`)
            .replace(/[\s/:*?"<>|]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .slice(0, 40) || `slide_${i + 1}`;
        const fileName = `${String(i + 1).padStart(2, '0')}_${rawTitle}.png`;
        if (folder) folder.file(fileName, blob);
        else zip.file(fileName, blob);
      }

      setPngProgress('ZIP 파일 압축 중...');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const cleanTitle =
        (displayDocTitle || displaySlides[0]?.title || 'Report_M_Slides')
          .replace(/[\s/:*?"<>|]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'Report_M_Slides';

      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cleanTitle}_PNG.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      setPngProgress('완료되었습니다!');
      addToast('success', `총 ${displaySlides.length}장의 슬라이드가 PNG ZIP으로 저장되었습니다.`, 'PNG 일괄 내보내기');
      setTimeout(() => {
        setPngProgress('');
        setIsExportingPng(false);
      }, 1000);
    } catch (err) {
      console.error(err);
      setIsExportingPng(false);
      setPngProgress('');
      addToast('error', 'PNG 일괄 내보내기 중 오류가 발생했습니다.');
    }
  }, [displaySlides, displayDocTitle, addToast]);

  const handleExportPptx = useCallback(async () => {
    if (displaySlides.length === 0) return;
    try {
      setIsExportingPptx(true);
      setPptxProgress('PowerPoint 변환 준비 중...');

      const { exportSlidesToPptx } = await import('../utils/pptxExporter');
      const fileName = await exportSlidesToPptx(displaySlides, currentTheme, {
        title: displayDocTitle || displaySlides[0]?.title || 'Report_M_Presentation',
        accentHexOverride: activeAccentHex,
        slideFontScale,
        onProgress: (msg) => setPptxProgress(msg),
      });

      setPptxProgress('완료되었습니다!');
      addToast(
        'success',
        `${fileName} 파일이 생성되었습니다. PowerPoint에서 텍스트·표·노트를 바로 편집할 수 있습니다.`,
        'PPTX 내보내기'
      );
      setTimeout(() => {
        setPptxProgress('');
        setIsExportingPptx(false);
      }, 1100);
    } catch (err) {
      console.error(err);
      setIsExportingPptx(false);
      setPptxProgress('');
      addToast('error', 'PowerPoint (.pptx) 파일 생성 중 오류가 발생했습니다.');
    }
  }, [displaySlides, currentTheme, displayDocTitle, activeAccentHex, slideFontScale, addToast]);

  const handlePrintVectorPdf = useCallback(() => {
    window.print();
  }, []);

  return {
    copied,
    setCopied,
    isExportingPdf,
    pdfProgress,
    isExportingPng,
    pngProgress,
    isExportingPptx,
    pptxProgress,
    handleCopyCode,
    handleDownloadFile,
    handleExportToPdf,
    handleExportPngZip,
    handleExportPptx,
    handlePrintVectorPdf,
  };
}
