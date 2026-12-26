import React, { useState } from 'react';
import {
  CheckCircle2,
  List,
  Plus,
  PenLine,
  Pencil,
  Copy,
  Trash2,
  GripHorizontal,
  Minus,
  Maximize2,
  RotateCcw,
  X,
  PanelLeft,
  PictureInPicture2,
  ExternalLink,
  ArrowDownToLine,
  Grid2x2,
} from 'lucide-react';
import {
  SlideData,
  SlideTheme,
  ThemeId,
  CuratedFontSetId,
  ActiveTextCursorTarget,
  InsertImageOptions,
  SlideCanvasElement,
  SlideChartType,
} from '../types';
import { getThemeById } from '../utils/customThemes';
import { getThemeThumbnailHighlightTokens } from '../utils/themePalettes';
import { RetroTiptapEditor, ScrollToSlideToken } from './RetroTiptapEditor';
import { EditorInsertTray, EditorInsertTool } from './EditorInsertTray';
import { ChartInputRow } from './dock/DataDrawer';
import { SlideThumbnail } from './SlideThumbnail';

export type SidebarViewMode = 'outline' | 'tiptap';

export interface FloatingPanelControls {
  isDocked?: boolean;
  onToggleDockMode?: () => void;
  isMinimized: boolean;
  onToggleMinimize: () => void;
  onResetPosition: () => void;
  onClose: () => void;
  onStartDrag: (e: React.PointerEvent<HTMLElement>) => void;
}

export interface LeftSidebarProps {
  markdown: string;
  setMarkdown: React.Dispatch<React.SetStateAction<string>>;
  slides: SlideData[];
  previewSlides?: SlideData[];
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number) => void;
  scrollToSlideToken?: ScrollToSlideToken | null;
  currentThemeId?: ThemeId;
  currentTheme?: SlideTheme;
  activeAccentHex?: string;
  currentFontSetId?: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
  slideFontScale?: number;
  onChangeSlideFontScale?: (scale: number) => void;
  viewMode?: SidebarViewMode;
  onChangeViewMode?: (mode: SidebarViewMode) => void;
  onAddSlide?: () => void;
  onDuplicateSlide?: (idx: number) => void;
  onDeleteSlide?: (idx: number) => void;
  onEditingFocusChange?: (isEditing: boolean) => void;
  onCursorTargetChange?: (target: ActiveTextCursorTarget | null) => void;
  onRegisterTiptapInsert?: (fn: ((token: string) => boolean) | null) => void;
  floatingControls?: FloatingPanelControls;
  standaloneMode?: SidebarViewMode;
  detachedModes?: SidebarViewMode[];
  onDetachMode?: (mode: SidebarViewMode) => void;
  onRedockMode?: (mode: SidebarViewMode) => void;
  onRedockAll?: () => void;
  onFocusDetachedMode?: (mode: SidebarViewMode) => void;
  onRequestEditSlide?: (idx: number) => void;
  onOpenSlideSorter?: () => void;
  onMoveSlide?: (fromIdx: number, toIdx: number) => void;
  // Content Insertion Tools (moved from BottomDock into Left Editor Panel)
  activeInsertTool?: EditorInsertTool;
  onChangeActiveInsertTool?: (tool: EditorInsertTool) => void;
  isGuestSession?: boolean;
  onInsertIcon?: (iconId: string) => void;
  onInsertImage?: (options: InsertImageOptions) => void;
  onInsertCanvasElement?: (element: SlideCanvasElement) => void;
  onInsertTable?: (tableMarkdown: string) => void;
  onInsertChart?: (chartType: SlideChartType, rows: ChartInputRow[]) => void;
  isTableSortable?: boolean;
  onToggleTableSortable?: (sortable: boolean) => void;
  onSortTable?: (colIdx: number, direction?: 'asc' | 'desc') => void;
  tableSortState?: { colIdx: number; direction: 'asc' | 'desc' } | null;
}

const SLIDE_TYPE_LABEL_MAP: Record<string, string> = {
  cover: '표지',
  quote: '인용문',
  stats: '핵심 지표',
  split: '내러티브 분할',
  'visual-split': '이미지 분할',
  'content-focus': '본문 집중',
  gallery: '갤러리',
  chart: '데이터 차트',
  'two-column': '2단 구성',
  list: '목록',
  text: '아티클',
  lookbook: '룩북',
  terminal: '코드',
  process: '프로세스',
  timeline: '타임라인',
  matrix: '2x2 매트릭스'
};

