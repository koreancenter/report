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
  Tv
} from 'lucide-react';
import { SlideData, ExporterConfig, ThemeId } from '../types';
import { getSlideCategory, findSlideRangeInMarkdown } from '../utils/slideUtils';
import { resizeImageFile } from '../utils/imageUtils';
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

  // Editorial preset layouts list
  const EDITORIAL_LAYOUTS = [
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

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#0c1017] text-[#cbd5e1] font-mono select-none">
      
      {/* Toast alert banner */}
      {toastMsg && (
        <div className="bg-amber-400 text-black px-3 py-1 text-center text-xs font-bold font-mono tracking-wider animate-in fade-in slide-in-from-top duration-150">
          &gt; {toastMsg}
        </div>
      )}

      {/* Navigation Tab Bar */}
      <div className="flex border-b border-[#212836] bg-[#0f141d] px-1 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-t transition-all border-t-2 cursor-pointer ${
            activeTab === 'editor'
              ? 'bg-[#141b26] text-amber-400 border-amber-400 shadow-sm'
              : 'text-[#8492a6] hover:text-white hover:bg-[#131822] border-transparent'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>에디터</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('navigation')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-t transition-all border-t-2 cursor-pointer ${
            activeTab === 'navigation'
              ? 'bg-[#141b26] text-amber-400 border-amber-400 shadow-sm'
              : 'text-[#8492a6] hover:text-white hover:bg-[#131822] border-transparent'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>슬라이드</span>
          <span className="text-[10px] px-1 py-0.2 rounded bg-black/40 text-amber-400 font-mono">
            {slides.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('theme')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-t transition-all border-t-2 cursor-pointer ${
            activeTab === 'theme'
              ? 'bg-[#141b26] text-amber-400 border-amber-400 shadow-sm'
              : 'text-[#8492a6] hover:text-white hover:bg-[#131822] border-transparent'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>테마/서식</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('exporter')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-t transition-all border-t-2 cursor-pointer ${
            activeTab === 'exporter'
              ? 'bg-[#141b26] text-amber-400 border-amber-400 shadow-sm'
              : 'text-[#8492a6] hover:text-white hover:bg-[#131822] border-transparent'
          }`}
          title="단일 HTML 배포 및 파일 내보내기"
        >
          <Download className="w-3.5 h-3.5" />
          <span>배포</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0c1017]">
        
        {/* ===================== TAB 1: 에디터 ===================== */}
        {activeTab === 'editor' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            
            {/* Editor Sub-mode Switcher */}
            <div className="flex items-center justify-between p-1 bg-[#121822] border border-[#232d3d] rounded text-xs select-none">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditorMode('tiptap')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all cursor-pointer ${
                    editorMode === 'tiptap'
                      ? 'bg-stone-200 text-stone-900 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-[#1b2434]'
                  }`}
                  title="비주얼 위지윅 에디터"
                >
                  비주얼 편집
                </button>

                <button
                  type="button"
                  onClick={() => setEditorMode('markdown')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all cursor-pointer ${
                    editorMode === 'markdown'
                      ? 'bg-stone-200 text-stone-900 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-[#1b2434]'
                  }`}
                  title="초고속 원시 마크다운 텍스트 에디터"
                >
                  마크다운 소스
                </button>

                <button
                  type="button"
                  onClick={() => setEditorMode('split')}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-all cursor-pointer ${
                    editorMode === 'split'
                      ? 'bg-stone-200 text-stone-900 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-[#1b2434]'
                  }`}
                  title="위지윅 & 마크다운 동시 분할 뷰"
                >
                  <SplitSquareVertical className="w-3 h-3" />
                </button>
              </div>

              {/* Current Slide Indicator */}
              <div className="flex items-center gap-1.5 px-2 text-[10px] text-stone-400 font-mono">
                <span className="font-semibold text-stone-200">#{currentSlideIdx + 1}</span>
                <span className="text-slate-500">/</span>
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
              <div className={`flex flex-col min-h-0 ${editorMode === 'split' ? 'h-1/2' : 'flex-1'} bg-[#090c10] border border-[#232d3d] rounded overflow-hidden`}>
                {/* Fast Syntax Quick Bar */}
                <div className="h-7 px-2 bg-[#121822] border-b border-[#232d3d] flex items-center justify-between text-[11px] select-none">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('**', '**', '강조')}
                      className="px-1.5 py-0.5 rounded hover:bg-[#1e2736] text-slate-300 hover:text-white font-bold cursor-pointer"
                      title="Bold"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                      className="px-1.5 py-0.5 rounded hover:bg-[#1e2736] text-slate-300 hover:text-white italic cursor-pointer"
                      title="Italic"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('# ', '', '제목')}
                      className="px-1.5 py-0.5 rounded hover:bg-[#1e2736] text-slate-300 hover:text-white cursor-pointer"
                      title="H1 Title"
                    >
                      H1
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                      className="px-1.5 py-0.5 rounded hover:bg-[#1e2736] text-slate-300 hover:text-white cursor-pointer"
                      title="H2 Subtitle"
                    >
                      H2
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                      className="px-1.5 py-0.5 rounded hover:bg-[#1e2736] text-slate-300 hover:text-white cursor-pointer"
                      title="List"
                    >
                      •
                    </button>
                    <button
                      type="button"
                      onClick={() => applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')}
                      className="px-1.5 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[10px] cursor-pointer"
                      title="새 슬라이드 분할 구분자 (---)"
                    >
                      + 구분자 (---)
                    </button>
                  </div>

                  <span className="text-[10px] text-slate-500 font-mono">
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
                  className="flex-1 w-full bg-[#080b0f] text-stone-200 p-3 font-mono text-xs leading-relaxed resize-none focus:outline-none custom-scrollbar select-text selection:bg-amber-400 selection:text-black"
                  spellCheck={false}
                />
              </div>
            )}

          </div>
        )}

        {/* ===================== TAB 2: 슬라이드 목록 & 순서 관리 ===================== */}
        {activeTab === 'navigation' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            
            {/* View Mode & Add Slide bar */}
            <div className="flex items-center justify-between pb-1 border-b border-[#212836]">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setTimelineViewMode('outline')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                    timelineViewMode === 'outline' ? 'bg-amber-400 text-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  아웃라인
                </button>
                <button
                  onClick={() => setTimelineViewMode('thumbnail')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                    timelineViewMode === 'thumbnail' ? 'bg-amber-400 text-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  썸네일
                </button>
              </div>

              <button
                onClick={() => handleAddSlide()}
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#161c26] hover:bg-[#1e2636] border border-[#293548] text-xs text-amber-300 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>추가</span>
              </button>
            </div>

            {/* Slides List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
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
                    className={`p-2.5 rounded border transition-all cursor-pointer relative group ${
                      isSelected
                        ? 'bg-[#151c27] border-amber-400 text-white shadow-[0_0_10px_rgba(245,158,11,0.15)]'
                        : 'bg-[#0f141d] border-[#1e2636] text-slate-300 hover:bg-[#131924] hover:border-slate-600'
                    } ${isDragging ? 'opacity-40' : ''} ${isOver ? 'border-sky-400 scale-[1.01]' : ''}`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono text-[10px] px-1 py-0.2 rounded font-bold ${
                          isSelected ? 'bg-amber-400 text-black' : 'bg-black/40 text-slate-400'
                        }`}>
                          #{idx + 1}
                        </span>
                        <span className="text-[10px] text-amber-300/80 uppercase">
                          [{s.type}]
                        </span>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleDuplicateSlide(idx, e)}
                          className="p-1 hover:text-amber-400"
                          title="슬라이드 복제"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteSlide(idx, e)}
                          className="p-1 hover:text-rose-400"
                          title="슬라이드 삭제"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs font-bold truncate text-slate-100">
                      {s.title || '제목 없음'}
                    </div>
                    {s.subtitle && (
                      <div className="text-[11px] opacity-60 truncate mt-0.5">
                        {s.subtitle}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

          </div>
        )}

        {/* ===================== TAB 3: 테마 & 레이아웃 템플릿 ===================== */}
        {activeTab === 'theme' && (
          <div className="flex-1 flex flex-col min-h-0 p-3 gap-4 overflow-y-auto custom-scrollbar">
            
            {/* Luxury Minimalist Themes Section */}
            <div>
              <div className="text-xs font-bold text-amber-400 mb-2 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" />
                <span>럭셔리 미니멀리즘 테마 (6종)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(SLIDE_THEMES).slice(0, 6).map((theme) => {
                  const isSelected = currentThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        if (onChangeTheme) onChangeTheme(theme.id);
                        showToast(`테마: ${theme.name}`);
                      }}
                      className={`p-2 rounded border text-left transition-all cursor-pointer relative ${
                        isSelected 
                          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_8px_rgba(245,158,11,0.25)]' 
                          : 'border-[#212836] bg-[#111722] hover:bg-[#161e2c]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                        <span className="text-slate-100 truncate">{theme.name.split('(')[0]}</span>
                        {isSelected && <Check className="w-3 h-3 text-amber-400 shrink-0" />}
                      </div>
                      <div className="text-[9px] text-amber-300 font-mono opacity-80">
                        {theme.categoryBadge || theme.id}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Layout Presets Section */}
            <div className="pt-2 border-t border-[#212836]">
              <div className="text-xs font-bold text-amber-400 mb-2 flex items-center gap-1.5">
                <Columns className="w-3.5 h-3.5" />
                <span>현재 슬라이드에 레이아웃 적용</span>
              </div>
              <div className="space-y-1.5">
                {EDITORIAL_LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => {
                      if (onApplyLayoutToCurrent) {
                        onApplyLayoutToCurrent(layout.id, layout.sample);
                        showToast(`'${layout.name}' 레이아웃 적용됨`);
                      }
                    }}
                    className="w-full p-2 rounded bg-[#111722] hover:bg-[#161e2c] border border-[#212836] flex items-center justify-between text-left text-xs transition-all cursor-pointer group"
                  >
                    <div>
                      <div className="font-bold text-slate-200 group-hover:text-amber-300">
                        {layout.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        &lt;!-- layout: {layout.id} --&gt;
                      </div>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-amber-400 font-mono border border-amber-500/20">
                      {layout.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Retro Icons Insertion */}
            <div className="pt-2 border-t border-[#212836]">
              <div className="text-xs font-bold text-amber-400 mb-2 flex items-center gap-1.5">
                <Shapes className="w-3.5 h-3.5" />
                <span>슬라이드 SVG 아이콘 삽입 ({filteredIcons.length})</span>
              </div>
              <input
                type="text"
                value={iconSearchTerm}
                onChange={(e) => setIconSearchTerm(e.target.value)}
                placeholder="아이콘 검색 (cross, bible, flame...)"
                className="w-full px-2 py-1 rounded bg-[#090c10] border border-[#212836] text-xs text-slate-200 mb-2 focus:outline-none font-mono"
              />
              <div className="grid grid-cols-5 gap-1 max-h-36 overflow-y-auto custom-scrollbar p-1 bg-[#090c10] rounded border border-[#212836]">
                {filteredIcons.slice(0, 25).map((icon) => (
                  <button
                    key={icon.id}
                    onClick={() => handleInsertIcon(icon.id)}
                    className="p-1.5 rounded hover:bg-[#161e2c] border border-transparent hover:border-amber-400/40 flex items-center justify-center text-amber-400 transition-all cursor-pointer"
                    title={`:${icon.id}:`}
                  >
                    <SlideIconSvg id={icon.id} size={20} strokeWidth={1.8} />
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ===================== TAB 4: 배포 & 내보내기 ===================== */}
        {activeTab === 'exporter' && (
          <div className="flex-1 flex flex-col min-h-0 p-3 gap-3 overflow-y-auto custom-scrollbar">
            
            {/* Card 1: Zero-Dependency Standalone HTML Bundle */}
            <div className="p-3 bg-[#111722] border border-[#232d3d] rounded-lg space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400">단일 HTML 영구 배포 (100% Offline)</span>
                <span className="text-[10px] px-1 py-0.2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded font-mono">
                  추천
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
                외부 서버, DB, Node.js 없이 단 1개의 <code className="text-amber-300">index.html</code> 파일로 패키징되어 브라우저에서 바로 열거나 Cloudflare Pages, Vercel, GitHub Pages에 올릴 수 있습니다.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => setShowHtmlPreview(true)}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 bg-[#161e2c] hover:bg-[#20293b] border border-[#2a374c] rounded text-xs text-slate-200 transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>실시간 시뮬레이터</span>
                </button>

                <button
                  onClick={handleCopyCode}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 bg-[#161e2c] hover:bg-[#20293b] border border-[#2a374c] rounded text-xs text-slate-200 transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{copied ? '복사됨!' : 'HTML 복사'}</span>
                </button>
              </div>

              <button
                onClick={handleDownloadFile}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded text-xs transition-all shadow-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>index.html 파일 다운로드</span>
              </button>
            </div>

            {/* Card 2: PDF Export */}
            <div className="p-3 bg-[#111722] border border-[#232d3d] rounded-lg space-y-2">
              <span className="text-xs font-bold text-slate-200">16:9 와이드 PDF 문서 추출</span>
              <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
                모든 슬라이드를 고선명 16:9 규격의 합본 PDF 파일로 일괄 변환하여 저장합니다.
              </p>
              <button
                onClick={handleExportToPdf}
                disabled={isExportingPdf}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#161e2c] hover:bg-[#20293b] border border-[#2a374c] rounded text-xs text-sky-400 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Download className={`w-3.5 h-3.5 ${isExportingPdf ? 'animate-spin' : ''}`} />
                <span>{isExportingPdf ? (pdfProgress || 'PDF 추출 중...') : '발표용 PDF 일괄 추출'}</span>
              </button>
            </div>

            {/* Card 3: Markdown Raw File */}
            <div className="p-3 bg-[#111722] border border-[#232d3d] rounded-lg space-y-2">
              <span className="text-xs font-bold text-slate-200">마크다운 원본 대본 (.md)</span>
              <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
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
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[#161e2c] hover:bg-[#20293b] border border-[#2a374c] rounded text-xs text-purple-300 transition-all cursor-pointer"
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
