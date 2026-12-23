import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { isLightHex } from '../../utils/studioTheme';
import { ThemeId, SlideTheme } from '../../types';
import { SLIDE_THEMES } from '../../exporter';

export const CURATED_PREVIEW_THEME_IDS: ThemeId[] = [
  'sacred-ivory',
  'sumi-azure',
  'sejong-editorial',
  'sacred-burgundy',
  'forest-sage',
];

export const TOTAL_PREVIEW_SLIDES = 3;

export function extractTailwindColorValue(token?: string): string | null {
  if (!token) return null;
  const match = token.match(/\[(#?[0-9A-Fa-f]{3,8})\](?:\/(\d{1,3}))?/);
  if (!match) return null;
  const hex = match[1];
  const opacityStr = match[2];
  if (!opacityStr) return hex;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(1, parseInt(opacityStr, 10) / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface ResolvedSlidePreviewTheme {
  id: ThemeId;
  name: string;
  bg: string;
  text: string;
  muted: string;
  accent: string;
  isDark: boolean;
}

export function resolveSlidePreviewTheme(themeId: ThemeId): ResolvedSlidePreviewTheme {
  const fallbackTheme: SlideTheme =
    SLIDE_THEMES['sejong-editorial'] || Object.values(SLIDE_THEMES)[0];
  const theme: SlideTheme = SLIDE_THEMES[themeId] || fallbackTheme;

  const bg = theme.previewColors?.bg || extractTailwindColorValue(theme.bg) || '#FAF7F0';
  const text = theme.previewColors?.text || extractTailwindColorValue(theme.text) || '#2A2723';
  const accent =
    theme.previewColors?.accent ||
    theme.accentHex ||
    extractTailwindColorValue(theme.accent) ||
    '#B45309';
  const isDark = !isLightHex(bg);
  const muted =
    extractTailwindColorValue(theme.muted) ||
    (isDark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(28, 25, 23, 0.62)');

  return {
    id: theme.id,
    name: theme.name,
    bg,
    text,
    muted,
    accent,
    isDark,
  };
}

export const FEATURE_SUMMARY_ITEMS = [
  {
    index: '01',
    title: '로컬 우선 오프라인',
    bullets: [
      '외부 서버나 AI 연결 없이 브라우저만으로 즉시 실행 및 편집',
      '모든 원고와 설정은 현재 기기의 로컬 저장소에만 안전하게 보관',
    ],
  },
  {
    index: '02',
    title: '16:9 에디토리얼 프레이밍',
    bullets: [
      '여백과 활자 중심의 16:9 와이드 슬라이드 레이아웃',
      '말씀 인용, 사역 지표, 현장 도판을 매거진 지면처럼 선명하게 구성',
    ],
  },
  {
    index: '03',
    title: '링크 공유 및 암호화 내보내기',
    bullets: [
      '별도 가입 없이 kwavemission.org 웹 링크로 간편하게 공유',
      '열람 비밀번호 잠금이 적용된 단일 HTML 및 인쇄용 PDF 내보내기 지원',
    ],
  },
];

/**
 * Calm, fixed editorial ivory/paper palette so the Welcome Shell
 * never shifts with workspace themes or clashes with the 16:9 slide preview.
 */
export const WELCOME_IVORY_SHELL_VARS = {
  '--studio-bg': '#FBF9F5',
  '--studio-surface': '#F4EFE6',
  '--studio-surface-elevated': '#FFFFFF',
  '--studio-surface-alt': '#ECE5D8',
  '--studio-surface-hover': '#E5DDD0',
  '--studio-ink': '#1C1917',
  '--studio-ink-secondary': '#443D37',
  '--studio-ink-muted': '#6B6258',
  '--studio-border': 'rgba(28, 25, 23, 0.12)',
  '--studio-border-strong': 'rgba(28, 25, 23, 0.25)',
  '--studio-accent': '#1C1917',
  '--studio-accent-ink': '#FBF9F5',
  '--studio-accent-soft': 'rgba(28, 25, 23, 0.06)',
  '--studio-danger': '#9A3412',
  '--studio-backdrop': 'rgba(28, 25, 23, 0.42)',
  '--studio-canvas-shadow': '0 22px 48px -18px rgba(28, 25, 23, 0.14)',
} as React.CSSProperties;

export interface WelcomeLiveSlidePreviewProps {
  previewThemes: ResolvedSlidePreviewTheme[];
  activePreviewTheme: ResolvedSlidePreviewTheme;
  previewSlideIdx: number;
  isGateMode: boolean;
  hasAccountOrPin: boolean;
  isPreviewHidden: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  onChangeSlideIdx: (updater: (prev: number) => number) => void;
  onToggleHidden: (hidden: boolean) => void;
  onRestorePinFocus: () => void;
}

export const WelcomeLiveSlidePreview: React.FC<WelcomeLiveSlidePreviewProps> = ({
  previewThemes,
  activePreviewTheme,
  previewSlideIdx,
  isGateMode,
  hasAccountOrPin,
  isPreviewHidden,
  onSelectTheme,
  onChangeSlideIdx,
  onToggleHidden,
  onRestorePinFocus,
}) => {
  const themeNameMatch = activePreviewTheme.name.match(/^(.*?)\s*(\([^)]+\))\s*$/);
  const themePrimaryName = themeNameMatch ? themeNameMatch[1] : activePreviewTheme.name;
  const themeEnglishSubtitle = themeNameMatch ? themeNameMatch[2] : '';

  return (
    <section
      aria-label="16:9 라이브 슬라이드 미리보기"
      className={`lg:col-span-7 flex flex-col justify-center min-w-0 transition-opacity duration-200 ${
        isGateMode && hasAccountOrPin
          ? 'opacity-85 hover:opacity-100 focus-within:opacity-100'
          : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-[calc((100vh-230px)*16/9)] mx-auto">
        {isGateMode && hasAccountOrPin && isPreviewHidden ? (
          <div className="w-full aspect-video rounded-[2px] border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface)]/45 flex flex-col items-center justify-center text-center px-6 py-8">
            <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
              잠금 해제에 집중할 수 있도록 미리보기를 접었습니다
            </span>
            <button
              type="button"
              onClick={() => onToggleHidden(false)}
              className="mt-3 px-4 py-2 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface)] text-[13px] font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              16:9 슬라이드 미리보기 열기
            </button>
          </div>
        ) : (
          <>
            {/* 16:9 Live Slide Canvas */}
            <article
              style={{
                backgroundColor: activePreviewTheme.bg,
                color: activePreviewTheme.text,
                borderColor: activePreviewTheme.isDark
                  ? 'rgba(255, 255, 255, 0.14)'
                  : 'rgba(28, 25, 23, 0.16)',
              }}
              className="w-full aspect-video rounded-[2px] border p-5 sm:p-8 lg:p-9 xl:p-11 relative overflow-hidden transition-[background-color,color,border-color] duration-200 ease-out"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activePreviewTheme.id}-${previewSlideIdx}`}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="w-full h-full flex flex-col justify-between"
                >
                  {/* Slide Top Header Bar */}
                  <div className="flex items-center justify-between gap-4">
                    <span
                      style={{ color: activePreviewTheme.accent }}
                      className="font-mono text-[10px] sm:text-[11.5px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap truncate"
                    >
                      {previewSlideIdx === 0
                        ? '2 TIMOTHY 4:2 · SERMON EDITORIAL'
                        : previewSlideIdx === 1
                        ? '2026 FIELD REPORT · KEY METRICS'
                        : 'ANNUAL MINISTRY ARCHIVE · 2026'}
                    </span>

                    <div
                      style={{ color: activePreviewTheme.muted }}
                      className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums tracking-[0.06em] whitespace-nowrap shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSlideIdx(
                            (prev) => (prev - 1 + TOTAL_PREVIEW_SLIDES) % TOTAL_PREVIEW_SLIDES
                          );
                          onRestorePinFocus();
                        }}
                        aria-label="이전 샘플 슬라이드"
                        title="이전 샘플 슬라이드"
                        className="w-5 h-5 rounded-[2px] inline-flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-current/10 transition-opacity cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                      <span>
                        0{previewSlideIdx + 1} / 0{TOTAL_PREVIEW_SLIDES}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSlideIdx((prev) => (prev + 1) % TOTAL_PREVIEW_SLIDES);
                          onRestorePinFocus();
                        }}
                        aria-label="다음 샘플 슬라이드"
                        title="다음 샘플 슬라이드"
                        className="w-5 h-5 rounded-[2px] inline-flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-current/10 transition-opacity cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>

                  {/* Slide Center Body */}
                  {previewSlideIdx === 0 && (
                    <div className="my-auto py-2 sm:py-4">
                      <div
                        style={{ backgroundColor: activePreviewTheme.accent }}
                        className="w-8 sm:w-10 h-[2px] mb-3 sm:mb-5"
                        aria-hidden="true"
                      />

                      <blockquote className="m-0">
                        <p
                          style={{ color: activePreviewTheme.text }}
                          className="font-[family-name:var(--font-serif)] text-lg sm:text-2xl lg:text-3xl font-semibold tracking-[-0.025em] leading-[1.42] break-keep"
                        >
                          너는 말씀을 전파하라
                          <br />
                          때를 얻든지 못 얻든지{' '}
                          <span style={{ color: activePreviewTheme.accent }}>
                            항상 힘쓰라
                          </span>
                        </p>
                      </blockquote>

                      <p
                        style={{ color: activePreviewTheme.muted }}
                        className="mt-2.5 sm:mt-4 text-[12px] sm:text-[13.5px] font-medium tracking-[-0.01em] break-keep"
                      >
                        디모데후서 4장 2절 · 사역과 강단을 위한 에디토리얼 인용 지면
                      </p>
                    </div>
                  )}

                  {previewSlideIdx === 1 && (
                    <div className="my-auto py-2 sm:py-4 space-y-3.5 sm:space-y-5">
                      <div className="grid grid-cols-3 gap-3 sm:gap-5">
                        {[
                          { value: '12개국', label: '협력 현지 선교지' },
                          { value: '1,480+', label: '말씀·제자 양육 수료' },
                          { value: '100%', label: '로컬 오프라인 보관' },
                        ].map((metric, mIdx) => (
                          <div
                            key={mIdx}
                            style={{
                              borderColor: activePreviewTheme.isDark
                                ? 'rgba(255, 255, 255, 0.16)'
                                : 'rgba(28, 25, 23, 0.16)',
                            }}
                            className="pt-2 sm:pt-3 border-t space-y-1"
                          >
                            <div
                              style={{
                                color:
                                  mIdx === 0
                                    ? activePreviewTheme.accent
                                    : activePreviewTheme.text,
                              }}
                              className="font-mono text-lg sm:text-2xl lg:text-3xl font-bold tracking-[-0.03em] tabular-nums leading-none"
                            >
                              {metric.value}
                            </div>
                            <div
                              style={{ color: activePreviewTheme.muted }}
                              className="text-[11px] sm:text-[12.5px] font-medium leading-snug break-keep"
                            >
                              {metric.label}
                            </div>
                          </div>
                        ))}
                      </div>

                      <p
                        style={{ color: activePreviewTheme.muted }}
                        className="text-[12px] sm:text-[13.5px] font-medium tracking-[-0.01em] break-keep"
                      >
                        현장의 결실과 주요 지표를 과장 없이 명료한 수치와 여백으로 정리합니다
                      </p>
                    </div>
                  )}

                  {previewSlideIdx === 2 && (
                    <div className="my-auto py-2 sm:py-4">
                      <div
                        style={{ color: activePreviewTheme.accent }}
                        className="font-mono text-[10px] sm:text-[11.5px] font-semibold tracking-[0.16em] uppercase mb-2 sm:mb-3"
                      >
                        KWAVE MISSION EDITORIAL
                      </div>

                      <h3
                        style={{ color: activePreviewTheme.text }}
                        className="font-[family-name:var(--font-serif)] text-lg sm:text-2xl lg:text-3xl font-semibold tracking-[-0.03em] leading-[1.34] break-keep"
                      >
                        어둠을 비추는
                        <br />
                        <span style={{ color: activePreviewTheme.accent }}>
                          2026 현장 사역 결산
                        </span>
                      </h3>

                      <p
                        style={{ color: activePreviewTheme.muted }}
                        className="mt-2.5 sm:mt-4 text-[12px] sm:text-[13px] font-medium tracking-[0.01em] break-keep"
                      >
                        2026년 11월 · 케이웨이브 미션 선교지원실
                      </p>
                    </div>
                  )}

                  {/* Slide Bottom Framing Caption */}
                  <div
                    style={{
                      borderColor: activePreviewTheme.isDark
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(28, 25, 23, 0.12)',
                      color: activePreviewTheme.muted,
                    }}
                    className="pt-2.5 sm:pt-3.5 border-t flex items-center justify-between gap-4 text-[11px] sm:text-[12px] font-medium tracking-[0.02em]"
                  >
                    <span className="truncate">
                      {previewSlideIdx === 0
                        ? 'Report M · 16:9 Editorial Framing'
                        : previewSlideIdx === 1
                        ? 'Report M · Ministry Summary Layout'
                        : 'Report M · Editorial Cover Layout'}
                    </span>
                    <span className="font-mono text-[10.5px] sm:text-[11px] opacity-80 whitespace-nowrap shrink-0">
                      16 : 9
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </article>

            {/* Interactive Real Slide Theme Switcher */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                <div
                  role="radiogroup"
                  aria-label="슬라이드 테마 미리보기 선택"
                  className="flex items-center gap-2 shrink-0"
                >
                  {previewThemes.map((themeItem) => {
                    const isSelected = activePreviewTheme.id === themeItem.id;
                    return (
                      <button
                        key={themeItem.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={themeItem.name}
                        title={themeItem.name}
                        onClick={() => {
                          onSelectTheme(themeItem.id);
                          onRestorePinFocus();
                        }}
                        style={{ backgroundColor: themeItem.bg }}
                        className={`w-7 h-7 rounded-[2px] border relative overflow-hidden transition-all duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--studio-accent)] ${
                          isSelected
                            ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)] ring-offset-2 ring-offset-[var(--studio-bg)]'
                            : 'border-[var(--studio-border-strong)] hover:border-[var(--studio-accent)]/60 hover:scale-105'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: themeItem.accent }}
                          className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-[1px]"
                        />
                      </button>
                    );
                  })}
                </div>

                <span
                  className="h-3.5 w-px bg-[var(--studio-border)] shrink-0"
                  aria-hidden="true"
                />

                <span className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--studio-ink)] whitespace-nowrap">
                  <span>{themePrimaryName}</span>
                  {themeEnglishSubtitle && (
                    <span className="hidden sm:inline font-medium text-[var(--studio-ink-muted)] ml-1">
                      {themeEnglishSubtitle}
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-[12px] break-keep ${
                    !hasAccountOrPin
                      ? 'font-semibold text-[var(--studio-ink-secondary)]'
                      : 'font-medium text-[var(--studio-ink-muted)]'
                  }`}
                >
                  클릭하여 실제 슬라이드 테마를 미리 체험해 보세요
                </span>
                {isGateMode && hasAccountOrPin && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleHidden(true);
                      onRestorePinFocus();
                    }}
                    className="text-[12px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[var(--studio-border-strong)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    숨기기
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