export function LeftSidebar({
  markdown,
  setMarkdown,
  slides,
  previewSlides,
  currentSlideIdx,
  setCurrentSlideIdx,
  scrollToSlideToken,
  currentThemeId = 'sejong-editorial',
  currentTheme,
  activeAccentHex,
  currentFontSetId,
  slideFontScale,
  viewMode,
  onChangeViewMode,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onEditingFocusChange,
  onCursorTargetChange,
  onRegisterTiptapInsert,
  floatingControls,
  standaloneMode,
  detachedModes = [],
  onDetachMode,
  onRedockMode,
  onRedockAll,
  onFocusDetachedMode,
  onRequestEditSlide,
  onOpenSlideSorter,
  onMoveSlide,
  activeInsertTool,
  onChangeActiveInsertTool,
  isGuestSession = false,
  onInsertIcon,
  onInsertImage,
  onInsertCanvasElement,
  onInsertTable,
  onInsertChart,
  isTableSortable = false,
  onToggleTableSortable,
  onSortTable,
  tableSortState,
}: LeftSidebarProps) {
  const [internalMode, setInternalMode] = useState<SidebarViewMode>('tiptap');
  const [internalInsertTool, setInternalInsertTool] = useState<EditorInsertTool>(null);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const editorMode = standaloneMode ?? viewMode ?? internalMode;
  const setEditorMode = (next: SidebarViewMode | ((prev: SidebarViewMode) => SidebarViewMode)) => {
    if (standaloneMode) return;
    const resolved = typeof next === 'function' ? next(editorMode) : next;
    setInternalMode(resolved);
    onChangeViewMode?.(resolved);
  };

  const resolvedInsertTool =
    activeInsertTool !== undefined ? activeInsertTool : internalInsertTool;
  const handleSetInsertTool = (tool: EditorInsertTool) => {
    if (onChangeActiveInsertTool) {
      onChangeActiveInsertTool(tool);
    } else {
      setInternalInsertTool(tool);
    }
  };

  const activeSlide = slides[currentSlideIdx];
  const resolvedTheme = currentTheme || getThemeById(currentThemeId);
  const resolvedAccentHex =
    activeAccentHex || resolvedTheme.previewColors?.accent || '#DFD6C7';
  const thumbTokens = getThemeThumbnailHighlightTokens(resolvedTheme);

  // Keep toastMsg usable if needed in future
  void setToastMsg;

  const modeTabs: { id: SidebarViewMode; label: string; title: string; icon: React.ReactNode }[] = [
    { id: 'tiptap', label: '원고 편집', title: '전체 원고 연속 편집기 (--- 슬라이드 분할)', icon: <PenLine className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> },
    { id: 'outline', label: '목차', title: '타이포그래피 중심 프로그램 목차', icon: <List className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> },
  ];

  const standaloneMeta = standaloneMode ? modeTabs.find((t) => t.id === standaloneMode) : null;
  const isActiveModeDetached = !standaloneMode && detachedModes.includes(editorMode);
  const isMinimized = Boolean(floatingControls?.isMinimized) && !floatingControls?.isDocked;

  return (
    <div
      className={`relative flex-1 flex flex-col min-h-0 bg-[var(--studio-surface)] text-[var(--studio-ink)] font-sans select-none ${
        floatingControls ? '' : 'border-r border-[var(--studio-border)]'
      }`}
    >
      {/* Floating Micro-Toast */}
      {toastMsg && !isMinimized && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] text-[12px] font-sans shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
          <span className="whitespace-nowrap">{toastMsg}</span>
        </div>
      )}

      {/* Draggable Floating Window Title Bar */}
      {floatingControls && (
        <div
          onPointerDown={floatingControls.isDocked ? undefined : floatingControls.onStartDrag}
          onDoubleClick={floatingControls.isDocked ? undefined : floatingControls.onResetPosition}
          title={
            floatingControls.isDocked
              ? '좌측 고정 패널 (우측 경계 드래그로 너비 조절)'
              : '드래그하여 창 이동 · 더블클릭 시 기본 위치 복원'
          }
          className={`h-8 px-2.5 bg-[var(--studio-surface-alt)] flex items-center justify-between gap-2 shrink-0 select-none ${
            floatingControls.isDocked ? '' : 'cursor-grab active:cursor-grabbing'
          } ${isMinimized && !floatingControls.isDocked ? '' : 'border-b border-[var(--studio-border)]'}`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {standaloneMeta ? (
              <span className="text-[var(--studio-accent)] shrink-0">{standaloneMeta.icon}</span>
            ) : floatingControls.isDocked ? (
              <PanelLeft className="w-3.5 h-3.5 opacity-55 shrink-0" strokeWidth={1.5} />
            ) : (
              <GripHorizontal className="w-3.5 h-3.5 opacity-55 shrink-0" strokeWidth={1.5} />
            )}
            <span className="text-[12px] font-medium text-[var(--studio-ink)] truncate">
              {standaloneMeta ? standaloneMeta.label : '원고 에디터'}
            </span>
            <span className="text-[11px] font-mono opacity-50 tabular-nums shrink-0">
              {String(currentSlideIdx + 1).padStart(2, '0')}/{String(slides.length).padStart(2, '0')}
            </span>
          </div>

          <div
            className="flex items-center gap-0.5 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {standaloneMode && onRedockMode && (
              <button
                type="button"
                onClick={() => onRedockMode(standaloneMode)}
                title="왼쪽 패널에 합체"
                aria-label={`${standaloneMeta?.label || ''} 패널 합체`}
                className="h-6 px-1.5 rounded-[3px] flex items-center gap-1 text-[11px] font-medium text-[var(--studio-ink)] opacity-75 hover:opacity-100 hover:bg-current/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowDownToLine className="w-3 h-3 text-[var(--studio-accent)]" strokeWidth={1.7} />
                <span>합체</span>
              </button>
            )}
            {!standaloneMode && detachedModes.length > 0 && onRedockAll && (
              <button
                type="button"
                onClick={onRedockAll}
                title="분리된 패널 모두 합체"
                aria-label="분리된 패널 모두 합체"
                className="h-6 px-1.5 rounded-[3px] flex items-center gap-1 text-[11px] font-medium text-[var(--studio-ink)] opacity-75 hover:opacity-100 hover:bg-current/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowDownToLine className="w-3 h-3 text-[var(--studio-accent)]" strokeWidth={1.7} />
                <span>모두 합체</span>
              </button>
            )}
            {!standaloneMode && floatingControls.onToggleDockMode && (
              <button
                type="button"
                onClick={floatingControls.onToggleDockMode}
                title={floatingControls.isDocked ? '플로팅 윈도우로 전환' : '좌측에 고정하기'}
                aria-label={floatingControls.isDocked ? '플로팅 윈도우로 전환' : '좌측에 고정하기'}
                className="w-6 h-6 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/8 transition-colors cursor-pointer"
              >
                {floatingControls.isDocked ? (
                  <PictureInPicture2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : (
                  <PanelLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </button>
            )}
            {!floatingControls.isDocked && (
              <>
                <button
                  type="button"
                  onClick={floatingControls.onResetPosition}
                  title="창 위치·크기 초기화"
                  aria-label="플로팅 패널 위치 초기화"
                  className="w-6 h-6 rounded-[3px] flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-current/8 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={floatingControls.onToggleMinimize}
                  title={isMinimized ? '패널 펼치기' : '패널 최소화'}
                  aria-label={isMinimized ? '플로팅 패널 펼치기' : '플로팅 패널 최소화'}
                  className="w-6 h-6 rounded-[3px] flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-current/8 transition-colors cursor-pointer"
                >
                  {isMinimized ? (
                    <Maximize2 className="w-3 h-3" strokeWidth={1.6} />
                  ) : (
                    <Minus className="w-3 h-3" strokeWidth={1.6} />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={floatingControls.onClose}
              title={standaloneMode ? '창 닫고 왼쪽 패널에 합체' : '패널 닫기 (Ctrl+\\ / Ctrl+B)'}
              aria-label={standaloneMode ? `${standaloneMeta?.label || ''} 창 닫고 합체` : '목차 패널 닫기'}
              className="w-6 h-6 rounded-[3px] flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-current/8 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      )}

      {/* Equal 3-Column Navigation Header Rail (hidden in standalone detached windows) */}
      {!isMinimized && (
        <>
          {!standaloneMode && (
            <nav
              className="grid grid-cols-2 divide-x divide-[var(--studio-border)] border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] shrink-0"
              aria-label="사이드바 보기 전환"
            >
              {modeTabs.map((tab) => {
                const isDetached = detachedModes.includes(tab.id);
                const isActive = !isDetached && editorMode === tab.id;
                return (
                  <div
                    key={tab.id}
                    className={`group/tab relative flex items-center transition-all duration-150 ${
                      isActive
                        ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)]'
                        : isDetached
                        ? 'bg-[var(--studio-surface-alt)] text-[var(--studio-ink-muted)]'
                        : 'text-[var(--studio-ink)] opacity-70 hover:opacity-100 hover:bg-current/6'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isDetached) {
                          onFocusDetachedMode?.(tab.id);
                          return;
                        }
                        setEditorMode(tab.id);
                        if (tab.id === 'outline') {
                          onEditingFocusChange?.(false);
                        }
                      }}
                      title={isDetached ? `${tab.label} (분리됨 · 클릭하여 앞으로 가져오기)` : tab.title}
                      aria-current={isActive ? 'page' : undefined}
                      className="flex-1 min-w-0 flex items-center justify-center gap-1 py-2.5 pl-2 pr-1 text-[12.5px] font-medium whitespace-nowrap cursor-pointer focus-visible:outline-1 focus-visible:outline-inset focus-visible:outline-[var(--studio-accent)]"
                    >
                      <span className={isActive ? 'text-[var(--studio-accent)]' : isDetached ? 'opacity-50' : ''}>
                        {tab.icon}
                      </span>
                      <span className={`truncate ${isDetached ? 'opacity-65' : ''}`}>{tab.label}</span>
                      {isDetached && (
                        <span
                          aria-label="분리됨"
                          className="w-1.5 h-1.5 rounded-full bg-[var(--studio-accent)] shrink-0 ml-0.5"
                        />
                      )}
                    </button>

                    {isDetached && onRedockMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRedockMode(tab.id);
                        }}
                        title={`${tab.label} 왼쪽 패널로 합체`}
                        aria-label={`${tab.label} 합체`}
                        className="w-5 h-5 mr-1 rounded-[2px] flex items-center justify-center text-[var(--studio-accent)] opacity-75 hover:opacity-100 hover:bg-[var(--studio-surface-hover)] transition-all cursor-pointer shrink-0"
                      >
                        <ArrowDownToLine className="w-3 h-3" strokeWidth={1.7} />
                      </button>
                    )}

                    {!isDetached && onDetachMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDetachMode(tab.id);
                        }}
                        title={`${tab.label} 별도 플로팅 창으로 분리`}
                        aria-label={`${tab.label} 분리`}
                        className={`w-5 h-5 mr-1 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] transition-all cursor-pointer shrink-0 ${
                          isActive ? 'opacity-65 hover:opacity-100' : 'opacity-0 group-hover/tab:opacity-75 focus-visible:opacity-100'
                        }`}
                      >
                        <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                      </button>
                    )}

                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--studio-accent)] transition-opacity duration-150 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </div>
                );
              })}
            </nav>
          )}

          {/* Workspace Content */}
          <div className="flex-1 flex flex-col min-h-0 px-4 pt-3 pb-4 gap-3 overflow-hidden">
        {isActiveModeDetached ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-4">
            <p className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
              이 패널은 현재 별도 플로팅 창으로 분리되어 있습니다.
            </p>
            <div className="flex items-center gap-2">
              {onFocusDetachedMode && (
                <button
                  type="button"
                  onClick={() => onFocusDetachedMode(editorMode)}
                  className="h-8 px-3 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-medium text-[var(--studio-ink)] cursor-pointer transition-colors whitespace-nowrap"
                >
                  창 앞으로
                </button>
              )}
              {onRedockMode && (
                <button
                  type="button"
                  onClick={() => onRedockMode(editorMode)}
                  className="h-8 px-3 rounded-[3px] border border-[var(--studio-accent)] text-[12px] font-medium text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] cursor-pointer transition-colors whitespace-nowrap"
                >
                  다시 합체
                </button>
              )}
            </div>
          </div>
        ) : (
        <>
        {/* View 0: Sejong Editorial Program Index */}
        {editorMode === 'outline' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar pr-1">
            <div className="flex items-center justify-between gap-2 px-2 pb-2 mb-1 border-b border-[var(--studio-border)] text-[11px] font-mono tracking-[0.03em] shrink-0">
              <div className="flex items-center gap-2 min-w-0 opacity-60">
                <span className="whitespace-nowrap">프로그램 목차</span>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span className="tabular-nums whitespace-nowrap">{String(slides.length).padStart(2, '0')}장</span>
              </div>
              {onOpenSlideSorter && (
                <button
                  type="button"
                  onClick={onOpenSlideSorter}
                  title="전체 슬라이드 정렬 개요 열기 (G)"
                  aria-label="전체 슬라이드 정렬 개요 열기"
                  className="h-6 px-2 rounded-[2px] border border-[var(--studio-border)] hover:border-[var(--studio-accent)] bg-transparent hover:bg-current/6 text-[11px] font-sans font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Grid2x2 className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                  <span>정렬 개요</span>
                </button>
              )}
            </div>

            <div
              className="flex flex-col gap-2 pt-1"
              style={{
                ['--thumb-accent' as any]: thumbTokens.borderHex,
                ['--thumb-accent-ring' as any]: thumbTokens.selectedRingRgba,
                ['--thumb-accent-glow' as any]: thumbTokens.selectedGlowRgba,
                ['--thumb-accent-soft' as any]: thumbTokens.selectedSoftBgRgba,
                ['--thumb-accent-hover-border' as any]: thumbTokens.hoverBorderRgba,
                ['--thumb-accent-hover-ring' as any]: thumbTokens.hoverRingRgba,
                ['--thumb-accent-hover-glow' as any]: thumbTokens.hoverGlowRgba,
                ['--thumb-accent-hover-bg' as any]: thumbTokens.hoverBgRgba,
              }}
            >
              {slides.map((s, idx) => {
                const isActive = idx === currentSlideIdx;
                const thumbSlide = previewSlides?.[idx] ?? s;
                const cleanTitle = thumbSlide.title?.trim() || '제목 없는 장면';
                const cleanSub = thumbSlide.subtitle?.trim() || undefined;
                const typeLabel = SLIDE_TYPE_LABEL_MAP[thumbSlide.type] || '장면';

                const isDragging = dragSlideIdx === idx;
                const isDropTarget =
                  dropTargetIdx === idx && dragSlideIdx !== null && dragSlideIdx !== idx;

                return (
                  <div
                    key={s.id || idx}
                    data-selected={isActive ? 'true' : 'false'}
                    draggable={Boolean(onMoveSlide)}
                    onDragStart={(e) => {
                      if (!onMoveSlide) return;
                      setDragSlideIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      try {
                        e.dataTransfer.setData('text/plain', String(idx));
                      } catch (_) {}
                    }}
                    onDragOver={(e) => {
                      if (!onMoveSlide || dragSlideIdx === null) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dropTargetIdx !== idx) setDropTargetIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dropTargetIdx === idx) setDropTargetIdx(null);
                    }}
                    onDrop={(e) => {
                      if (!onMoveSlide) return;
                      e.preventDefault();
                      if (dragSlideIdx !== null && dragSlideIdx !== idx) {
                        onMoveSlide(dragSlideIdx, idx);
                      }
                      setDragSlideIdx(null);
                      setDropTargetIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragSlideIdx(null);
                      setDropTargetIdx(null);
                    }}
                    className={`group relative rounded-[4px] sidebar-slide-card transition-all ${
                      isDragging ? 'opacity-45' : ''
                    } ${
                      isDropTarget
                        ? 'ring-1 ring-[var(--studio-accent)] bg-[var(--studio-surface-hover)]'
                        : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      data-selected={isActive ? 'true' : 'false'}
                      className="sidebar-slide-rail absolute left-0 top-2 bottom-2 w-[3px] rounded-r-[2px] pointer-events-none"
                    />
                    <button
                      type="button"
                      onClick={() => setCurrentSlideIdx(idx)}
                      onDoubleClick={() => {
                        setCurrentSlideIdx(idx);
                        if (onRequestEditSlide) {
                          onRequestEditSlide(idx);
                        } else {
                          setEditorMode('tiptap');
                        }
                      }}
                      className="w-full text-left pl-2.5 pr-2 py-2 flex items-center gap-3 cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] rounded-[4px]"
                    >
                      {/* 16:9 Slide Thumbnail with Theme Accent Border Highlight */}
                      <div
                        data-selected={isActive ? 'true' : 'false'}
                        className="slide-thumb-frame relative w-[92px] sm:w-[98px] aspect-video rounded-[3px] overflow-hidden shrink-0 bg-[var(--studio-bg)]"
                      >
                        <SlideThumbnail
                          slide={thumbSlide}
                          themeId={currentThemeId}
                          currentTheme={resolvedTheme}
                          isActive={isActive}
                          fontSetId={currentFontSetId}
                          className="slide-thumb-inner"
                        />
                      </div>

                      <div className="flex-1 min-w-0 py-0.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-mono mb-0.5 pr-14">
                          <span
                            className={`tabular-nums shrink-0 transition-colors ${
                              isActive
                                ? 'font-semibold opacity-100'
                                : 'opacity-55 group-hover:opacity-95'
                            }`}
                            style={isActive ? { color: thumbTokens.borderHex } : undefined}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="opacity-30 shrink-0">·</span>
                          <span
                            className={`truncate transition-opacity ${
                              isActive ? 'font-medium opacity-95' : 'opacity-55 group-hover:opacity-85'
                            }`}
                            style={isActive ? { color: thumbTokens.borderHex } : undefined}
                          >
                            {typeLabel}
                          </span>
                        </div>

                        <div
                          className={`font-sans text-[12.5px] leading-[1.35] tracking-[-0.01em] truncate transition-colors ${
                            isActive
                              ? 'text-[var(--studio-ink)] font-semibold'
                              : 'text-[var(--studio-ink)] opacity-85 group-hover:opacity-100 font-medium'
                          }`}
                        >
                          {cleanTitle}
                        </div>

                        {cleanSub && (
                          <div
                            className={`mt-0.5 text-[11.5px] leading-[1.35] truncate transition-opacity ${
                              isActive
                                ? 'text-[var(--studio-ink)] opacity-75'
                                : 'text-[var(--studio-ink)] opacity-50 group-hover:opacity-75'
                            }`}
                          >
                            {cleanSub}
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Visible on active row or hover/focus */}
                    <div
                      className={`absolute right-1.5 top-1.5 flex items-center divide-x divide-[var(--studio-border)] rounded-[3px] bg-[var(--studio-surface)] border border-[var(--studio-border)] overflow-hidden transition-opacity duration-150 shadow-xs ${
                        isActive
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentSlideIdx(idx);
                          if (onRequestEditSlide) {
                            onRequestEditSlide(idx);
                          } else {
                            setEditorMode('tiptap');
                          }
                        }}
                        title="편집"
                        aria-label="슬라이드 편집"
                        className="w-6 h-5 flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" strokeWidth={1.5} />
                      </button>
                      {onDuplicateSlide && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateSlide(idx);
                          }}
                          title="복제"
                          aria-label="슬라이드 복제"
                          className="w-6 h-5 flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer"
                        >
                          <Copy className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                      )}
                      {onDeleteSlide && slides.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSlide(idx);
                          }}
                          title="삭제"
                          aria-label="슬라이드 삭제"
                          className="w-6 h-5 flex items-center justify-center opacity-60 hover:opacity-100 hover:text-[var(--studio-accent)] hover:bg-current/6 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {onAddSlide && (
              <div className="pt-3.5 pb-2 px-0.5">
                <button
                  type="button"
                  onClick={onAddSlide}
                  className="w-full h-8 px-3 rounded-[3px] border border-dashed border-[var(--studio-border-strong)] text-[13px] font-medium opacity-75 hover:opacity-100 hover:border-[var(--studio-accent)] hover:bg-current/6 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.5} />
                  <span>새 장면 추가</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* View 1: Full Manuscript Visual Editor + Integrated Insert Tray */}
        {editorMode === 'tiptap' && (
          <div className="flex flex-col min-h-0 flex-1 gap-2">
            <EditorInsertTray
              activeTool={resolvedInsertTool}
              onChangeActiveTool={handleSetInsertTool}
              activeSlide={activeSlide}
              currentTheme={resolvedTheme}
              activeAccentHex={resolvedAccentHex}
              isGuestSession={isGuestSession}
              onInsertIcon={onInsertIcon}
              onInsertImage={onInsertImage}
              onInsertCanvasElement={onInsertCanvasElement}
              onInsertTable={onInsertTable}
              onInsertChart={onInsertChart}
              isTableSortable={isTableSortable}
              onToggleTableSortable={onToggleTableSortable}
              onSortTable={onSortTable}
              tableSortState={tableSortState}
            />
            <div className="flex flex-col min-h-0 flex-1">
              <RetroTiptapEditor
                markdown={markdown}
                onUpdateMarkdown={setMarkdown}
                currentSlideIdx={currentSlideIdx}
                onActiveSlideChange={setCurrentSlideIdx}
                scrollToSlideToken={scrollToSlideToken}
                currentThemeId={currentThemeId}
                currentFontSetId={currentFontSetId}
                slideFontScale={slideFontScale}
                onFocusChange={onEditingFocusChange}
                onCursorFocus={() =>
                  onCursorTargetChange?.({ source: 'tiptap', slideIdx: currentSlideIdx })
                }
                onRegisterInsertToken={onRegisterTiptapInsert}
              />
            </div>
          </div>
        )}
        </>
        )}
          </div>
        </>
      )}
    </div>
  );
}
