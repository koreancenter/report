import React, { useRef, useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Plus, 
  Eye, 
  Copy, 
  Layers, 
  Check, 
  Trash2, 
  FileCode, 
  Columns, 
  Bold, 
  Italic, 
  Heading1, 
  Heading2, 
  Heading3, 
  List, 
  Code, 
  Palette, 
  Shapes, 
  Terminal, 
  CopyCheck,
  SplitSquareVertical,
  Sliders,
  CheckCircle2,
  Tv,
  ListOrdered,
  Sparkles,
  Search,
  X,
  LayoutGrid
} from 'lucide-react';
import { SlideData, ExporterConfig, ThemeId, SlideMasterConfig, DEFAULT_MASTER_CONFIG, MasterLogoPosition, MasterPageNumberPosition, MasterPageNumberFormat, MasterFontFamily } from '../types';
import { getSlideCategory, findSlideRangeInMarkdown } from '../utils/slideUtils';
import { resizeImageFile } from '../utils/imageUtils';
import { MASTER_FONTS } from '../utils/masterUtils';
import { TRANSITION_PRESETS, SPEED_PRESETS } from '../utils/transitionVariants';
import { 
  SLIDE_ICONS, 
  SLIDE_ICON_LIST, 
  ICON_CATEGORIES, 
  SlideIconSvg, 
  IconCategory 
} from '../utils/slideIcons';
import { SlideThumbnail } from './SlideThumbnail';
import { RetroTiptapEditor } from './RetroTiptapEditor';
import { SLIDE_THEMES } from '../exporter';

export interface LeftSidebarProps {
  activeTab: string;
  setActiveTab: (val: string) => void;
  markdown: string;
  setMarkdown: React.Dispatch<React.SetStateAction<string>>;
  slides: SlideData[];
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number) => void;
  handleAddSlide: (templateId?: string) => void;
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
  setShowHtmlPreview: (val: boolean) => void;
  handleExportToPdf: () => void;
  isExportingPdf: boolean;
  pdfProgress: string;
  handleCopyCode: () => void;
  copied: boolean;
  handleDownloadFile: () => void;
  downloadMsg?: string;
  onApplyLayoutToCurrent?: (layoutId: string, sampleMarkdown?: string) => void;
  currentThemeId?: ThemeId;
  onChangeTheme?: (themeId: ThemeId) => void;
  masterConfig?: SlideMasterConfig;
  setMasterConfig?: React.Dispatch<React.SetStateAction<SlideMasterConfig>>;
  onOpenMasterModal?: () => void;
  onGenerateTocSlide?: () => void;
  onOpenAgendaGenerator?: () => void;
  autoSyncToc?: boolean;
  onToggleAutoSyncToc?: (enabled: boolean) => void;
  onAddSlideAfter?: (idx?: number) => void;
  onDuplicateSlide?: (idx?: number) => void;
  onDeleteSlide?: (idx?: number) => void;
  onMoveSlideUp?: (idx?: number) => void;
  onMoveSlideDown?: (idx?: number) => void;
  onToggleSidebar?: () => void;
  onOpenImageGallery?: () => void;
}

