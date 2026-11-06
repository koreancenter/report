import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ListOrdered, 
  X, 
  Check, 
  Sparkles, 
  ArrowRight, 
  CheckSquare, 
  Square, 
  Layout, 
  Sliders, 
  Copy, 
  BookOpen, 
  Eye, 
  Hash, 
  Compass, 
  Layers, 
  Radio
} from 'lucide-react';
import { SlideData } from '../types';
import { 
  TocItem, 
  TocGeneratorConfig, 
  DEFAULT_TOC_CONFIG, 
  parseDeckForToc, 
  generateTocMarkdown, 
  computeTargetSlideNumber 
} from '../utils/tocGenerator';

export interface AgendaGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  currentSlideIdx: number;
  onApplyTocSlide: (tocMarkdown: string, insertionPosition: 'after-cover' | 'at-current' | 'replace-current' | 'at-start') => void;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export const AgendaGeneratorModal: React.FC<AgendaGeneratorModalProps> = ({
  isOpen,
  onClose,
  slides,
  currentSlideIdx,
  onApplyTocSlide,
  onToast
}) => {
  // Config state
  const [config, setConfig] = useState<TocGeneratorConfig>({
    ...DEFAULT_TOC_CONFIG
  });

  const [skipCover, setSkipCover] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'items' | 'preview'>('items');
  const [copied, setCopied] = useState<boolean>(false);

  // Parse items from deck when modal opens or slides change
  const [items, setItems] = useState<TocItem[]>(() => parseDeckForToc(slides, { skipCover: true, skipExistingToc: true }));

  useEffect(() => {
    if (isOpen) {
      const parsed = parseDeckForToc(slides, { skipCover, skipExistingToc: true });
      setItems(parsed);
    }
  }, [isOpen, slides, skipCover]);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Toggle item inclusion
  const handleToggleItem = useCallback((idx: number) => {
    setItems(prev => {
      const next = [...prev];
      if (next[idx]) {
        next[idx] = { ...next[idx], included: !next[idx].included };
      }
      return next;
    });
  }, []);

  // Update item title or subnote
  const handleUpdateItem = useCallback((idx: number, field: 'title' | 'subtitle', val: string) => {
    setItems(prev => {
      const next = [...prev];
      if (next[idx]) {
        next[idx] = { ...next[idx], [field]: val };
      }
      return next;
    });
  }, []);

  // Select all / Deselect all
  const allSelected = items.length > 0 && items.every(it => it.included);
  const handleToggleAll = useCallback(() => {
    const nextVal = !allSelected;
    setItems(prev => prev.map(it => ({ ...it, included: nextVal })));
  }, [allSelected]);

  // Generated markdown preview
  const generatedMarkdown = useMemo(() => {
    return generateTocMarkdown(items, config, currentSlideIdx, slides.length);
  }, [items, config, currentSlideIdx, slides.length]);

  const includedItems = useMemo(() => items.filter(it => it.included), [items]);

  // Copy Markdown
  const handleCopyMarkdown = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generatedMarkdown);
      setCopied(true);
      onToast?.('success', '목차 마크다운 코드가 클립보드에 복사되었습니다.', '복사 완료');
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {
      onToast?.('error', '클립보드 복사 중 오류가 발생했습니다.');
    }
  }, [generatedMarkdown, onToast]);

  // Generate & Insert handler
  const handleGenerateAndApply = useCallback(() => {
    if (includedItems.length === 0) {
      onToast?.('info', '최소 1개 이상의 슬라이드를 목차에 포함해야 합니다.', '생성 불가');
      return;
    }
    onApplyTocSlide(generatedMarkdown, config.insertionPosition);
    onClose();
  }, [includedItems.length, generatedMarkdown, config.insertionPosition, onApplyTocSlide, onClose, onToast]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 overflow-hidden select-none animate-in fade-in duration-200 font-sans">
      <div 
        className="w-full max-w-5xl bg-[#12141a] rounded-2xl border border-white/[0.12] shadow-[0_24px_70px_rgba(0,0,0,0.9),0_0_0_1px_rgba(200,169,126,0.2)] flex flex-col overflow-hidden max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#161822] border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#c8a97e]/15 border border-[#c8a97e]/30 flex items-center justify-center text-[#c8a97e]">
              <ListOrdered className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-stone-100 tracking-tight">
                  아젠다 / 목차 슬라이드 자동 생성기
                </h2>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#c8a97e]/20 text-[#c8a97e] border border-[#c8a97e]/35 font-semibold">
                  Editorial TOC Engine
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                전체 슬라이드 제목과 요약을 분석하여 인터랙티브 네비게이션 링크가 내장된 고품격 카드형 목차를 생성합니다.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-stone-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="닫기 (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Modal Body Grid */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          
          {/* Left Column: Generation Settings & Customization */}
          <div className="w-full md:w-[360px] border-b md:border-b-0 md:border-r border-white/[0.08] p-5 overflow-y-auto space-y-4 bg-[#14161f] custom-scrollbar shrink-0">
            <div className="text-xs font-semibold text-stone-300 tracking-wider uppercase font-mono flex items-center gap-1.5 pb-2 border-b border-white/[0.08]">
              <Sliders className="w-3.5 h-3.5 text-[#c8a97e]" />
              <span>목차 서식 설정</span>
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono text-stone-400 mb-1">
                  목차 메인 타이틀
                </label>
                <input
                  type="text"
                  value={config.title}
                  onChange={(e) => setConfig(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="AGENDA & INDEX"
                  className="w-full bg-[#0b0c10] border border-white/[0.12] rounded-lg px-3 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-[#c8a97e] font-sans"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-stone-400 mb-1">
                  목차 서브타이틀
                </label>
                <input
                  type="text"
                  value={config.subtitle}
                  onChange={(e) => setConfig(prev => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="전체 프레젠테이션 핵심 순서 및 바로가기"
                  className="w-full bg-[#0b0c10] border border-white/[0.12] rounded-lg px-3 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-[#c8a97e] font-sans"
                />
              </div>
            </div>

            {/* Numbering Style Selector */}
            <div>
              <label className="block text-[11px] font-mono text-stone-400 mb-1.5">
                번호 표기 스타일
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-[#0b0c10] p-1 rounded-xl border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setConfig(prev => ({ ...prev, numberingStyle: 'padded' }))}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all cursor-pointer text-center ${
                    config.numberingStyle === 'padded'
                      ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 font-semibold shadow-xs'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                  title="예: 01. 제목"
                >
                  01. 제목
                </button>
                <button
                  type="button"
                  onClick={() => setConfig(prev => ({ ...prev, numberingStyle: 'chapter' }))}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all cursor-pointer text-center ${
                    config.numberingStyle === 'chapter'
                      ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 font-semibold shadow-xs'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                  title="예: CHAPTER 01 : 제목"
                >
                  CH 01
                </button>
                <button
                  type="button"
                  onClick={() => setConfig(prev => ({ ...prev, numberingStyle: 'none' }))}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all cursor-pointer text-center ${
                    config.numberingStyle === 'none'
                      ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 font-semibold shadow-xs'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                  title="순수 제목만"
                >
                  제목만
                </button>
              </div>
            </div>

            {/* Insertion Position Options */}
            <div>
              <label className="block text-[11px] font-mono text-stone-400 mb-1.5">
                목차 슬라이드 삽입 위치
              </label>
              <div className="space-y-1.5">
                {[
                  { id: 'after-cover', label: '커버 슬라이드 바로 뒤 (추천)', desc: '표지 다음 2번째 순서로 배치' },
                  { id: 'at-current', label: '현재 슬라이드 바로 뒤', desc: `현재 선택된 #${currentSlideIdx + 1} 슬라이드 뒤` },
                  { id: 'at-start', label: '프레젠테이션 맨 앞', desc: '1번 슬라이드로 최상단 배치' },
                  { id: 'replace-current', label: '현재 슬라이드를 목차로 대체', desc: `#${currentSlideIdx + 1} 슬라이드 덮어쓰기` },
                ].map((pos) => {
                  const isSelected = config.insertionPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setConfig(prev => ({ ...prev, insertionPosition: pos.id as any }))}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-[#c8a97e]/15 border-[#c8a97e]/60 text-white shadow-xs'
                          : 'bg-[#0b0c10] border-white/[0.08] text-stone-300 hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-[#c8a97e] bg-[#c8a97e]' : 'border-stone-500'
                      }`}>
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">{pos.label}</div>
                        <div className="text-[10px] text-stone-400 font-sans">{pos.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Toggles */}
            <div className="pt-2 border-t border-white/[0.08] space-y-2.5">
              <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                <span>슬라이드 부제목 / 요약 포함</span>
                <input
                  type="checkbox"
                  checked={config.includeSubnotes}
                  onChange={(e) => setConfig(prev => ({ ...prev, includeSubnotes: e.target.checked }))}
                  className="w-4 h-4 rounded accent-[#c8a97e] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                <span>표지 슬라이드(1번) 목차에서 제외</span>
                <input
                  type="checkbox"
                  checked={skipCover}
                  onChange={(e) => setSkipCover(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#c8a97e] cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Right Column: Slide Checklist & Live Editorial Preview */}
          <div className="flex-1 flex flex-col min-h-0 bg-[#0c0d12]">
            
            {/* Tab switch: Slide items list vs Card preview */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.08] bg-[#111218] select-none shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('items')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'items'
                      ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 font-semibold'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  <span>인식된 슬라이드 ({includedItems.length}/{items.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'preview'
                      ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 font-semibold'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>에디토리얼 카드 실시간 프리뷰</span>
                </button>
              </div>

              {activeTab === 'items' && (
                <button
                  type="button"
                  onClick={handleToggleAll}
                  className="text-xs text-stone-400 hover:text-[#c8a97e] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {allSelected ? <CheckSquare className="w-3.5 h-3.5 text-[#c8a97e]" /> : <Square className="w-3.5 h-3.5" />}
                  <span>{allSelected ? '전체 선택 해제' : '전체 선택'}</span>
                </button>
              )}
            </div>

            {/* Tab Content 1: Items Checklist & Editor */}
            {activeTab === 'items' && (
              <div className="flex-1 overflow-y-auto p-5 space-y-2.5 custom-scrollbar">
                {items.length === 0 ? (
                  <div className="text-center py-16 text-stone-500 text-xs">
                    목차로 포함할 수 있는 슬라이드가 없습니다.
                  </div>
                ) : (
                  items.map((item, idx) => {
                    const targetNum = computeTargetSlideNumber(
                      item.originalIndex,
                      config.insertionPosition,
                      currentSlideIdx,
                      slides.length
                    );

                    return (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-xl border transition-all flex items-start gap-3.5 ${
                          item.included
                            ? 'bg-[#151722] border-white/[0.12] shadow-sm'
                            : 'bg-white/[0.01] border-white/[0.04] opacity-50'
                        }`}
                      >
                        {/* Checkbox */}
                        <button
                          type="button"
                          onClick={() => handleToggleItem(idx)}
                          className="mt-1 text-stone-400 hover:text-[#c8a97e] transition-colors cursor-pointer shrink-0"
                        >
                          {item.included ? (
                            <CheckSquare className="w-4 h-4 text-[#c8a97e]" />
                          ) : (
                            <Square className="w-4 h-4 text-stone-600" />
                          )}
                        </button>

                        {/* Slide number badge */}
                        <div className="flex flex-col items-center justify-center w-10 shrink-0 mt-0.5">
                          <span className="font-mono text-xs font-bold text-[#c8a97e]">
                            #{String(item.originalIndex + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] font-mono text-stone-500">
                            → #{targetNum}
                          </span>
                        </div>

                        {/* Title & Subtitle Inputs */}
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => handleUpdateItem(idx, 'title', e.target.value)}
                            placeholder="슬라이드 제목"
                            className="w-full bg-[#0a0b0e] border border-white/[0.08] rounded-lg px-2.5 py-1 text-xs text-stone-100 font-semibold focus:outline-none focus:border-[#c8a97e]"
                          />
                          {config.includeSubnotes && (
                            <input
                              type="text"
                              value={item.subtitle || ''}
                              onChange={(e) => handleUpdateItem(idx, 'subtitle', e.target.value)}
                              placeholder="부제목 또는 요약 메모 (선택 사항)"
                              className="w-full bg-[#0a0b0e] border border-white/[0.06] rounded-lg px-2.5 py-1 text-[11px] text-stone-400 font-sans focus:outline-none focus:border-[#c8a97e]/60"
                            />
                          )}
                        </div>

                        {/* Category tag */}
                        {item.category && (
                          <span className="hidden sm:inline-block text-[10px] font-mono tracking-wider px-2 py-0.5 rounded bg-white/[0.06] text-stone-400 uppercase shrink-0 mt-1">
                            {item.category}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab Content 2: High-End Live Card Preview */}
            {activeTab === 'preview' && (
              <div className="flex-1 overflow-y-auto p-6 bg-[#0a0b0f] custom-scrollbar flex flex-col justify-start">
                <div className="max-w-3xl mx-auto w-full space-y-5">
                  {/* Miniature Presentation Canvas Frame */}
                  <div className="p-6 rounded-2xl bg-[#14151b] border border-white/[0.12] shadow-2xl space-y-6">
                    {/* Header */}
                    <div className="border-b border-white/[0.1] pb-4 flex items-end justify-between">
                      <div>
                        <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-[#c8a97e] font-semibold block mb-1">
                          INDEX & CATALOGUE
                        </span>
                        <h3 className="text-2xl font-bold text-stone-100 tracking-tight">
                          {config.title || 'AGENDA & INDEX'}
                        </h3>
                      </div>
                      {config.subtitle && (
                        <p className="text-xs text-stone-400 max-w-xs text-right leading-relaxed font-sans">
                          {config.subtitle}
                        </p>
                      )}
                    </div>

                    {/* Editorial Cards Grid Preview */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {includedItems.map((item, idx) => {
                        const targetSlideNumber = computeTargetSlideNumber(
                          item.originalIndex,
                          config.insertionPosition,
                          currentSlideIdx,
                          slides.length
                        );
                        const isCurrentActive = idx === 0;

                        return (
                          <div
                            key={item.id}
                            className={`p-4 rounded-xl border flex flex-col justify-between transition-all relative overflow-hidden ${
                              isCurrentActive
                                ? 'bg-[#c8a97e]/10 border-[#c8a97e]/50 shadow-md ring-1 ring-[#c8a97e]/30'
                                : 'bg-black/30 border-white/[0.08]'
                            }`}
                          >
                            {/* Card Top */}
                            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06]">
                              <span className="font-mono text-[10px] tracking-widest text-[#c8a97e] font-semibold uppercase">
                                CHAPTER // 0{idx + 1}
                              </span>
                              <span className="text-[10px] font-mono text-[#c8a97e] bg-[#c8a97e]/15 px-1.5 py-0.2 rounded font-semibold">
                                SLIDE 0{targetSlideNumber}
                              </span>
                            </div>

                            {/* Card Body */}
                            <div className="my-1">
                              <h4 className="text-sm font-bold text-stone-100 leading-snug line-clamp-1">
                                {item.title}
                              </h4>
                              {config.includeSubnotes && item.subtitle && (
                                <p className="text-[11px] text-stone-400 line-clamp-2 mt-1 leading-relaxed font-sans">
                                  {item.subtitle}
                                </p>
                              )}
                            </div>

                            {/* Card Bottom: Navigation Link */}
                            <div className="pt-2 mt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-stone-400 font-mono">
                              <span className="text-stone-500">LINK: #slide-{targetSlideNumber}</span>
                              <span className="text-[#c8a97e] flex items-center gap-1 font-semibold group-hover:translate-x-0.5 transition-transform">
                                <span>이동</span>
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Raw Markdown Accordion */}
                  <div className="bg-[#121319] p-3 rounded-xl border border-white/[0.08]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono text-stone-400">생성될 마크다운 코드 프리뷰</span>
                      <button
                        type="button"
                        onClick={handleCopyMarkdown}
                        className="text-[11px] font-mono text-[#c8a97e] hover:text-[#e0c49a] flex items-center gap-1 cursor-pointer"
                      >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copied ? '복사됨' : '마크다운 복사'}</span>
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-stone-300 p-3 bg-black/50 rounded-lg overflow-x-auto whitespace-pre leading-relaxed custom-scrollbar max-h-36">
                      {generatedMarkdown}
                    </pre>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* 3. Modal Bottom Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#14161f] border-t border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2 text-xs text-stone-400">
            <span className="font-semibold text-stone-200">선택된 슬라이드:</span>
            <span className="font-mono text-[#c8a97e] font-bold">{includedItems.length}개</span>
            <span className="text-stone-600">/</span>
            <span className="font-mono">{items.length}개 전체</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
            >
              취소
            </button>

            <button
              type="button"
              onClick={handleGenerateAndApply}
              disabled={includedItems.length === 0}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#c8a97e] to-[#b39368] hover:from-[#d5b88f] hover:to-[#be9f74] text-stone-950 font-bold text-xs shadow-[0_4px_16px_rgba(200,169,126,0.3)] transition-all cursor-pointer active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4 fill-stone-950" />
              <span>목차 슬라이드 생성 및 적용</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
