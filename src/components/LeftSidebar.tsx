import React, { useRef, useState, useEffect } from 'react';
import { 
  SquarePen,
  Code2,
  Layers, 
  Sparkles
} from 'lucide-react';
import { SlideData, ExporterConfig, ThemeId } from '../types';
import { findSlideRangeInMarkdown } from '../utils/slideUtils';
import { resizeImageFile } from '../utils/imageUtils';
import { SlideThumbnail } from './SlideThumbnail';
import { RetroTiptapEditor } from './RetroTiptapEditor';
import { SlideActionControls } from './SlideActionControls';
import { analyzeSlideAndRecommendLayout, applyLayoutDirectiveToMarkdown } from '../utils/layoutRecommender';

export interface EditorialLayoutPreset {
  id: string;
  name: string;
  badge: string;
  sample: string;
}

export const EDITORIAL_LAYOUTS: EditorialLayoutPreset[] = [
  {
    id: 'cover',
    name: '타이틀 커버 (Cover)',
    badge: '표지',
    sample: `<!-- layout: cover -->\n# EDITORIAL SLIDE TITLE\n## 서브 타이틀 및 발표 주제\n- 작성자: 발표자\n- 날짜: 2026`
  },
  {
    id: 'agenda',
    name: '아젠다 카탈로그 (Agenda)',
    badge: '목차',
    sample: `<!-- layout: agenda -->\n# AGENDA & INDEX\n## 전체 프레젠테이션 핵심 순서\n\n- 01. EDITORIAL MANIFESTO : 타이포그래피 미니멀리즘 선언\n- 02. SPLIT ARCHITECTURE : 4:6 구조적 분할 설계\n- 03. LOOKBOOK COLLECTION : 3대 핵심 디자인 기둥\n- 04. BENCHMARK METRICS : Lighthouse 100점 달성`
  },
  {
    id: 'quote',
    name: '에디토리얼 매니페스토 (Quote)',
    badge: '선언문',
    sample: `<!-- layout: quote -->\n# MANIFESTO\n## 디자인 철학\n\n> "좋은 디자인은 가능한 한 최소한으로 디자인하는 것이다. 장식을 덜어낼수록 텍스트의 본질이 극대화된다."\n— DIETER RAMS`
  },
  {
    id: 'split',
    name: '4:6 분할 내러티브 (Split)',
    badge: '분할형',
    sample: `<!-- layout: split -->\n# STRUCTURAL DUALITY\n## 비대칭 분할을 통한 시선 유도\n\n좌측의 대형 타이포그래피는 슬라이드의 핵심 주제를 단숨에 각인시키고, 우측의 내러티브 블록은 상세한 논리를 전달합니다.\n\n### ARCHITECTURAL BALANCE\n- 텍스트 밀도에 따라 clamp 기반으로 폰트 크기가 자동 스케일링됩니다.\n- 복잡한 그래픽 요소 없이도 시각적 긴장감과 품격을 부여합니다.\n- 긴 호흡의 문장도 자연스럽게 소화하는 그리드 시스템을 채택했습니다.`
  },
  {
    id: 'lookbook',
    name: '룩북 그리드 컬렉션 (Lookbook)',
    badge: '컬렉션',
    sample: `<!-- layout: lookbook -->\n# LOOKBOOK COLLECTION\n## 에디토리얼 3대 디자인 기둥\n\n- TYPOGRAPHIC DISCIPLINE : 세리프와 산세리프의 섬세한 결합 및 제로-필 원칙 준수\n- ZERO-LATENCY ENGINE : 0ms 브라우저 로컬 퍼스트로 프라이버시와 속도 보장\n- LOSSLESS VECTOR EXPORT : 네이티브 브라우저 인쇄 엔진을 통한 무손실 벡터 PDF 출력`
  },
  {
    id: 'visual-split',
    name: '비주얼 분할 레이아웃 (Image Split)',
    badge: '이미지분할',
    sample: `<!-- layout: visual-split -->\n# ARCHITECTURAL PURITY\n## 감각적인 시각 자료와 텍스트의 조화\n\n![현대 건축 아카이브](https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80)\n\n- 여백과 빛을 통한 공간적 긴장감 형성\n- 무손실 벡터 텍스트와 고해상도 비주얼 결합\n- 슬라이드 뷰포트에 반응형으로 자동 배치`
  },
  {
    id: 'gallery',
    name: '갤러리 그리드 (Multi-Image)',
    badge: '갤러리',
    sample: `<!-- layout: gallery -->\n# EDITORIAL GALLERY\n## 멀티 이미지 자동 반응형 그리드\n\n![컬렉션 01 - 미니멀 인테리어](https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80)\n![컬렉션 02 - 건축 조형미](https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80)`
  },
  {
    id: 'two-column',
    name: '2열 비교 대조 (Two-Column)',
    badge: '2열분할',
    sample: `<!-- layout: two-column -->\n# 2열 비교 분석\n## 현재 단계와 미래 전략 대비\n\n### 현재 단계\n- 불필요한 시각적 노이즈\n- 무거운 런타임 및 외부 렌더링 지연\n\n### 미래 전략\n- 0ms 초고속 마크다운 에디터\n- 단일 HTML 영구 독립 배포`
  },
  {
    id: 'stats',
    name: '핵심 지표 카드 (Stats)',
    badge: '수치통계',
    sample: `<!-- layout: stats -->\n# 핵심 성과 지표\n## 숫자로 증명하는 압도적 결과\n\n- 100/100 : Lighthouse 웹 표준 점수\n- 0ms : API 대기 시간 (Zero-Latency)\n- 100% : 로컬 프라이버시 보장\n- 1-FILE : 단일 HTML 배포`
  },
  {
    id: 'list',
    name: '넘버드 리스트 (List)',
    badge: '목록',
    sample: `<!-- layout: list -->\n# 3대 핵심 추진 원칙\n## 효율성과 가독성을 극대화하는 규칙\n\n- 첫째, 불필요한 시각적 장식 전면 배제\n- 둘째, 완벽한 오프라인 작동성 및 로컬 보존\n- 셋째, 타이포그래피 중심의 고품격 가독성`
  },
  {
    id: 'terminal',
    name: '아키텍처 명세 (Specification)',
    badge: '명세서',
    sample: `<!-- layout: terminal -->\n# ARCHITECTURE SPECIFICATION\n## 시스템 상태 및 구조 분석\n— CORE: High-Typographic Minimal Architecture\n— PERFORMANCE: 0ms Local-First Execution\n— RUNTIME: Pure Browser Standalone`
  }
];