export function LeftSidebar({
  activeTab, setActiveTab,
  markdown, setMarkdown,
  slides, currentSlideIdx, setCurrentSlideIdx,
  handleAddSlide,
  saveStatus,
  textImportRef, handleTextImport, moveSlide,
  draggedIdx, dragOverIdx, handleDragStart, handleDragOver, handleDragEnd, handleDrop,
  setShowHtmlPreview,
  handleExportToPdf, isExportingPdf, pdfProgress, handleCopyCode, copied, handleDownloadFile,
  onApplyLayoutToCurrent,
  currentThemeId = 'sacred-ivory',
  onChangeTheme,
  masterConfig,
  setMasterConfig,
  onOpenMasterModal,
  onGenerateTocSlide,
  onOpenAgendaGenerator,
  exportConfig,
  setExportConfig,
  autoSyncToc = true,
  onToggleAutoSyncToc
}: LeftSidebarProps) {

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const activeCardRef = useRef<HTMLDivElement | null>(null);
  const [editorMode, setEditorMode] = useState<'tiptap' | 'markdown' | 'split'>('tiptap');
  const [timelineViewMode, setTimelineViewMode] = useState<'outline' | 'thumbnail'>('outline');
  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [selectedIconCategory, setSelectedIconCategory] = useState<IconCategory | 'all'>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSlide = slides[currentSlideIdx];

  // Auto-scroll to selected slide card
  useEffect(() => {
    if (activeTab === 'navigation' && activeCardRef.current) {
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

  // Duplicate slide
  const handleDuplicateSlide = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!slides[idx]) return;
    const slideToCopy = slides[idx].rawText.trim();
    const blocks = slides.map(s => s.rawText.trim());
    blocks.splice(idx + 1, 0, slideToCopy);
    setMarkdown(blocks.join('\n\n---\n\n'));
    setCurrentSlideIdx(idx + 1);
    showToast(`슬라이드 #${idx + 1}이(가) 복제되었습니다.`);
  };

  // Delete slide
  const handleDeleteSlide = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) {
      showToast('최소 1개의 슬라이드가 유지되어야 합니다.');
      return;
    }
    const updated = slides.filter((_, i) => i !== idx);
    setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
    if (currentSlideIdx >= updated.length) {
      setCurrentSlideIdx(updated.length - 1);
    }
    showToast(`슬라이드가 삭제되었습니다.`);
  };

  // Icon insert
  const filteredIcons = SLIDE_ICON_LIST.filter(icon => {
    const matchesCategory = selectedIconCategory === 'all' || icon.category === selectedIconCategory;
    if (!matchesCategory) return false;
    if (!iconSearchTerm.trim()) return true;
    const term = iconSearchTerm.toLowerCase().trim();
    return (
      icon.name.toLowerCase().includes(term) ||
      icon.id.toLowerCase().includes(term) ||
      icon.keywords.some(k => k.toLowerCase().includes(term))
    );
  });

  const handleInsertIcon = (iconId: string) => {
    const token = `:${iconId}: `;
    applyMarkdownFormat(token, '', '');
    showToast(`:${iconId}: 아이콘 삽입됨`);
  };

  // Luxury theme color swatches for visual preview
  const THEME_SWATCHES: Record<string, { bg: string; text: string; accent: string; border: string }> = {
    'sacred-ivory': { bg: '#faf7f0', text: '#2a2723', accent: '#b45309', border: '#e6decb' },
    'deep-mission': { bg: '#1b0d14', text: '#f4efeb', accent: '#d4af37', border: '#381c2d' },
    'dark-obsidian': { bg: '#090b0d', text: '#f8fafc', accent: '#f5c75d', border: '#1c2433' },
    'swiss-light': { bg: '#ffffff', text: '#111111', accent: '#e11d48', border: '#e2e8f0' },
    'modern-business': { bg: '#f8fafc', text: '#111827', accent: '#1e3a8a', border: '#cbd5e1' },
    'cosmic-slate': { bg: '#15191e', text: '#f1f5f9', accent: '#38bdf8', border: '#253245' },
  };

  // Editorial preset layouts list
  const EDITORIAL_LAYOUTS = [
    {
      id: 'cover',
      name: '타이틀 커버 (Cover)',
      desc: '대형 헤드라인과 작성자 메타 정보',
      badge: '표지',
      sample: `<!-- layout: cover -->\n# EDITORIAL SLIDE TITLE\n## 서브 타이틀 및 발표 주제\n- 작성자: 발표자\n- 날짜: 2026`
    },
    {
      id: 'agenda',
      name: '아젠다 카탈로그 (Agenda)',
      desc: '넘버드 목차 및 챕터별 아웃라인',
      badge: '목차',
      sample: `<!-- layout: agenda -->\n# AGENDA & INDEX\n## 전체 프레젠테이션 핵심 순서\n\n- 01. EDITORIAL MANIFESTO : 타이포그래피 미니멀리즘 선언\n- 02. SPLIT ARCHITECTURE : 4:6 구조적 분할 설계\n- 03. LOOKBOOK COLLECTION : 3대 핵심 디자인 기둥\n- 04. BENCHMARK METRICS : Lighthouse 100점 달성`
    },
    {
      id: 'quote',
      name: '에디토리얼 매니페스토 (Quote)',
      desc: '핵심 인용구 및 철학 선언문 블록',
      badge: '선언문',
      sample: `<!-- layout: quote -->\n# MANIFESTO\n## 디자인 철학\n\n> "좋은 디자인은 가능한 한 최소한으로 디자인하는 것이다. 장식을 덜어낼수록 텍스트의 본질이 극대화된다."\n— DIETER RAMS`
    },
    {
      id: 'split',
      name: '4:6 비대칭 분할 (Split)',
      desc: '좌측 헤드라인과 우측 내러티브 본문',
      badge: '분할형',
      sample: `<!-- layout: split -->\n# STRUCTURAL DUALITY\n## 비대칭 분할을 통한 시선 유도\n\n좌측의 대형 타이포그래피는 슬라이드의 핵심 주제를 단숨에 각인시키고, 우측의 내러티브 블록은 상세한 논리를 전달합니다.\n\n### ARCHITECTURAL BALANCE\n- 텍스트 밀도에 따라 clamp 기반으로 폰트 크기가 자동 스케일링됩니다.\n- 복잡한 그래픽 요소 없이도 시각적 긴장감과 품격을 부여합니다.\n- 긴 호흡의 문장도 자연스럽게 소화하는 그리드 시스템을 채택했습니다.`
    },
    {
      id: 'lookbook',
      name: '룩북 그리드 컬렉션 (Lookbook)',
      desc: '3대 디자인 기둥 카드 큐레이션',
      badge: '컬렉션',
      sample: `<!-- layout: lookbook -->\n# LOOKBOOK COLLECTION\n## 에디토리얼 3대 디자인 기둥\n\n- TYPOGRAPHIC DISCIPLINE : 세리프와 산세리프의 섬세한 결합 및 제로-필 원칙 준수\n- ZERO-LATENCY ENGINE : 0ms 브라우저 로컬 퍼스트로 프라이버시와 속도 보장\n- LOSSLESS VECTOR EXPORT : 네이티브 브라우저 인쇄 엔진을 통한 무손실 벡터 PDF 출력`
    },
    {
      id: 'visual-split',
      name: '비주얼 분할 레이아웃 (Image Split)',
      desc: '고해상도 이미지와 텍스트의 조화',
      badge: '이미지분할',
      sample: `<!-- layout: visual-split -->\n# ARCHITECTURAL PURITY\n## 감각적인 시각 자료와 텍스트의 조화\n\n![현대 건축 아카이브](https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80)\n\n- 여백과 빛을 통한 공간적 긴장감 형성\n- 무손실 벡터 텍스트와 고해상도 비주얼 결합\n- 슬라이드 뷰포트에 반응형으로 자동 배치`
    },
    {
      id: 'gallery',
      name: '갤러리 그리드 (Multi-Image)',
      desc: '멀티 이미지 자동 반응형 그리드',
      badge: '갤러리',
      sample: `<!-- layout: gallery -->\n# EDITORIAL GALLERY\n## 멀티 이미지 자동 반응형 그리드\n\n![컬렉션 01 - 미니멀 인테리어](https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80)\n![컬렉션 02 - 건축 조형미](https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80)`
    },
    {
      id: 'two-column',
      name: '2열 비교 대조 (Two-Column)',
      desc: '좌우 2열 대비를 통한 구조적 비교',
      badge: '2열분할',
      sample: `<!-- layout: two-column -->\n# 2열 비교 분석\n## 현재 단계와 미래 전략 대비\n\n### 현재 단계\n- 불필요한 시각적 노이즈\n- 무거운 런타임 및 외부 렌더링 지연\n\n### 미래 전략\n- 0ms 초고속 마크다운 에디터\n- 단일 HTML 영구 독립 배포`
    },
    {
      id: 'stats',
      name: '핵심 지표 카드 (Stats)',
      desc: '숫자와 KPI로 증명하는 지표 카드',
      badge: '수치통계',
      sample: `<!-- layout: stats -->\n# 핵심 성과 지표\n## 숫자로 증명하는 압도적 결과\n\n- 100/100 : Lighthouse 웹 표준 점수\n- 0ms : API 대기 시간 (Zero-Latency)\n- 100% : 로컬 프라이버시 보장\n- 1-FILE : 단일 HTML 배포`
    },
    {
      id: 'list',
      name: '넘버드 리스트 (List)',
      desc: '체계적인 원칙과 순차 항목 리스트',
      badge: '목록',
      sample: `<!-- layout: list -->\n# 3대 핵심 추진 원칙\n## 효율성과 가독성을 극대화하는 규칙\n\n- 첫째, 불필요한 시각적 장식 전면 배제\n- 둘째, 완벽한 오프라인 작동성 및 로컬 보존\n- 셋째, 타이포그래피 중심의 고품격 가독성`
    },
    {
      id: 'terminal',
      name: '아키텍처 명세 (Specification)',
      desc: '시스템 상태 및 구조 분석 명세 블록',
      badge: '명세서',
      sample: `<!-- layout: terminal -->\n# ARCHITECTURE SPECIFICATION\n## 시스템 상태 및 구조 분석\n— CORE: High-Typographic Minimal Architecture\n— PERFORMANCE: 0ms Local-First Execution\n— RUNTIME: Pure Browser Standalone`
    }
  ];

  const hasAgendaSlide = slides.some(s => 
    s.type === 'agenda' || 
    s.type === 'toc' || 
    s.layoutPreset === 'agenda' || 
    s.layoutPreset === 'toc' || 
    s.category?.toUpperCase() === 'AGENDA' ||
    /^(목차|AGENDA|INDEX|TABLE OF CONTENTS)/i.test(s.title?.trim() || '')
  );

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-[#0c1017] text-[#cbd5e1] font-mono select-none">
      
      {/* Floating Micro-Toast (Zero Layout Shift) */}
      {toastMsg && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#18202d]/95 border border-[#344258] text-stone-200 text-xs font-sans shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
          <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Navigation Tab Bar: Luxury 3-Tab Segmented Control */}
      <div className="flex border-b border-[#1c222e] bg-[#0c1017] p-1.5 gap-1 shrink-0 select-none">
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
            activeTab === 'editor'
              ? 'bg-[#18202c] text-stone-100 shadow-sm border border-[#2b3749]'
              : 'text-stone-400 hover:text-stone-200 hover:bg-[#121620] border border-transparent'
          }`}
          title="위지윅 및 마크다운 편집기"
        >
          <FileText className="w-3.5 h-3.5 text-stone-400" />
          <span>에디터</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('navigation')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
            activeTab === 'navigation'
              ? 'bg-[#18202c] text-stone-100 shadow-sm border border-[#2b3749]'
              : 'text-stone-400 hover:text-stone-200 hover:bg-[#121620] border border-transparent'
          }`}
          title="슬라이드 목록 및 순서 관리"
        >
          <Layers className="w-3.5 h-3.5 text-stone-400" />
          <span>슬라이드</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-stone-800 text-amber-300 font-mono">
            {slides.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('theme')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
            activeTab === 'theme' || activeTab === 'master'
              ? 'bg-[#18202c] text-stone-100 shadow-sm border border-[#2b3749]'
              : 'text-stone-400 hover:text-stone-200 hover:bg-[#121620] border border-transparent'
          }`}
          title="테마, 레이아웃 및 슬라이드 마스터 서식"
        >
          <Palette className="w-3.5 h-3.5 text-stone-400" />
          <span>스타일 & 마스터</span>
        </button>

        {activeTab === 'exporter' && (
          <button
            type="button"
            onClick={() => setActiveTab('exporter')}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-lg bg-[#18202c] text-amber-300 shadow-sm border border-amber-400/40 cursor-pointer"
            title="독립형 배포 및 내보내기"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>배포</span>
          </button>
        )}
      </div>

      {/* Tab Contents */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0c1017]">
        
        {/* ===================== TAB 1: 에디터 ===================== */}
        {activeTab === 'editor' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            
            {/* Editor Sub-mode Switcher */}
            <div className="flex items-center justify-between p-1 bg-[#10141d] border border-[#1e2634] rounded-lg text-xs select-none">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditorMode('tiptap')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    editorMode === 'tiptap'
                      ? 'bg-[#1b2332] text-stone-100 font-semibold shadow-sm border border-[#2e3b52]'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-[#151b26]'
                  }`}
                  title="비주얼 위지윅 에디터"
                >
                  비주얼 편집
                </button>

                <button
                  type="button"
                  onClick={() => setEditorMode('markdown')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    editorMode === 'markdown'
                      ? 'bg-[#1b2332] text-stone-100 font-semibold shadow-sm border border-[#2e3b52]'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-[#151b26]'
                  }`}
                  title="초고속 원시 마크다운 텍스트 에디터"
                >
                  마크다운 소스
                </button>

                <button
                  type="button"
                  onClick={() => setEditorMode('split')}
                  className={`p-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    editorMode === 'split'
                      ? 'bg-[#1b2332] text-amber-300 font-semibold shadow-sm border border-[#2e3b52]'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-[#151b26]'
                  }`}
                  title="위지윅 & 마크다운 동시 분할 뷰"
                  aria-label="분할 뷰"
                >
                  <SplitSquareVertical className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Current Slide Indicator */}
              <div className="flex items-center gap-1.5 px-2 text-[10px] text-stone-400 font-mono">
                <span className="font-semibold text-amber-300/90">#{currentSlideIdx + 1}</span>
                <span className="text-stone-600">/</span>
                <span>{slides.length}</span>
              </div>
            </div>

            {/* Sub-mode 1: Tiptap Visual Editor */}
            {(editorMode === 'tiptap' || editorMode === 'split') && (
              <div className={`flex flex-col min-h-0 ${editorMode === 'split' ? 'h-1/2' : 'flex-1'}`}>
                <RetroTiptapEditor
                  activeSlide={activeSlide}
                  onUpdateSlideContent={handleUpdateActiveSlideMarkdown}
                  currentThemeId={currentThemeId}
                />
              </div>
            )}

            {/* Sub-mode 2: Ultra-Fast Markdown Raw Editor */}
            {(editorMode === 'markdown' || editorMode === 'split') && (
              <div className={`flex flex-col min-h-0 ${editorMode === 'split' ? 'h-1/2' : 'flex-1'} bg-[#0c0f16] border border-[#1b2230] rounded-lg overflow-hidden`}>
                {/* Fast Syntax Quick Bar */}
                <div className="h-8 px-2 bg-[#10141d] border-b border-[#1b2230] flex items-center justify-between text-[11px] select-none shrink-0">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('**', '**', '강조')}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/5 text-stone-400 hover:text-stone-100 font-bold cursor-pointer transition-colors"
                      title="Bold (**)"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/5 text-stone-400 hover:text-stone-100 italic cursor-pointer transition-colors"
                      title="Italic (*)"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('# ', '', '제목')}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/5 text-stone-400 hover:text-stone-100 font-bold text-[11px] cursor-pointer transition-colors"
                      title="H1 Title"
                    >
                      H1
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/5 text-stone-400 hover:text-stone-100 font-bold text-[11px] cursor-pointer transition-colors"
                      title="H2 Subtitle"
                    >
                      H2
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                      className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/5 text-stone-400 hover:text-stone-100 cursor-pointer transition-colors"
                      title="List (-)"
                    >
                      •
                    </button>
                    
                    <div className="w-px h-3 bg-white/10 mx-0.5" />

                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')}
                      className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-stone-300 text-[10px] font-mono border border-white/5 cursor-pointer transition-colors"
                      title="새 슬라이드 분할 구분자 (---)"
                    >
                      + 구분자 (---)
                    </button>
                  </div>

                  <span className="text-[10px] text-stone-500 font-mono tabular-nums">
                    {markdown.length}자
                  </span>
                </div>

                {/* Textarea */}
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
                  className="flex-1 w-full bg-[#080a0f] text-stone-200 p-3.5 font-mono text-xs leading-relaxed resize-none focus:outline-none custom-scrollbar select-text selection:bg-amber-400/25 selection:text-stone-100"
                  spellCheck={false}
                />
              </div>
            )}

          </div>
        )}

        {/* ===================== TAB 2: 슬라이드 목록 & 순서 관리 ===================== */}
        {activeTab === 'navigation' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            
            {/* View Mode Switcher: Outline vs Thumbnail (Zero Redundancy) */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2230] select-none shrink-0">
              <div className="flex items-center bg-[#10141d] border border-[#1e2634] p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTimelineViewMode('outline')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    timelineViewMode === 'outline'
                      ? 'bg-[#1b2332] text-stone-100 shadow-sm border border-[#2e3b52]'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-[#151b26]'
                  }`}
                  title="텍스트 아웃라인 뷰"
                >
                  <List className="w-3.5 h-3.5 text-stone-400" />
                  <span>아웃라인</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTimelineViewMode('thumbnail')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                    timelineViewMode === 'thumbnail'
                      ? 'bg-[#1b2332] text-stone-100 shadow-sm border border-[#2e3b52]'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-[#151b26]'
                  }`}
                  title="16:9 슬라이드 썸네일 그리드 뷰"
                >
                  <Layers className="w-3.5 h-3.5 text-stone-400" />
                  <span>썸네일</span>
                </button>
              </div>

              {/* Total Slides Count Indicator */}
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-stone-400 px-1">
                <span>총</span>
                <span className="font-semibold text-amber-300/90">{slides.length}</span>
                <span>슬라이드</span>
              </div>
            </div>

            {/* Auto-Sync TOC / Agenda Toggle Bar */}
            <div className="flex items-center justify-between px-3 py-2 bg-[#10151f] rounded-xl border border-[#1f293a] text-xs shrink-0 select-none">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                  autoSyncToc 
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30' 
                    : 'bg-[#151c27] text-stone-500 border border-[#212b3a]'
                }`}>
                  <ListOrdered className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-stone-200 text-xs font-sans">
                      자동 목차 갱신
                    </span>
                    <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border ${
                      autoSyncToc 
                        ? 'bg-amber-400/10 text-amber-300 border-amber-400/25' 
                        : 'bg-stone-800 text-stone-500 border-stone-700'
                    }`}>
                      {autoSyncToc ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-400 truncate font-sans">
                    {hasAgendaSlide 
                      ? '제목 변경 시 목차 슬라이드 자동 동기화' 
                      : '제목 변경 시 목차 자동 동기화 (목차 없음)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenAgendaGenerator ? (
                  <button
                    type="button"
                    onClick={onOpenAgendaGenerator}
                    className="px-2.5 py-1 rounded-md bg-[#c8a97e]/15 hover:bg-[#c8a97e]/25 border border-[#c8a97e]/35 text-[#f5ede0] text-[11px] font-medium transition-colors cursor-pointer flex items-center gap-1"
                    title="에디토리얼 아젠다/목차 생성기 열기"
                  >
                    <Sparkles className="w-3 h-3 text-[#c8a97e]" />
                    <span>{hasAgendaSlide ? '목차 설정' : '목차 생성'}</span>
                  </button>
                ) : onGenerateTocSlide ? (
                  <button
                    type="button"
                    onClick={onGenerateTocSlide}
                    className="px-2 py-1 rounded-md bg-[#161e2c] hover:bg-[#1e2738] border border-[#2b384c] text-stone-300 hover:text-amber-200 text-[10px] font-medium transition-colors cursor-pointer"
                    title="1번 슬라이드 뒤에 목차 슬라이드 삽입"
                  >
                    + 목차 생성
                  </button>
                ) : null}
                {onToggleAutoSyncToc && (
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={autoSyncToc} 
                      onChange={(e) => onToggleAutoSyncToc(e.target.checked)} 
                      className="sr-only peer" 
                    />
                    <div className="w-8 h-4.5 bg-[#1e2636] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-stone-900 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-amber-400"></div>
                  </label>
                )}
              </div>
            </div>

            {/* Slides List - Mode 1: Luxury Outline Cards */}
            {timelineViewMode === 'outline' && (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 custom-scrollbar">
                {slides.map((s, idx) => {
                  const isSelected = idx === currentSlideIdx;
                  const isDragging = draggedIdx === idx;
                  const isOver = dragOverIdx === idx;
                  const category = getSlideCategory(s) || s.type;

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
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer relative group ${
                        isSelected
                          ? 'bg-[#131823] border-[#3a4861] ring-1 ring-amber-400/40 text-stone-100 shadow-sm'
                          : 'bg-[#0e121a] border-[#1a212e] text-stone-300 hover:bg-[#121722] hover:border-[#283447]'
                      } ${isDragging ? 'opacity-30' : ''} ${isOver ? 'border-sky-400 scale-[1.01]' : ''}`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-amber-300/90">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {category && (
                            <span className="text-[10px] tracking-wider text-stone-400 font-mono uppercase">
                              {category}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => handleDuplicateSlide(idx, e)}
                            className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
                            title="슬라이드 복제"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSlide(idx, e)}
                            className="w-6 h-6 flex items-center justify-center rounded hover:bg-rose-500/15 text-stone-400 hover:text-rose-300 transition-colors cursor-pointer"
                            title="슬라이드 삭제"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs font-semibold tracking-tight truncate text-stone-100">
                        {s.title || '제목 없음'}
                      </div>
                      {s.subtitle && (
                        <div className="text-[11px] text-stone-400 truncate mt-0.5 font-sans">
                          {s.subtitle}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Slides List - Mode 2: 16:9 Thumbnail Gallery Grid */}
            {timelineViewMode === 'thumbnail' && (
              <div className="flex-1 overflow-y-auto pr-0.5 custom-scrollbar grid grid-cols-2 gap-2 content-start">
                {slides.map((s, idx) => {
                  const isSelected = idx === currentSlideIdx;
                  const isDragging = draggedIdx === idx;
                  const isOver = dragOverIdx === idx;

                  return (
                    <div
                      key={s.id || idx}
                      draggable
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDragEnd={handleDragEnd}
                      onDrop={(e) => handleDrop(e, idx)}
                      onClick={() => setCurrentSlideIdx(idx)}
                      className={`relative rounded-lg overflow-hidden border p-1 transition-all cursor-pointer group ${
                        isSelected
                          ? 'bg-[#131823] border-[#3a4861] ring-1 ring-amber-400/50 shadow-md'
                          : 'bg-[#0e121a] border-[#1a212e] hover:border-[#2d394d] hover:bg-[#121722]'
                      } ${isDragging ? 'opacity-30' : ''} ${isOver ? 'border-sky-400 scale-[1.02]' : ''}`}
                    >
                      <div className="relative aspect-video rounded overflow-hidden bg-[#07090e]">
                        <SlideThumbnail
                          slide={s}
                          themeId={currentThemeId as ThemeId}
                          isActive={isSelected}
                          fontSetId={exportConfig?.fontSetId}
                        />
                        <span className="absolute top-1 left-1 px-1 py-0.2 rounded bg-black/75 backdrop-blur-sm text-[9px] font-mono font-semibold text-amber-300">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <div className="mt-1 px-0.5 flex items-center justify-between text-[11px]">
                        <span className="truncate text-stone-200 font-medium text-[10px]">
                          {s.title || '제목 없음'}
                        </span>
                        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => handleDuplicateSlide(idx, e)}
                            className="p-0.5 hover:text-stone-100 text-stone-400 cursor-pointer"
                            title="슬라이드 복제"
                          >
                            <Copy className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSlide(idx, e)}
                            className="p-0.5 hover:text-rose-400 text-stone-400 cursor-pointer"
                            title="슬라이드 삭제"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

        {/* ===================== TAB 3: 스타일, 테마 & 슬라이드 마스터 ===================== */}
        {(activeTab === 'theme' || activeTab === 'master') && (
          <div className="flex-1 flex flex-col min-h-0 p-3 gap-4 overflow-y-auto custom-scrollbar">
            
            {/* Slide Master Quick Card & Launcher */}
            <div className="p-3 bg-gradient-to-br from-[#18202d] via-[#121722] to-[#0c1017] border border-[#273347] rounded-xl space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-100 flex items-center gap-1.5 text-xs font-sans">
                  <Sliders className="w-3.5 h-3.5 text-amber-300" />
                  슬라이드 마스터 서식
                </span>
                <span className="text-[9px] px-1.5 py-0.5 bg-amber-400/10 text-amber-300 border border-amber-400/20 rounded font-mono">
                  전역 서식 · M
                </span>
              </div>
              <p className="text-[11px] text-stone-400 leading-relaxed font-sans">
                모든 슬라이드에 일괄 적용되는 공통 로고, 페이지 번호 위치, 머리글/바닥글, 전역 서체를 실시간 편집합니다.
              </p>
              {onOpenMasterModal && (
                <button
                  type="button"
                  onClick={onOpenMasterModal}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#1d2636] hover:bg-[#253147] border border-[#3b4961] text-stone-100 font-medium rounded-lg text-xs transition-all cursor-pointer shadow-sm"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-300" />
                  <span>실시간 16:9 마스터 상세 편집기 열기 (M)</span>
                </button>
              )}
            </div>

            {/* Luxury Minimalist Themes Section */}
            <div>
              <div className="text-xs font-semibold text-stone-200 mb-2.5 flex items-center justify-between font-sans">
                <div className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>럭셔리 미니멀리즘 테마</span>
                </div>
                <span className="text-[10px] text-stone-400 font-mono">6 Styles</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(SLIDE_THEMES).slice(0, 6).map((theme) => {
                  const isSelected = currentThemeId === theme.id;
                  const swatch = THEME_SWATCHES[theme.id] || {
                    bg: '#111620',
                    text: '#f8fafc',
                    accent: '#d4af37',
                    border: '#2a364a'
                  };
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        if (onChangeTheme) onChangeTheme(theme.id);
                        showToast(`'${theme.name.split('(')[0].trim()}' 테마 적용`);
                      }}
                      className={`group relative p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                        isSelected 
                          ? 'border-amber-400/80 bg-[#161e2b] shadow-[0_0_12px_rgba(245,158,11,0.15)] ring-1 ring-amber-400/30' 
                          : 'border-[#212b3a] bg-[#10151f] hover:bg-[#141b27] hover:border-[#2f3d52]'
                      }`}
                    >
                      {/* Miniature 16:9 Canvas Swatch Preview */}
                      <div 
                        className="w-full aspect-[16/9] rounded-md border flex flex-col justify-between p-2 shadow-inner transition-transform group-hover:scale-[1.02]"
                        style={{ backgroundColor: swatch.bg, borderColor: swatch.border }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] font-bold tracking-widest uppercase font-mono" style={{ color: swatch.accent }}>
                            {theme.categoryBadge || 'STYLE'}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full border border-black/10 shadow-xs" style={{ backgroundColor: swatch.accent }} />
                            <span className="w-2 h-2 rounded-full border border-black/10 shadow-xs" style={{ backgroundColor: swatch.text }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: swatch.text, opacity: 0.85 }} />
                          <div className="h-1 w-1/2 rounded-full" style={{ backgroundColor: swatch.text, opacity: 0.4 }} />
                        </div>
                      </div>

                      {/* Theme Name & Indicator */}
                      <div className="flex items-center justify-between">
                        <div className="min-w-0 pr-1">
                          <div className="text-xs font-semibold text-stone-100 truncate group-hover:text-amber-200 transition-colors font-sans">
                            {theme.name.split('(')[0].trim()}
                          </div>
                          <div className="text-[9px] text-stone-400 font-mono truncate">
                            {theme.id}
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/50 flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Layout Presets Section */}
            <div className="pt-3 border-t border-[#1e2736]">
              <div className="text-xs font-semibold text-stone-200 mb-2.5 flex items-center justify-between font-sans">
                <div className="flex items-center gap-1.5">
                  <Columns className="w-3.5 h-3.5 text-amber-400" />
                  <span>현재 슬라이드에 레이아웃 적용</span>
                </div>
                <span className="text-[10px] text-stone-400 font-mono">{EDITORIAL_LAYOUTS.length} Types</span>
              </div>
              <div className="space-y-1.5">
                {EDITORIAL_LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => {
                      if (onApplyLayoutToCurrent) {
                        onApplyLayoutToCurrent(layout.id, layout.sample);
                        showToast(`'${layout.badge}' 레이아웃 적용`);
                      }
                    }}
                    className="w-full p-2.5 rounded-xl bg-[#10151f] hover:bg-[#151c28] border border-[#212b3a] hover:border-[#313f54] flex items-center justify-between text-left transition-all cursor-pointer group"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-stone-200 group-hover:text-amber-200 transition-colors font-sans">
                          {layout.name.split('(')[0].trim()}
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono">
                          {layout.id}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-400 mt-0.5 truncate font-sans">
                        {layout.desc}
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-md bg-[#18202c] text-stone-300 font-medium border border-[#2a374a] group-hover:border-amber-400/40 group-hover:text-amber-300 transition-all font-sans">
                      {layout.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Retro Icons Insertion */}
            <div className="pt-3 border-t border-[#1e2736]">
              <div className="text-xs font-semibold text-stone-200 mb-2 flex items-center justify-between font-sans">
                <div className="flex items-center gap-1.5">
                  <Shapes className="w-3.5 h-3.5 text-amber-400" />
                  <span>슬라이드 SVG 아이콘 삽입</span>
                </div>
                <span className="text-[10px] text-stone-400 font-mono">{filteredIcons.length}건</span>
              </div>

              {/* Search Bar & Category Chips */}
              <div className="space-y-2 mb-2">
                <div className="relative">
                  <input
                    type="text"
                    value={iconSearchTerm}
                    onChange={(e) => setIconSearchTerm(e.target.value)}
                    placeholder="아이콘 검색 (bible, flame, cross...)"
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[#0a0d13] border border-[#212b3a] text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none focus:border-amber-400/50 font-sans"
                  />
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  {iconSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setIconSearchTerm('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300 p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Categories */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar">
                  {ICON_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedIconCategory(cat.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium shrink-0 transition-all cursor-pointer font-sans flex items-center gap-1 ${
                        selectedIconCategory === cat.id
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                          : 'bg-[#10151f] text-stone-400 hover:text-stone-200 border border-[#212b3a]'
                      }`}
                    >
                      <span className="text-[10px] opacity-70">{cat.icon}</span>
                      <span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Icons Grid */}
              <div className="grid grid-cols-6 gap-1.5 max-h-40 overflow-y-auto custom-scrollbar p-1.5 bg-[#0a0d13] rounded-lg border border-[#212b3a]">
                {filteredIcons.slice(0, 36).map((icon) => (
                  <button
                    key={icon.id}
                    onClick={() => {
                      handleInsertIcon(icon.id);
                      showToast(`아이콘 :${icon.id}: 삽입됨`);
                    }}
                    className="aspect-square rounded-lg bg-[#10151f] hover:bg-[#182232] border border-transparent hover:border-amber-400/40 flex items-center justify-center text-stone-400 hover:text-amber-300 transition-all cursor-pointer group shadow-xs"
                    title={`:${icon.id}: (${icon.name})`}
                  >
                    <SlideIconSvg id={icon.id} size={18} strokeWidth={1.75} />
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ===================== TAB 4: 배포 & 내보내기 ===================== */}
        {activeTab === 'exporter' && (
          <div className="flex-1 flex flex-col min-h-0 p-3 gap-3 overflow-y-auto custom-scrollbar font-sans">
            
            {/* Card 0: Slide Transitions & Framer Motion Setup */}
            {exportConfig && setExportConfig && (
              <div className="p-3.5 bg-[#10151f] border border-[#212b3a] rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    화면 전환 애니메이션
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-amber-400/10 text-amber-300 border border-amber-400/25 rounded font-mono">
                    Framer Motion
                  </span>
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed font-sans">
                  슬라이드 간 이동 시 부드러운 방향성 슬라이드(Slide), 크로스페이드(Cross-fade), 에디토리얼 줌 효과를 적용합니다.
                </p>

                {/* Transition Preset Selector */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-stone-400 block font-mono">전환 스타일 (Transition Style)</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TRANSITION_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setExportConfig(prev => ({ ...prev, transition: preset.id }));
                          showToast(`'${preset.shortLabel}' 전환 효과 적용`);
                        }}
                        className={`py-1.5 px-2.5 rounded-lg text-left border transition-all cursor-pointer ${
                          exportConfig.transition === preset.id
                            ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-medium'
                            : 'bg-[#141b27] border-[#253245] text-stone-400 hover:text-stone-200 hover:bg-[#1a2332]'
                        }`}
                      >
                        <div className="text-[11px] truncate">{preset.shortLabel}</div>
                        <div className="text-[9px] text-stone-500 truncate font-mono">{preset.id}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Speed & Mode */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#1c2432]">
                  <div>
                    <label className="text-[10px] text-stone-400 block mb-1 font-mono">전환 속도</label>
                    <div className="flex items-center gap-1">
                      {SPEED_PRESETS.filter(s => s.id !== 'none').map(spd => (
                        <button
                          key={spd.id}
                          type="button"
                          onClick={() => {
                            setExportConfig(prev => ({ ...prev, animationSpeed: spd.id }));
                            showToast(`속도: ${spd.label}`);
                          }}
                          className={`flex-1 py-1 rounded-md text-[10px] font-mono border text-center transition-all cursor-pointer ${
                            (exportConfig.animationSpeed || 'normal') === spd.id
                              ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-semibold'
                              : 'bg-[#141b27] border-[#253245] text-stone-400 hover:text-stone-200'
                          }`}
                        >
                          {spd.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-stone-400 block mb-1 font-mono">전환 모드</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setExportConfig(prev => ({ ...prev, transitionMode: 'popLayout' }));
                          showToast('동시 전환 모드 적용');
                        }}
                        className={`flex-1 py-1 rounded-md text-[10px] font-mono border text-center transition-all cursor-pointer ${
                          (exportConfig.transitionMode || 'popLayout') === 'popLayout'
                            ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-semibold'
                            : 'bg-[#141b27] border-[#253245] text-stone-400 hover:text-stone-200'
                        }`}
                        title="동시 밀기 (Push)"
                      >
                        동시
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExportConfig(prev => ({ ...prev, transitionMode: 'wait' }));
                          showToast('순차 전환 모드 적용');
                        }}
                        className={`flex-1 py-1 rounded-md text-[10px] font-mono border text-center transition-all cursor-pointer ${
                          exportConfig.transitionMode === 'wait'
                            ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-semibold'
                            : 'bg-[#141b27] border-[#253245] text-stone-400 hover:text-stone-200'
                        }`}
                        title="순차 전환 (Wait)"
                      >
                        순차
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* Card 1: Zero-Dependency Standalone HTML Bundle */}
            <div className="p-3.5 bg-[#10151f] border border-[#212b3a] rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-200">단일 HTML 영구 배포 (100% Offline)</span>
                <span className="text-[10px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded font-mono font-medium">
                  추천
                </span>
              </div>
              <p className="text-[11px] text-stone-400 leading-relaxed font-sans">
                외부 서버나 Node.js 없이 단 1개의 <code className="text-amber-300 font-mono">index.html</code> 파일로 패키징되어 브라우저에서 바로 열리며 완벽한 오프라인 작동성을 보장합니다.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => setShowHtmlPreview(true)}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#151c27] hover:bg-[#1d2737] border border-[#28364a] rounded-lg text-xs text-stone-200 transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-300" />
                  <span>실시간 시뮬레이터</span>
                </button>

                <button
                  onClick={handleCopyCode}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#151c27] hover:bg-[#1d2737] border border-[#28364a] rounded-lg text-xs text-stone-200 transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-300" />}
                  <span>{copied ? '복사 완료' : 'HTML 복사'}</span>
                </button>
              </div>

              <button
                onClick={handleDownloadFile}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:opacity-95 text-stone-950 font-semibold rounded-lg text-xs transition-all shadow-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>index.html 파일 다운로드</span>
              </button>
            </div>

            {/* Card 2: PDF Export */}
            <div className="p-3.5 bg-[#10151f] border border-[#212b3a] rounded-xl space-y-2">
              <span className="text-xs font-semibold text-stone-200 block">16:9 와이드 PDF 문서 추출</span>
              <p className="text-[11px] text-stone-400 leading-relaxed font-sans">
                모든 슬라이드를 고선명 16:9 규격의 합본 벡터 PDF 파일로 일괄 변환하여 저장합니다.
              </p>
              <button
                onClick={handleExportToPdf}
                disabled={isExportingPdf}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#151c27] hover:bg-[#1d2737] border border-[#28364a] rounded-lg text-xs text-sky-300 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Download className={`w-3.5 h-3.5 ${isExportingPdf ? 'animate-spin' : ''}`} />
                <span>{isExportingPdf ? (pdfProgress || 'PDF 추출 중...') : '발표용 PDF 일괄 추출'}</span>
              </button>
            </div>

            {/* Card 3: Markdown Raw File */}
            <div className="p-3.5 bg-[#10151f] border border-[#212b3a] rounded-xl space-y-2">
              <span className="text-xs font-semibold text-stone-200 block">마크다운 원본 대본 (.md)</span>
              <p className="text-[11px] text-stone-400 leading-relaxed font-sans">
                작성된 전체 슬라이드 덱을 순수 마크다운 파일로 다운로드합니다.
              </p>
              <button
                onClick={() => {
                  try {
                    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = 'presentation.md';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  } catch (_) {}
                }}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[#151c27] hover:bg-[#1d2737] border border-[#28364a] rounded-lg text-xs text-purple-300 transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>마크다운 대본 다운로드</span>
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
