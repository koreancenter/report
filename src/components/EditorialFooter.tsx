import React, { useState, useRef } from 'react';
import {
  Check,
  Copy,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Mail,
  Globe,
  ShieldCheck,
  LayoutList,
  GalleryHorizontalEnd,
} from 'lucide-react';
import {
  LEGAL_NOTICE_SLIDES,
  ORGANIZATION_INFO,
  RELATED_SITES,
  LegalTabKey,
} from '../data/legalNotices';

export interface EditorialFooterProps {
  onOpenLegalTab?: (tab: LegalTabKey) => void;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  id?: string;
}

export const EditorialFooter: React.FC<EditorialFooterProps> = ({
  onOpenLegalTab,
  onToast,
  id = 'colophon-footer',
}) => {
  const [copiedKakao, setCopiedKakao] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'slide' | 'all'>('slide');
  const touchStartXRef = useRef<number | null>(null);

  const totalSlides = LEGAL_NOTICE_SLIDES.length;
  const activeSlide = LEGAL_NOTICE_SLIDES[activeSlideIdx];

  const handlePrevSlide = () => {
    setActiveSlideIdx((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNextSlide = () => {
    setActiveSlideIdx((prev) => (prev + 1) % totalSlides);
  };

  const handleDeckKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (viewMode !== 'slide') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrevSlide();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNextSlide();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 42) return;
    if (delta < 0) handleNextSlide();
    else handlePrevSlide();
  };

  const handleCopyText = async (value: string, label: string, kind: 'kakao' | 'email') => {
    try {
      await navigator.clipboard.writeText(value);
      if (kind === 'kakao') {
        setCopiedKakao(true);
        setTimeout(() => setCopiedKakao(false), 2000);
      } else {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      }
      onToast?.('success', `${label} (${value})가 클립보드에 복사되었습니다.`, '복사 완료');
    } catch (_) {}
  };

  return (
    <footer
      id={id}
      aria-label="K-WAVE MISSION 단체 정보, 관련 사이트 및 법적 고지"
      className="w-full pt-12 sm:pt-16 pb-12 border-t border-[var(--studio-border-strong)] font-[family-name:var(--font-editorial-sans)] text-[var(--studio-ink)] select-text"
    >
      {/* Top Row: Organization Info + Always-Visible Related Sites Listbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Organization Identity (단체 정보) */}
        <section
          aria-labelledby="footer-org-heading"
          itemScope
          itemType="https://schema.org/Organization"
          className="lg:col-span-7 space-y-6"
        >
          <div className="space-y-3">
            <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[var(--studio-ink-muted)]">
              단체 정보 · Organization
            </p>
            <div>
              <h2
                id="footer-org-heading"
                itemProp="name"
                className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.12] text-[var(--studio-ink)]"
              >
                {ORGANIZATION_INFO.brandName}
              </h2>
              <p className="mt-2 text-[14.5px] sm:text-[15.5px] font-medium tracking-[-0.01em] text-[var(--studio-ink-muted)]">
                {ORGANIZATION_INFO.tagline}
              </p>
            </div>
            <p
              itemProp="description"
              className="max-w-[54ch] text-[15px] sm:text-[15.5px] leading-[1.72] text-[var(--studio-ink-secondary)] break-keep"
            >
              {ORGANIZATION_INFO.description}
            </p>
          </div>

          <address className="not-italic pt-5 border-t border-[var(--studio-border)] space-y-3">
            <p className="text-[14px] font-medium text-[var(--studio-ink)] tabular-nums">
              <span itemProp="alternateName">{ORGANIZATION_INFO.nameKo}</span>
              <span aria-hidden="true" className="mx-2 text-[var(--studio-ink-muted)]">
                ·
              </span>
              <span className="text-[var(--studio-ink-secondary)]">
                고유번호{' '}
                <span itemProp="taxID" className="font-mono font-semibold text-[var(--studio-ink)]">
                  {ORGANIZATION_INFO.registrationNumber}
                </span>
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[14px]">
              <a
                href={ORGANIZATION_INFO.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                itemProp="url"
                className="group inline-flex items-center gap-1.5 font-mono font-medium text-[var(--studio-ink)] hover:text-[var(--studio-accent)] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                <Globe className="w-4 h-4 text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] shrink-0" strokeWidth={1.7} />
                <span>{ORGANIZATION_INFO.websiteDisplay}</span>
                <ExternalLink className="w-3 h-3 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.7} />
              </a>

              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <a
                  href={`mailto:${ORGANIZATION_INFO.email}`}
                  itemProp="email"
                  className="group inline-flex items-center gap-1.5 font-mono font-medium text-[var(--studio-ink)] hover:text-[var(--studio-accent)] hover:underline underline-offset-4 transition-colors"
                >
                  <Mail className="w-4 h-4 text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] shrink-0" strokeWidth={1.7} />
                  <span>{ORGANIZATION_INFO.email}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText(ORGANIZATION_INFO.email, '이메일', 'email')}
                  className="p-1 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                  title="이메일 복사"
                  aria-label="이메일 주소 복사"
                >
                  {copiedEmail ? (
                    <Check className="w-3.5 h-3.5 text-[var(--studio-ink)]" strokeWidth={2} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.7} />
                  )}
                </button>
              </span>

              <button
                type="button"
                onClick={() => handleCopyText(ORGANIZATION_INFO.kakaoId, '카카오톡 ID', 'kakao')}
                className="group inline-flex items-center gap-1.5 font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                title="클릭하여 카카오톡 ID 복사"
              >
                <span>
                  카카오톡:{' '}
                  <span className="font-mono font-semibold text-[var(--studio-ink)]">
                    {ORGANIZATION_INFO.kakaoId}
                  </span>
                </span>
                {copiedKakao ? (
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--studio-ink)]">
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>복사됨</span>
                  </span>
                ) : (
                  <Copy
                    className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] transition-colors"
                    strokeWidth={1.7}
                  />
                )}
              </button>
            </div>
          </address>

          {/* Movement Affiliation Banner */}
          <div className="pt-1">
            <a
              href={ORGANIZATION_INFO.movementUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center justify-between gap-4 px-4 py-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] hover:border-[var(--studio-ink)] transition-colors"
            >
              <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--studio-ink)] whitespace-nowrap">
                {ORGANIZATION_INFO.movementName}
              </span>
              <span
                aria-hidden="true"
                className="text-[13.5px] font-medium text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] transition-colors shrink-0"
              >
                ↗
              </span>
            </a>
          </div>
        </section>

        {/* Related Sites Always-Visible Listbox (관련 사이트 리스트 박스) */}
        <section
          aria-labelledby="footer-sites-heading"
          className="lg:col-span-5 space-y-3"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h3
              id="footer-sites-heading"
              className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[var(--studio-ink-muted)]"
            >
              관련 사이트 · Related Sites
            </h3>
            <span className="font-mono text-[12px] font-medium tabular-nums text-[var(--studio-ink-muted)]">
              {String(RELATED_SITES.length).padStart(2, '0')}
            </span>
          </div>

          <ul
            role="list"
            aria-label="관련 사이트 목록"
            className="border border-[var(--studio-border-strong)] rounded-[2px] bg-[var(--studio-surface-elevated)] divide-y divide-[var(--studio-border)] overflow-hidden"
          >
            {RELATED_SITES.map((site, idx) => (
              <li key={site.href}>
                <a
                  href={site.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 px-4 py-2.5 hover:bg-[var(--studio-surface-hover)] transition-colors"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-[11.5px] tabular-nums text-[var(--studio-ink-muted)] shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[14px] font-medium text-[var(--studio-ink)] truncate">
                      {site.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-[11.5px] text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink-secondary)] transition-colors">
                      {site.host}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[13px] font-medium text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] transition-colors"
                    >
                      ↗
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Bottom Row: Distinctive Slide-Style Legal Notice Deck (Full DOM mounted for Google SEO) */}
      <section
        aria-labelledby="footer-legal-heading"
        onKeyDown={handleDeckKeyDown}
        className="mt-12 sm:mt-14 pt-10 border-t border-[var(--studio-border)] space-y-5"
      >
        {/* Legal Deck Masthead & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.12em] uppercase text-[var(--studio-ink-muted)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--studio-ink)] shrink-0" strokeWidth={1.8} />
              <span>Legal Notices · 법적 고지</span>
            </div>
            <h3
              id="footer-legal-heading"
              className="text-[20px] sm:text-[22px] font-bold tracking-[-0.025em] text-[var(--studio-ink)]"
            >
              Report M 정책 및 법적 고지
            </h3>
            <p className="text-[13.5px] text-[var(--studio-ink-muted)]">
              개인정보 수집 없음 · 쿠키 미사용 · MIT 오픈소스 라이선스 · 슬라이드 형태로 한눈에 확인하세요.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="법적 고지 보기 방식"
              className="inline-flex border border-[var(--studio-border-strong)] rounded-[2px] overflow-hidden bg-[var(--studio-surface-elevated)]"
            >
              <button
                type="button"
                onClick={() => setViewMode('slide')}
                aria-pressed={viewMode === 'slide'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'slide'
                    ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                    : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                <GalleryHorizontalEnd className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>슬라이드</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                aria-pressed={viewMode === 'all'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium border-l border-[var(--studio-border)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'all'
                    ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                    : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>전체 펼쳐보기</span>
              </button>
            </div>

            {viewMode === 'slide' && (
              <div className="inline-flex items-center gap-1 border border-[var(--studio-border-strong)] rounded-[2px] bg-[var(--studio-surface-elevated)] px-1 py-1">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="이전 법적 고지 슬라이드"
                  className="w-7 h-7 rounded-[2px] inline-flex items-center justify-center text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.8} />
                </button>
                <span
                  aria-live="polite"
                  className="px-2 font-mono text-[12.5px] font-semibold tabular-nums text-[var(--studio-ink)] whitespace-nowrap"
                >
                  {String(activeSlideIdx + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="다음 법적 고지 슬라이드"
                  className="w-7 h-7 rounded-[2px] inline-flex items-center justify-center text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Section Index Tab Rail */}
        <nav
          aria-label="법적 고지 항목 바로가기"
          className="flex items-center gap-5 sm:gap-7 border-b border-[var(--studio-border)] overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {LEGAL_NOTICE_SLIDES.map((slide, idx) => {
            const isActive = viewMode === 'slide' ? idx === activeSlideIdx : false;
            return (
              <button
                key={slide.key}
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => {
                  setViewMode('slide');
                  setActiveSlideIdx(idx);
                }}
                className={`group relative flex items-baseline gap-1.5 py-2.5 text-[13.5px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[var(--studio-ink)] font-semibold'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                }`}
              >
                <span className="font-mono text-[11.5px] tabular-nums opacity-75">
                  {slide.index}
                </span>
                <span>{slide.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--studio-ink)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Legal Slides Container — ALL articles remain mounted in the DOM for search engine indexing */}
        <div
          className="border border-[var(--studio-border-strong)] rounded-[2px] bg-[var(--studio-surface-elevated)] overflow-hidden"
          onTouchStart={viewMode === 'slide' ? handleTouchStart : undefined}
          onTouchEnd={viewMode === 'slide' ? handleTouchEnd : undefined}
        >
          {viewMode === 'slide' ? (
            <>
              <div
                className="flex transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{ transform: `translateX(-${activeSlideIdx * 100}%)` }}
                aria-roledescription="carousel"
                aria-label="법적 고지 슬라이드"
              >
                {LEGAL_NOTICE_SLIDES.map((slide, idx) => (
                  <article
                    key={slide.key}
                    id={`legal-slide-${slide.key}`}
                    aria-roledescription="slide"
                    aria-label={`${slide.index} ${slide.label}`}
                    aria-hidden={idx !== activeSlideIdx}
                    className="w-full shrink-0 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 pb-4 border-b border-[var(--studio-border)]">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
                          <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--studio-ink-muted)]">
                            {slide.index}
                          </span>
                          <h4 className="text-[19px] sm:text-[22px] font-bold tracking-[-0.025em] text-[var(--studio-ink)]">
                            {slide.label}
                          </h4>
                          <span className="text-[13.5px] font-medium text-[var(--studio-ink-muted)]">
                            {slide.headline}
                          </span>
                        </div>
                        <span className="font-mono text-[12px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                          {slide.badge}
                        </span>
                      </div>

                      <p className="max-w-[74ch] text-[14.5px] sm:text-[15px] leading-[1.75] text-[var(--studio-ink-secondary)] break-keep">
                        {slide.summary}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5 pt-2">
                        {slide.clauses.map((clause) => (
                          <div
                            key={`${slide.key}-${clause.code}`}
                            className="space-y-1.5 pt-3.5 border-t border-[var(--studio-border)]"
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <h5 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                                <span className="font-mono text-[12px] tabular-nums text-[var(--studio-ink-muted)] mr-1.5">
                                  {clause.code}
                                </span>
                                {clause.title}
                              </h5>
                              {clause.meta && (
                                <span className="font-mono text-[11.5px] text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                                  {clause.meta}
                                </span>
                              )}
                            </div>
                            <p className="text-[13.5px] leading-[1.68] text-[var(--studio-ink-secondary)] break-keep">
                              {clause.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Slide Progress & Bottom Step Bar */}
              <div className="px-6 sm:px-8 lg:px-10 py-3.5 bg-[var(--studio-surface)] border-t border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="슬라이드 페이지 선택">
                    {LEGAL_NOTICE_SLIDES.map((slide, idx) => {
                      const isActive = idx === activeSlideIdx;
                      return (
                        <button
                          key={slide.key}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`${slide.index} ${slide.label} 보기`}
                          onClick={() => setActiveSlideIdx(idx)}
                          className={`h-1.5 rounded-[1px] transition-all cursor-pointer ${
                            isActive
                              ? 'w-7 bg-[var(--studio-ink)]'
                              : 'w-2.5 bg-[var(--studio-border-strong)] hover:bg-[var(--studio-ink-muted)]'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="text-[12.5px] font-medium text-[var(--studio-ink-muted)] truncate">
                    {activeSlide.index} · {activeSlide.label}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {onOpenLegalTab && (
                    <button
                      type="button"
                      onClick={() => onOpenLegalTab(activeSlide.key)}
                      className="text-[12.5px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      큰 창으로 보기
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    className="text-[12.5px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    ← 이전
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    className="text-[12.5px] font-semibold text-[var(--studio-ink)] hover:opacity-75 transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    다음 →
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="divide-y divide-[var(--studio-border-strong)]">
              {LEGAL_NOTICE_SLIDES.map((slide) => (
                <article
                  key={slide.key}
                  id={`legal-expanded-${slide.key}`}
                  className="p-6 sm:p-8 lg:p-10 space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 pb-3 border-b border-[var(--studio-border)]">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--studio-ink-muted)]">
                        {slide.index}
                      </span>
                      <h4 className="text-[18px] sm:text-[20px] font-bold tracking-[-0.02em] text-[var(--studio-ink)]">
                        {slide.label}
                      </h4>
                      <span className="text-[13.5px] font-medium text-[var(--studio-ink-muted)]">
                        {slide.headline}
                      </span>
                    </div>
                    <span className="font-mono text-[12px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                      {slide.badge}
                    </span>
                  </div>
                  <p className="max-w-[74ch] text-[14.5px] leading-[1.75] text-[var(--studio-ink-secondary)] break-keep">
                    {slide.summary}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4 pt-1">
                    {slide.clauses.map((clause) => (
                      <div
                        key={`${slide.key}-all-${clause.code}`}
                        className="space-y-1 pt-3 border-t border-[var(--studio-border)]"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <h5 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            <span className="font-mono text-[12px] tabular-nums text-[var(--studio-ink-muted)] mr-1.5">
                              {clause.code}
                            </span>
                            {clause.title}
                          </h5>
                          {clause.meta && (
                            <span className="font-mono text-[11.5px] text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                              {clause.meta}
                            </span>
                          )}
                        </div>
                        <p className="text-[13.5px] leading-[1.68] text-[var(--studio-ink-secondary)] break-keep">
                          {clause.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Quiet Colophon Baseline */}
      <div className="mt-10 pt-5 border-t border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--studio-ink-muted)]">
        <span>
          Report M · {ORGANIZATION_INFO.legalLine}
        </span>
        <span className="font-mono tabular-nums">
          © 2011–{new Date().getFullYear()} {ORGANIZATION_INFO.brandName} · {ORGANIZATION_INFO.websiteDisplay}
        </span>
      </div>
    </footer>
  );
};