export interface LeftSidebarProps {
  activeTab: string;
  setActiveTab: (val: string) => void;
  markdown: string;
  setMarkdown: React.Dispatch<React.SetStateAction<string>>;
  slides: SlideData[];
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number) => void;
  handleAddSlide: (templateId?: string) => void;
  onAddSlideAfter?: (idx: number) => void;
  onDuplicateSlide?: (idx: number) => void;
  onDeleteSlide?: (idx: number) => void;
  onMoveSlideUp?: (idx: number) => void;
  onMoveSlideDown?: (idx: number) => void;
  saveStatus: string;
  fileInputRef?: React.RefObject<HTMLInputElement | null>;
  textImportRef: React.RefObject<HTMLInputElement | null>;
  handleFileImport?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleTextImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  moveSlide: (from: number, to: number) => void;
  activeSlide?: SlideData;
  draggedIdx: number | null;
  dragOverIdx: number | null;
  handleDragStart: (e: React.DragEvent, idx: number) => void;
  handleDragOver: (e: React.DragEvent, idx: number) => void;
  handleDragEnd: () => void;
  handleDrop: (e: React.DragEvent, idx: number) => void;
  exportConfig?: ExporterConfig;
  setExportConfig?: React.Dispatch<React.SetStateAction<ExporterConfig>>;
  setShowHtmlPreview?: (val: boolean) => void;
  handleExportToPdf?: () => void;
  isExportingPdf?: boolean;
  pdfProgress?: string;
  handleCopyCode?: () => void;
  copied?: boolean;
  handleDownloadFile?: () => void;
  downloadMsg?: string;
  onApplyLayoutToCurrent?: (layoutId: string, sampleMarkdown?: string) => void;
  currentThemeId?: ThemeId;
  onChangeTheme?: (themeId: ThemeId) => void;
  onToggleSidebar?: () => void;
}

