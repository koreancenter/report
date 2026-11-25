import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  X,
  AlertTriangle,
  Building2,
  Mail,
  Globe,
  ExternalLink,
  Lock,
  Code2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  LocalAccountProfile,
  getLocalAccountProfile,
  isVaultPinSet,
} from '../utils/vaultCrypto';

export interface LegalNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
  onOpenLocalAccount?: () => void;
}

type TabKey = 'privacy' | 'disclaimer' | 'developer' | 'licenses' | 'security';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'privacy', label: '로컬 우선 프라이버시' },
  { key: 'disclaimer', label: '법적 면책 고지' },
  { key: 'developer', label: '개발 및 사역팀' },
  { key: 'licenses', label: '서체 & 오픈소스' },
  { key: 'security', label: '보안 아키텍처' },
];

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({
  isOpen,
  onClose,
  localAccount = null,
  isPinSet,
  onOpenLocalAccount,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('privacy');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const effectiveAccount = localAccount ?? (isOpen ? getLocalAccountProfile() : null);
  const effectivePinSet = isPinSet ?? (isOpen ? isVaultPinSet() : false);

  const handleSelectTab = (key: TabKey) => {
    setActiveTab(key);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[var(--studio-backdrop)] flex items-center justify-center p-3 sm:p-6 select-none font-[family-name:var(--font-editorial-sans)]"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.985, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.985, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl h-[min(640px,88vh)] bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden flex flex-col text-[var(--studio-ink)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-8 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[var(--studio-accent)] mt-1 shrink-0" strokeWidth={1.6} />
                <div>
                  <h3
                    id="legal-modal-title"
                    className="text-[17px] sm:text-lg font-semibold text-[var(--studio-ink)] tracking-[-0.02em]"
                  >
                    Report M 정보 및 법적 고지
                  </h3>
                  <p className="text-xs text-[var(--studio-ink-muted)] mt-1">
                    데이터 주권 보장, 면책 고지 및 오픈소스 라이선스 안내
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 -mr-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Editorial Underline Tab Rail */}
            <nav
              role="tablist"
              aria-label="법적 고지 항목"
              className="flex items-center px-6 sm:px-8 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] gap-6 overflow-x-auto scrollbar-none shrink-0"
            >
              {TABS.map(({ key, label }) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTab(key)}
                    className={`py-3.5 border-b-2 -mb-px text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                        : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Fixed-Frame Scrollable Editorial Content (zero vertical height jump across tabs) */}
            <div
              ref={scrollContainerRef}
              className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-8 py-6 sm:py-7 text-[var(--studio-ink-secondary)] text-[13px] leading-[1.8] custom-scrollbar"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  role="tabpanel"
                >
                  {/* Tab 1: Local-First Privacy */}
                  {activeTab === 'privacy' && (
                    <div className="space-y-6">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-accent)]">
                          <Lock className="w-3.5 h-3.5" strokeWidth={1.7} />
                          <span>로컬 브라우저 완결형 저장 구조</span>
                        </div>
                        <p className="text-[13.5px] text-[var(--studio-ink-secondary)] leading-[1.82]">
                          Report M에서 작성되는 모든 설교문, 강연 대본, 프레젠테이션 슬라이드 및 업로드 이미지는{' '}
                          <strong className="text-[var(--studio-ink)] font-semibold">
                            사용자의 기기(브라우저 메모리 및 로컬 저장소)에만 안전하게 보관
                          </strong>
                          되며, 외부 원격 서버나 클라우드로 일체 전송되지 않습니다.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-6 border-t border-[var(--studio-border)]">
                        <div className="space-y-1.5">
                          <h4 className="text-[13px] font-semibold text-[var(--studio-ink)]">
                            01 · 원격 추적 및 텔레메트리 없음
                          </h4>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8]">
                            사용자의 타이핑 내용, 마우스 이동, 슬라이드 구성 데이터를 수집하는 트래커나 로깅 코드가 존재하지 않습니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[13px] font-semibold text-[var(--studio-ink)]">
                            02 · 오프라인 독립 구동
                          </h4>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8]">
                            인터넷 연결이 불안정한 해외 선교지나 강연장에서도 브라우저 단독으로 안정적인 프레젠테이션이 가능합니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[13px] font-semibold text-[var(--studio-ink)]">
                            03 · 단일 영구 보존 HTML
                          </h4>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8]">
                            단일 파일 내보내기를 통해 스타일과 스크립트가 자체 포함된 독립형 HTML 파일을 내려받으면 플랫폼 종속 없이 영구 보존할 수 있습니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[13px] font-semibold text-[var(--studio-ink)]">
                            04 · 로컬 계정 및 PIN 잠금 지원
                          </h4>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8]">
                            공용 강연대나 방송실 PC에서 타인이 원고를 임의로 열람하지 못하도록 브라우저 전용 로컬 계정과 선택형 4자리 PIN 잠금 기능을 제공합니다.
                          </p>
                        </div>
                      </div>

                      {/* Unified Local Account Readout */}
                      <div className="pt-6 border-t border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {effectiveAccount || effectivePinSet ? (
                            <UserCheck className="w-4 h-4 text-[var(--studio-accent)] mt-0.5 shrink-0" />
                          ) : (
                            <UserPlus className="w-4 h-4 text-[var(--studio-ink-muted)] mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--studio-ink)] truncate">
                              {effectiveAccount
                                ? `활성 로컬 계정: ${effectiveAccount.accountName}`
                                : effectivePinSet
                                ? '로컬 PIN 잠금 활성화됨'
                                : '아직 로컬 계정이 설정되지 않았습니다'}
                            </div>
                            <div className="text-[11.5px] text-[var(--studio-ink-muted)] mt-0.5">
                              {effectivePinSet
                                ? 'SHA-256 4자리 브라우저 잠금 PIN 보호 중'
                                : '원할 때 브라우저 전용 로컬 계정과 선택형 잠금 PIN을 만들 수 있습니다'}
                            </div>
                          </div>
                        </div>

                        {onOpenLocalAccount && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenLocalAccount();
                            }}
                            className="text-xs font-semibold text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                          >
                            {effectiveAccount || effectivePinSet ? '내 계정 관리 →' : '로컬 계정 만들기 →'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Disclaimers */}
                  {activeTab === 'disclaimer' && (
                    <div className="divide-y divide-[var(--studio-border)]">
                      <div className="pb-6 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-accent)]">
                          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.7} />
                          <span>브라우저 로컬 저장소 및 캐시 데이터 주의사항</span>
                        </div>
                        <p className="text-[13px] text-[var(--studio-ink-secondary)] leading-[1.82]">
                          로컬 우선 아키텍처 특성상 브라우저의 방문 기록 및 캐시 삭제를 실행하거나 시크릿 모드를 닫으면 로컬에 보관된 작업 내역이 초기화될 수 있습니다.{' '}
                          <strong className="text-[var(--studio-ink)] font-semibold">
                            정기적으로 마크다운 다운로드 또는 독립형 HTML 내보내기를 통해 외부에 백업
                          </strong>
                          하시기 바랍니다.
                        </p>
                      </div>

                      <div className="py-6 space-y-2">
                        <h4 className="text-[13.5px] font-semibold text-[var(--studio-ink)]">
                          01 · 성경 본문 및 인용문 저작권 안내
                        </h4>
                        <p className="text-[13px] text-[var(--studio-ink-secondary)] leading-[1.82]">
                          기본 예제 대본에 수록된 성경 구절 및 고전 문헌 인용구는 비영리 복음 전파 및 강연 연구 지원 목적의 공정 이용 가이드라인을 따릅니다. 사용자가 작성한 독자적인 강의 원고 및 설교문의 저작권은 전적으로 사용자 본인에게 있습니다.
                        </p>
                      </div>

                      <div className="pt-6 space-y-2">
                        <h4 className="text-[13.5px] font-semibold text-[var(--studio-ink)]">
                          02 · 서비스 제공 및 보증의 한계
                        </h4>
                        <p className="text-[13px] text-[var(--studio-ink-secondary)] leading-[1.82]">
                          Report M은 사역자와 강연자를 위해 무상 제공되는 오픈 소프트웨어입니다. 사용자의 기기 고장, 브라우저 업데이트 충돌, 사용자 실수로 인한 데이터 손실에 대해 법적 책임을 지지 않으므로 정기적인 파일 백업을 권장합니다.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Tab 3: Developer & Ministry Team */}
                  {activeTab === 'developer' && (
                    <div className="space-y-6">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-accent)]">
                          <Building2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                          <span>개발 및 사역 지원</span>
                        </div>
                        <h4 className="text-lg font-semibold tracking-[-0.02em] text-[var(--studio-ink)] flex flex-wrap items-baseline gap-2.5">
                          <span>케이웨이브 미션 사역지원팀</span>
                          <span className="text-xs font-normal text-[var(--studio-ink-muted)]">
                            K-Wave Mission Support Team
                          </span>
                        </h4>
                        <p className="text-[13px] text-[var(--studio-ink-secondary)] leading-[1.82]">
                          크리스천 사역자, 목회자, 문화 선교사 및 강연자를 위한 텍스트 중심 미니멀리즘 프레젠테이션 저작 환경과 독립형 배포 생태계를 지원합니다.
                        </p>
                      </div>

                      <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)]">
                        <a
                          href="https://www.kwavemission.org"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-4 py-3.5 px-1 text-[var(--studio-ink)] hover:text-[var(--studio-accent)] transition-colors group cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Globe className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">공식 웹페이지</div>
                              <div className="text-xs font-mono text-[var(--studio-ink-secondary)] truncate mt-0.5">
                                www.kwavemission.org
                              </div>
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0 group-hover:text-[var(--studio-accent)] transition-colors" />
                        </a>

                        <a
                          href="mailto:admin@kwavemission.org"
                          className="flex items-center justify-between gap-4 py-3.5 px-1 text-[var(--studio-ink)] hover:text-[var(--studio-accent)] transition-colors group cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Mail className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">사역 및 기술 지원 이메일</div>
                              <div className="text-xs font-mono text-[var(--studio-ink-secondary)] truncate mt-0.5">
                                admin@kwavemission.org
                              </div>
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0 group-hover:text-[var(--studio-accent)] transition-colors" />
                        </a>
                      </div>

                      <p className="text-xs text-[var(--studio-ink-muted)] leading-[1.8]">
                        기술적 오류 제보, 사역 협력, 서체 및 템플릿 기증 문의는 공식 사역 이메일로 연락주시면 신속히 지원해 드립니다.
                      </p>
                    </div>
                  )}

                  {/* Tab 4: Open-Source & Font Licenses */}
                  {activeTab === 'licenses' && (
                    <div className="divide-y divide-[var(--studio-border)]">
                      {[
                        {
                          name: 'Pretendard, Plus Jakarta Sans & JetBrains Mono',
                          license: 'OFL / Apache 2.0',
                          desc: '높은 가독성과 에디토리얼 산세리프 및 고정폭 숫자 정렬을 위한 오픈소스 서체 라이선스를 준수합니다.',
                        },
                        {
                          name: 'IBM Plex Sans KR & Noto Sans KR',
                          license: 'SIL OFL 1.1',
                          desc: '다국어 및 한글 장문 리포트 조판을 위한 오픈 폰트 라이선스 규정을 준수합니다.',
                        },
                        {
                          name: 'Cormorant Garamond, Noto Serif KR & Gowun Batang',
                          license: 'SIL OFL 1.1',
                          desc: '슬라이드 명조·클래식 테마 프리셋 선택 시 사용되는 오픈소스 세리프 서체입니다.',
                        },
                        {
                          name: 'React, Lucide Icons, Tailwind CSS & Motion',
                          license: 'MIT / ISC License',
                          desc: '검증된 오픈소스 UI 프레임워크 및 아이콘 라이브러리 컴포넌트를 기반으로 구축되었습니다.',
                        },
                      ].map((item) => (
                        <div key={item.name} className="py-5 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex items-baseline justify-between gap-4">
                            <span className="text-[13px] font-semibold text-[var(--studio-ink)] flex items-center gap-2 min-w-0">
                              <Code2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                              <span className="truncate">{item.name}</span>
                            </span>
                            <span className="font-mono text-[11px] text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                              {item.license}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8] pl-5.5">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tab 5: Security Architecture */}
                  {activeTab === 'security' && (
                    <div className="space-y-6">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-accent)]">
                          <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.7} />
                          <span>비침해적 클라이언트 보안 아키텍처</span>
                        </div>
                        <p className="text-[13.5px] text-[var(--studio-ink-secondary)] leading-[1.82]">
                          Report M은 사용자의 저작 자유와 프라이버시를 침해하지 않는 클라이언트 완결형 보안 설계를 채택하고 있습니다. 외부 AI 연동, 원고 내용 분석, 무단 추적을 일체 수행하지 않습니다.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-6 border-t border-[var(--studio-border)]">
                        <div className="space-y-1.5">
                          <h4 className="text-[13px] font-semibold text-[var(--studio-ink)]">
                            01 · 별도 서버 가입 없는 로컬 계정
                          </h4>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8]">
                            외부 로그인 없이 브라우저를 여는 즉시 저작을 시작하거나, 기기에만 저장되는 로컬 계정을 만들어 작업 환경을 정돈할 수 있습니다.
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-[13px] font-semibold text-[var(--studio-ink)]">
                            02 · 로컬 Web Crypto API 암호화
                          </h4>
                          <p className="text-xs text-[var(--studio-ink-secondary)] leading-[1.8]">
                            PIN 잠금(SHA-256) 및 배포 HTML 비밀번호 잠금(AES-256-GCM)은 모두 브라우저 내장 표준 Web Crypto API로 처리됩니다.
                          </p>
                        </div>
                      </div>

                      {onOpenLocalAccount && (
                        <div className="pt-6 border-t border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <span className="text-xs text-[var(--studio-ink-muted)]">
                            {effectiveAccount
                              ? `현재 계정: ${effectiveAccount.accountName}${effectivePinSet ? ' (PIN 잠금 활성)' : ''}`
                              : '현재 기기 브라우저에 로컬 계정을 바로 설정할 수 있습니다.'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenLocalAccount();
                            }}
                            className="text-xs font-semibold text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                          >
                            {effectiveAccount || effectivePinSet ? '내 계정 관리 →' : '로컬 계정 만들기 →'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Modal Footer */}
            <div className="px-6 sm:px-8 py-4 bg-[var(--studio-surface-alt)]/50 border-t border-[var(--studio-border)] flex items-center justify-between gap-4 shrink-0">
              <div className="text-[11px] text-[var(--studio-ink-muted)] flex items-center gap-2 min-w-0 truncate">
                <span>케이웨이브 미션 사역지원팀</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-mono text-[var(--studio-ink-secondary)]">
                  admin@kwavemission.org
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {onOpenLocalAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLocalAccount();
                    }}
                    className="px-4 py-2 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-xs font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {effectiveAccount || effectivePinSet ? '내 계정' : '로컬 계정 만들기'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                >
                  닫기
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