export function LeftSidebar({
  activeTab, setActiveTab,
  markdown, setMarkdown,
  slides, currentSlideIdx, setCurrentSlideIdx,
  handleAddSlide: _handleAddSlide,
  onAddSlideAfter,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlideUp,
  onMoveSlideDown,
  saveStatus: _saveStatus,
  moveSlide,
  draggedIdx, dragOverIdx, handleDragStart, handleDragOver, handleDragEnd, handleDrop,
  currentThemeId = 'sacred-ivory',
  onApplyLayoutToCurrent,
  onToggleSidebar: _onToggleSidebar,
}: LeftSidebarProps) {

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const activeCardRef = useRef<HTMLDivElement | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSlide = slides[currentSlideIdx];

  // 현재 활성 슬라이드의 텍스트 양과 구조를 분석한 추천 레이아웃
  const currentRecommendation = analyzeSlideAndRecommendLayout(activeSlide, currentSlideIdx);

  // 모든 슬라이드의 대본을 분석하여 일괄 자동 레이아웃 최적화
  const handleBatchAutoOptimizeLayouts = () => {
    let updatedMd = markdown;
    for (let i = 0; i < slides.length; i++) {
      const rec = analyzeSlideAndRecommendLayout(slides[i], i);
      updatedMd = applyLayoutDirectiveToMarkdown(updatedMd, i, rec.layoutId);
    }
    setMarkdown(updatedMd);
    showToast(`전체 ${slides.length}개 슬라이드의 레이아웃이 자동 최적화되었습니다.`);
  };

  // Guarantee that activeTab is restricted to the 3 primary tabs
  useEffect(() => {
    if (activeTab === 'editor') {
      setActiveTab('visual');
    } else if (activeTab !== 'visual' && activeTab !== 'markdown' && activeTab !== 'slides' && activeTab !== 'navigation') {
      setActiveTab('visual');
    }
  }, [activeTab, setActiveTab]);

  // Auto-scroll to selected slide card
  useEffect(() => {
    if ((activeTab === 'slides' || activeTab === 'navigation') && activeCardRef.current) {
      activeCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [currentSlideIdx, activeTab]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  // Update only the current active slide's block in the full markdown text
  const handleUpdateActiveSlideMarkdown = (newSlideBlock: string) => {
    const range = findSlideRangeInMarkdown(markdown, currentSlideIdx);
    const before = markdown.substring(0, range.start);
    const after = markdown.substring(range.end);
    const updated = before + newSlideBlock.trim() + after;
    setMarkdown(updated);
  };

  // Cursor tracking in raw markdown editor
  const handleEditorCursorMove = () => {
    if (!editorRef.current) return;
    const cursor = editorRef.current.selectionStart;
    const textBeforeCursor = markdown.substring(0, cursor);
    const numSlidesBefore = (textBeforeCursor.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/)).length - 1;
    setCurrentSlideIdx(Math.max(0, Math.min(slides.length - 1, numSlidesBefore)));
  };

  // Format insertion in raw markdown
  const applyMarkdownFormat = (prefix: string, suffix: string = '', defaultText: string = '') => {
    const textarea = editorRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = textarea.value;
    const selectedText = currentText.substring(start, end);
    const textToInsert = selectedText || defaultText;

    const newText = currentText.substring(0, start) + prefix + textToInsert + suffix + currentText.substring(end);
    setMarkdown(newText);

    setTimeout(() => {
      textarea.focus();
      const newCursorStart = start + prefix.length;
      const newCursorEnd = newCursorStart + textToInsert.length;
      textarea.setSelectionRange(
        selectedText ? newCursorStart : newCursorEnd,
        newCursorEnd
      );
      handleEditorCursorMove();
    }, 0);
  };

  // Drag and drop image upload in markdown
  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const tempText = '\n![이미지 처리 중...]()\n';
    applyMarkdownFormat(tempText, '', '');
    try {
      const dataUrl = await resizeImageFile(file, 1200);
      const textarea = editorRef.current;
      if (!textarea) return;
      const currentText = textarea.value;
      const newText = currentText.replace(tempText, `\n![업로드된 이미지](${dataUrl})\n`);
      setMarkdown(newText);
      showToast('이미지가 마크다운에 삽입되었습니다.');
    } catch (error) {
      console.error('Image processing failed:', error);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          break;
        }
      }
    }
  };

  // Insert new slide immediately after idx
  const handleInsertSlideAfter = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddSlideAfter) {
      onAddSlideAfter(idx);
    } else {
      const newSlidePattern = `<!-- layout: split -->\n# 새로운 슬라이드\n## 부제목을 입력하세요\n\n- 첫 번째 핵심 전략\n- 두 번째 핵심 전략\n- 세 번째 핵심 전략\n`;
      const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
      blocks.splice(idx + 1, 0, newSlidePattern.trim());
      setMarkdown(blocks.join('\n\n---\n\n'));
      setCurrentSlideIdx(idx + 1);
      showToast('새 슬라이드가 추가되었습니다.');
    }
  };

  // Duplicate slide
  const handleDuplicateSlide = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDuplicateSlide) {
      onDuplicateSlide(idx);
    } else {
      if (!slides[idx]) return;
      const slideToCopy = slides[idx].rawText.trim();
      const blocks = slides.map(s => s.rawText.trim());
      blocks.splice(idx + 1, 0, slideToCopy);
      setMarkdown(blocks.join('\n\n---\n\n'));
      setCurrentSlideIdx(idx + 1);
      showToast(`슬라이드 #${idx + 1}이(가) 복제되었습니다.`);
    }
  };

  // Delete slide
  const handleDeleteSlide = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteSlide) {
      onDeleteSlide(idx);
    } else {
      if (slides.length <= 1) {
        showToast('최소 1개의 슬라이드가 유지되어야 합니다.');
        return;
      }
      const updated = slides.filter((_, i) => i !== idx);
      setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
      if (currentSlideIdx >= updated.length) {
        setCurrentSlideIdx(updated.length - 1);
      } else if (currentSlideIdx === idx && idx > 0) {
        setCurrentSlideIdx(idx - 1);
      }
      showToast('슬라이드가 삭제되었습니다.');
    }
  };

  // Move slide up
  const handleMoveSlideUp = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMoveSlideUp) {
      onMoveSlideUp(idx);
    } else if (moveSlide && idx > 0) {
      moveSlide(idx, idx - 1);
      showToast('슬라이드가 위로 이동했습니다.');
    }
  };

  // Move slide down
  const handleMoveSlideDown = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMoveSlideDown) {
      onMoveSlideDown(idx);
    } else if (moveSlide && idx < slides.length - 1) {
      moveSlide(idx, idx + 1);
      showToast('슬라이드가 아래로 이동했습니다.');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#121316] text-[#a6a199] font-sans select-none">
      
      {/* Toast Alert Banner */}
      {toastMsg && (
        <div className="bg-[#18191d] border-b border-neutral-800 text-[#c8a97e] px-3 py-1.5 text-center text-[11px] font-mono tracking-wider animate-in fade-in slide-in-from-top duration-150 flex items-center justify-center gap-1.5 shrink-0">
          <span className="w-1 h-1 rounded-full bg-[#c8a97e]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. Left Navigation Tab Bar: [비주얼 편집] [마크다운 소스] [슬라이드] (Icon-only Minimalist Buttons) */}
      <div className="flex items-center justify-between border-b border-neutral-800 bg-[#0e0f12] px-2.5 py-1.5 shrink-0 gap-2">
        <div className="flex items-center gap-1 bg-neutral-900/90 p-0.5 rounded-lg border border-neutral-800">
          {/* Tab 1: 비주얼 편집 (Visual Editor) */}
          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'visual'
                ? 'bg-stone-800 text-[#c8a97e] shadow-xs border border-stone-700/50'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40 border border-transparent'
            }`}
            title="비주얼 편집"
            aria-label="비주얼 편집"
          >
            <SquarePen className="w-4 h-4" />
          </button>

          {/* Tab 2: 마크다운 소스 (Markdown Source) */}
          <button
            type="button"
            onClick={() => setActiveTab('markdown')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'markdown'
                ? 'bg-stone-800 text-[#c8a97e] shadow-xs border border-stone-700/50'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40 border border-transparent'
            }`}
            title="마크다운 소스"
            aria-label="마크다운 소스"
          >
            <Code2 className="w-4 h-4" />
          </button>

          {/* Tab 3: 슬라이드 (Slides) */}
          <button
            type="button"
            onClick={() => setActiveTab('slides')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'slides' || activeTab === 'navigation'
                ? 'bg-stone-800 text-[#c8a97e] shadow-xs border border-stone-700/50'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40 border border-transparent'
            }`}
            title="슬라이드"
            aria-label="슬라이드"
          >
            <Layers className="w-4 h-4" />
          </button>
        </div>

        {/* Current Slide Indicator */}
        <div className="flex items-center gap-1 px-1.5 text-[11px] text-stone-400 font-mono tabular-nums">
          <span className="text-[#c8a97e] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
          <span className="text-stone-600">/</span>
          <span>{String(slides.length).padStart(2, '0')}</span>
        </div>
      </div>

      {/* 2. Tab Contents */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#121316]">
        
        {/* ===================== TAB 1: Visual Editor (비주얼 편집) ===================== */}
        {activeTab === 'visual' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            <div className="flex-1 flex flex-col min-h-0 rounded-lg border border-neutral-800 overflow-hidden bg-neutral-900/30">
              <RetroTiptapEditor
                activeSlide={activeSlide}
                onUpdateSlideContent={handleUpdateActiveSlideMarkdown}
                currentThemeId={currentThemeId}
                slideIndex={currentSlideIdx}
                onApplyLayoutToCurrent={(layoutId) => {
                  if (onApplyLayoutToCurrent) {
                    onApplyLayoutToCurrent(layoutId);
                  } else {
                    const updatedMd = applyLayoutDirectiveToMarkdown(markdown, currentSlideIdx, layoutId);
                    setMarkdown(updatedMd);
                  }
                  showToast(`'${layoutId}' 레이아웃이 적용되었습니다.`);
                }}
              />
            </div>
          </div>
        )}

        {/* ===================== TAB 2: Markdown Source (마크다운 소스) ===================== */}
        {activeTab === 'markdown' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            <div className="flex-1 flex flex-col min-h-0 bg-[#111111] border border-neutral-800 rounded-lg overflow-hidden">
              
              {/* Fast Syntax Quick Bar with Smart Layout Recommendation */}
              <div className="h-7 px-2.5 bg-neutral-900/80 border-b border-neutral-800 flex items-center justify-between text-[11px] select-none shrink-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('**', '**', '강조')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white font-bold cursor-pointer"
                    title="굵게 (Bold)"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white italic cursor-pointer"
                    title="기울임 (Italic)"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('# ', '', '제목')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white cursor-pointer font-medium"
                    title="H1 대제목"
                  >
                    H1
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white cursor-pointer font-medium"
                    title="H2 중제목"
                  >
                    H2
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white cursor-pointer"
                    title="글머리 기호 (List)"
                  >
                    •
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')}
                    className="px-2 py-0.5 rounded bg-stone-800/90 hover:bg-stone-700 text-stone-200 border border-neutral-700 text-[10px] cursor-pointer font-mono"
                    title="새 슬라이드 분할 구분자 (---)"
                  >
                    + 구분자 (---)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Smart Layout Quick Apply in Markdown Mode */}
                  <button
                    type="button"
                    onClick={() => {
                      if (onApplyLayoutToCurrent) {
                        onApplyLayoutToCurrent(currentRecommendation.layoutId);
                      } else {
                        const updatedMd = applyLayoutDirectiveToMarkdown(markdown, currentSlideIdx, currentRecommendation.layoutId);
                        setMarkdown(updatedMd);
                      }
                      showToast(`'${currentRecommendation.name.split('(')[0].trim()}' 레이아웃이 적용되었습니다.`);
                    }}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#c8a97e]/15 hover:bg-[#c8a97e]/30 text-[#f5ede0] border border-[#c8a97e]/40 text-[10px] cursor-pointer transition-colors"
                    title={`대본 구조 분석 추천 레이아웃 적용: ${currentRecommendation.name} (${currentRecommendation.reason})`}
                  >
                    <Sparkles className="w-2.5 h-2.5 text-[#c8a97e]" />
                    <span className="font-mono text-[#c8a97e] font-semibold">{currentRecommendation.confidence}%</span>
                    <span className="font-medium text-stone-200">{currentRecommendation.name.split('(')[0].trim()}</span>
                  </button>

                  <span className="text-[10px] text-stone-500 font-mono">
                    {markdown.length}자
                  </span>
                </div>
              </div>

              {/* Markdown Source Textarea */}
              <textarea
                ref={editorRef}
                value={markdown}
                onChange={(e) => {
                  setMarkdown(e.target.value);
                }}
                onKeyUp={handleEditorCursorMove}
                onClick={handleEditorCursorMove}
                onPaste={handlePaste}
                placeholder="마크다운 대본을 작성하세요. '---' 로 슬라이드가 분할됩니다."
                className="flex-1 w-full bg-[#111111] text-[#f3efe6] p-3 font-mono text-xs leading-relaxed resize-none focus:outline-none custom-scrollbar select-text selection:bg-[#c8a97e]/30 selection:text-white"
                spellCheck={false}
              />
            </div>
          </div>
        )}

        {/* ===================== TAB 3: SlideListPane (슬라이드) ===================== */}
        {(activeTab === 'slides' || activeTab === 'navigation') && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            
            {/* Header: Slide Count + Actions */}
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800 shrink-0">
              <div className="flex items-center gap-1.5 text-xs text-stone-400 font-mono">
                <span className="text-stone-300 font-medium tracking-wider">PLATES</span>
                <span className="text-[#c8a97e] font-semibold">({slides.length})</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleBatchAutoOptimizeLayouts}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#c8a97e]/15 hover:bg-[#c8a97e]/25 border border-[#c8a97e]/35 text-[11px] text-[#f5ede0] cursor-pointer transition-colors"
                  title="모든 슬라이드의 마크다운 대본 구조와 텍스트 양을 분석하여 최적의 레이아웃을 일괄 추천 및 적용합니다"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />
                  <span>전체 자동 최적화</span>
                </button>
              </div>
            </div>

            {/* Plate Item Cards List */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
              {slides.map((s, idx) => {
                const isSelected = idx === currentSlideIdx;
                const isDragging = draggedIdx === idx;
                const isOver = dragOverIdx === idx;

                return (
                  <div
                    key={s.id || idx}
                    ref={isSelected ? activeCardRef : null}
                    draggable
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDragEnd={handleDragEnd}
                    onDrop={(e) => handleDrop(e, idx)}
                    onClick={() => setCurrentSlideIdx(idx)}
                    className={`p-2.5 rounded-lg border-l-2 cursor-pointer relative group ${
                      isSelected
                        ? 'bg-stone-800 text-stone-100 border-amber-600'
                        : 'bg-transparent text-stone-400 hover:bg-stone-850 hover:text-stone-200 border-transparent'
                    } ${isDragging ? 'opacity-30' : ''} ${isOver ? 'border-amber-600 bg-stone-800' : ''}`}
                  >
                    {/* Plate Metadata Header */}
                    <div className="flex items-center justify-between text-[11px] mb-2 px-0.5">
                      <div className="flex items-center gap-2 font-mono">
                        <span className={`text-xs tabular-nums font-semibold tracking-wide ${isSelected ? 'text-[#c8a97e]' : 'text-stone-400'}`}>
                          PLATE {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-white/20 select-none">·</span>
                        <span className="text-[10px] text-stone-400 font-mono uppercase tracking-[0.16em] truncate max-w-[120px]">
                          {s.type}
                        </span>
                      </div>
                      <SlideActionControls
                        size="sidebar"
                        onAdd={(e) => handleInsertSlideAfter(idx, e)}
                        onDuplicate={(e) => handleDuplicateSlide(idx, e)}
                        onMoveUp={(e) => handleMoveSlideUp(idx, e)}
                        onMoveDown={(e) => handleMoveSlideDown(idx, e)}
                        onDelete={(e) => handleDeleteSlide(idx, e)}
                        canMoveUp={idx > 0}
                        canMoveDown={idx < slides.length - 1}
                        canDelete={slides.length > 1}
                      />
                    </div>

                    <SlideThumbnail slide={s} themeId={currentThemeId} isActive={isSelected} />

                    <div className="mt-2 px-0.5">
                      <div className={`text-xs font-medium truncate tracking-tight ${isSelected ? 'text-stone-100' : 'text-stone-300 group-hover:text-stone-200'}`}>
                        {s.title || '무제 슬라이드'}
                      </div>
                      {s.subtitle && (
                        <div className="text-[11px] text-stone-500 truncate mt-0.5 font-normal">
                          {s.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
