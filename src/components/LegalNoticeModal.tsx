import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  X,
  FileText,
  Scale,
  Code2,
  Users,
  Cookie,
  UserCheck,
  UserPlus,
  Building2,
  Mail,
  Lock,
} from 'lucide-react';
import {
  LocalAccountProfile,
  getLocalAccountProfile,
  isVaultPinSet,
} from '../utils/vaultCrypto';

export type LegalTabKey = 'privacy' | 'terms' | 'licenses' | 'community' | 'cookies';

export interface LegalNoticeModalProps {
  isOpen: boolean;
  initialTab?: LegalTabKey;
  onClose: () => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
  isGuestSession?: boolean;
  isUnlocked?: boolean;
  onOpenLocalAccount?: () => void;
}

const TABS: { key: LegalTabKey; label: string }[] = [
  { key: 'privacy', label: '개인정보처리방침' },
  { key: 'terms', label: '이용약관' },
  { key: 'licenses', label: '오픈소스 라이선스' },
  { key: 'community', label: '커뮤니티 이용 규약' },
  { key: 'cookies', label: '쿠키 정책' },
];

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
  localAccount,
  isPinSet,
  isGuestSession = false,
  isUnlocked = true,
  onOpenLocalAccount,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTabKey>(initialTab);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const effectiveAccount = isGuestSession
    ? null
    : localAccount !== undefined
    ? localAccount
    : isOpen
    ? getLocalAccountProfile()
    : null;
  const effectivePinSet = isGuestSession
    ? false
    : isPinSet !== undefined
    ? isPinSet
    : isOpen
    ? isVaultPinSet()
    : false;

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [isOpen, initialTab]);

  const handleSelectTab = (key: LegalTabKey) => {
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
            className="w-full max-w-3xl h-[min(680px,90vh)] bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden flex flex-col text-[var(--studio-ink)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-8 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                <div>
                  <h3
                    id="legal-modal-title"
                    className="text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]"
                  >
                    Report M 정책 및 법적 고지
                  </h3>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                    개인정보 수집 없음 · 쿠키 미사용 · MIT 오픈소스 라이선스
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
                    className={`py-3.5 border-b-2 -mb-px text-[14px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
              className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-8 py-6 sm:py-7 text-[var(--studio-ink-secondary)] text-[15px] leading-[1.75] custom-scrollbar"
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
                  {/* Tab 1: Privacy Policy (Zero Personal Data Collection) */}
                  {activeTab === 'privacy' && (
                    <div className="space-y-6">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--studio-accent)]">
                          <Lock className="w-4 h-4" strokeWidth={1.75} />
                          <span>개인정보처리방침 · 개인정보 수집 없음 (Zero Collection)</span>
                        </div>
                        <p className="text-[15px] text-[var(--studio-ink-secondary)] leading-[1.75]">
                          Report M은 별도의 회원 가입 서버나 중앙 데이터베이스를 운영하지 않으며,{' '}
                          <strong className="text-[var(--studio-ink)] font-semibold">
                            성명·이메일·전화번호·IP 주소·작성 원고 등 어떠한 개인정보도 수집, 저장, 전송 또는 제3자에게 제공하지 않습니다.
                          </strong>
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-6 border-t border-[var(--studio-border)]">
                        <div className="space-y-1.5">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            01 · 브라우저 로컬 완결형 보관
                          </h4>
                          <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                            사용자가 입력한 설교문, 사역 보고서, 로컬 계정 별칭 및 테마 설정은 오직 현재 기기의 브라우저 저장소(`localStorage`) 내부에만 머무릅니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            02 · 원격 분석·AI 외부 전송 없음
                          </h4>
                          <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                            사용자 행동을 추적하는 텔레메트리, 광고 트래커, 외부 AI/LLM API 호출 코드가 일절 포함되지 않은 100% 오프라인 호환 앱입니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            03 · 기기 내 Web Crypto 보안
                          </h4>
                          <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                            선택형 4자리 PIN 잠금(`SHA-256`)과 배포용 단일 HTML 비밀번호 잠금(`AES-256-GCM`)은 외부 서버 없이 브라우저 내장 암호화 API로만 처리됩니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            04 · 개인정보 보호 문의처
                          </h4>
                          <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                            운영 단체: 케이웨이브 미션 선교지원실(고유번호 106-82-76139) · 문의: `admin@kwavemission.org`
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
                            <div className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                              {effectiveAccount
                                ? `활성 로컬 계정: ${effectiveAccount.accountName}`
                                : effectivePinSet
                                ? '로컬 PIN 잠금 활성화됨'
                                : '아직 로컬 계정이 설정되지 않았습니다'}
                            </div>
                            <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                              {effectivePinSet
                                ? 'SHA-256 4자리 브라우저 잠금 PIN 보호 중'
                                : '원할 때 브라우저 전용 로컬 계정과 선택형 잠금 PIN을 만들 수 있습니다'}
                            </div>
                          </div>
                        </div>

                        {isUnlocked && onOpenLocalAccount && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenLocalAccount();
                            }}
                            className="text-[14px] font-semibold text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                          >
                            {effectiveAccount || effectivePinSet ? '내 계정 관리 →' : '로컬 계정 만들기 →'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Terms of Service (Zero Personal Data Collection) */}
                  {activeTab === 'terms' && (
                    <div className="divide-y divide-[var(--studio-border)]">
                      <div className="pb-5 space-y-2">
                        <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--studio-accent)]">
                          <FileText className="w-4 h-4" strokeWidth={1.75} />
                          <span>이용약관 · 개인정보 수집 없음</span>
                        </div>
                        <p className="text-[15px] text-[var(--studio-ink-secondary)] leading-[1.75]">
                          Report M은 케이웨이브 미션 선교지원실이 선교사·목회자·강연자를 위해 무상으로 제공하는 로컬 우선 프레젠테이션 도구입니다. 회원가입이나 개인정보 제공 없이 즉시 이용할 수 있습니다.
                        </p>
                      </div>

                      <div className="py-5 space-y-1.5">
                        <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                          01 · 저작물의 권리 및 소유권
                        </h4>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                          사용자가 Report M을 통해 작성·편집·내보낸 모든 설교문, 사역 보고, 이미지 및 단일 HTML 파일의 저작권과 소유권은 전적으로 사용자 본인에게 있습니다.
                        </p>
                      </div>

                      <div className="py-5 space-y-1.5">
                        <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                          02 · 로컬 데이터 보관 및 백업 의무
                        </h4>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                          모든 편집 데이터는 브라우저 내부에만 저장되므로, 브라우저 캐시 삭제·초기화 또는 시크릿 창 종료 시 원고가 사라질 수 있습니다. 중요한 보고서는 `.md` 또는 단일 HTML 파일로 수시 백업해 주시기 바랍니다.
                        </p>
                      </div>

                      <div className="pt-5 space-y-1.5">
                        <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                          03 · 보증의 제한 및 운영 주체
                        </h4>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                          본 소프트웨어는 MIT 라이선스 조건에 따라 “있는 그대로(AS-IS)” 제공되며, 기기 장애나 사용자 부주의로 인한 데이터 손실에 대해서는 법적 책임을 부담하지 않습니다. (케이웨이브 미션 선교지원실 · 고유번호 106-82-76139)
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Tab 3: Open-Source Licenses (Report M MIT + Stack) */}
                  {activeTab === 'licenses' && (
                    <div className="space-y-6">
                      <div className="pb-5 border-b border-[var(--studio-border)] space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--studio-accent)]">
                            <Scale className="w-4 h-4" strokeWidth={1.75} />
                            <span>Report M License</span>
                          </div>
                          <span className="font-mono text-[13px] font-semibold text-[var(--studio-ink)]">
                            MIT License
                          </span>
                        </div>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                          Copyright (c) K-Wave Mission Support Team (케이웨이브 미션 선교지원실).
                          저작권 표시 및 본 허가 고지를 포함하는 조건으로, 사역 및 비영리·상업적 목적을 불문하고 누구나 자유롭게 사용, 복제, 수정 및 배포할 수 있습니다.
                        </p>
                      </div>

                      <div className="divide-y divide-[var(--studio-border)]">
                        {[
                          {
                            name: 'React, React DOM & Vite',
                            license: 'MIT License',
                            desc: '선언형 UI 렌더링과 빠른 오프라인 정적 번들링을 위한 핵심 프레임워크입니다.',
                          },
                          {
                            name: 'Tailwind CSS, TipTap, Motion & Lucide Icons',
                            license: 'MIT / ISC License',
                            desc: '에디토리얼 타이포그래피, 리치 텍스트 편집, 부드러운 모션 및 미니멀 아이콘 세트입니다.',
                          },
                          {
                            name: 'jsPDF & html2canvas',
                            license: 'MIT License',
                            desc: '외부 서버 업로드 없이 브라우저 내에서 16:9 와이드 PDF 문서를 생성합니다.',
                          },
                          {
                            name: 'Pretendard, Plus Jakarta Sans, IBM Plex Sans KR, Noto Sans KR & JetBrains Mono',
                            license: 'SIL OFL 1.1 / Apache 2.0',
                            desc: '오프라인 환경에서도 즉시 조판되도록 로컬 번들에 포함된 오픈소스 서체입니다.',
                          },
                        ].map((item) => (
                          <div key={item.name} className="py-4 first:pt-0 last:pb-0 space-y-1">
                            <div className="flex items-baseline justify-between gap-4">
                              <span className="text-[14px] font-semibold text-[var(--studio-ink)] flex items-center gap-2 min-w-0">
                                <Code2 className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                                <span className="truncate">{item.name}</span>
                              </span>
                              <span className="font-mono text-[13px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                                {item.license}
                              </span>
                            </div>
                            <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7] pl-6">
                              {item.desc}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tab 4: Community Guidelines */}
                  {activeTab === 'community' && (
                    <div className="divide-y divide-[var(--studio-border)]">
                      <div className="pb-5 space-y-2">
                        <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--studio-accent)]">
                          <Users className="w-4 h-4" strokeWidth={1.75} />
                          <span>커뮤니티 이용 규약</span>
                        </div>
                        <p className="text-[15px] text-[var(--studio-ink-secondary)] leading-[1.75]">
                          Report M으로 제작된 웹 링크(`kwavemission.org`) 및 발표 자료를 교회·선교 공동체와 나눌 때 다음 기본 원칙을 함께 지켜주시기 바랍니다.
                        </p>
                      </div>

                      <div className="py-5 space-y-1.5">
                        <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                          01 · 상호 존중과 진실성
                        </h4>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                          타인에 대한 비방, 혐오 표현, 허위 사실 유포 또는 후원자를 기만하는 목적의 보고서 생성 및 공유를 금지합니다.
                        </p>
                      </div>

                      <div className="py-5 space-y-1.5">
                        <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                          02 · 선교 현장 안전 및 초상권 보호
                        </h4>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                          보안이 요구되는 선교지 소식을 공유할 때는 내보내기 화면의 ‘선교 보안 용어 마스킹’, ‘사진 EXIF 위치정보 제거’, ‘AES-256-GCM 열람 비밀번호’ 기능을 적극 활용해 주세요.
                        </p>
                      </div>

                      <div className="pt-5 space-y-1.5">
                        <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                          03 · 공동체 문의 및 협력 채널
                        </h4>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7] flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-[var(--studio-accent)]" />
                            <span>케이웨이브 미션 선교지원실</span>
                          </span>
                          <a
                            href="mailto:admin@kwavemission.org"
                            className="inline-flex items-center gap-1.5 font-medium text-[var(--studio-ink)] hover:text-[var(--studio-accent)] hover:underline underline-offset-4"
                          >
                            <Mail className="w-4 h-4 text-[var(--studio-accent)]" />
                            <span>admin@kwavemission.org</span>
                          </a>
                          <span>카카오톡: kwavemission</span>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Tab 5: Cookie Policy (No Cookies) */}
                  {activeTab === 'cookies' && (
                    <div className="space-y-6">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--studio-accent)]">
                          <Cookie className="w-4 h-4" strokeWidth={1.75} />
                          <span>쿠키 정책 · 쿠키를 사용하지 않습니다 (No Cookies)</span>
                        </div>
                        <p className="text-[15px] text-[var(--studio-ink-secondary)] leading-[1.75]">
                          Report M은 방문자 추적, 맞춤형 광고, 외부 통계 분석 또는 서버 세션 유지를 위한{' '}
                          <strong className="text-[var(--studio-ink)] font-semibold">
                            어떠한 HTTP 쿠키(`document.cookie` 및 제3자 쿠키 포함)도 생성·읽기·전송하지 않습니다.
                          </strong>
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-6 border-t border-[var(--studio-border)]">
                        <div className="space-y-1.5">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            01 · HTTP 쿠키: 0개 사용
                          </h4>
                          <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                            브라우저 쿠키 동의 배너가 필요 없는 완전 무쿠키(Cookie-free) 구조이며, 네트워크 요청 시 어떠한 식별 쿠키도 첨부되지 않습니다.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                            02 · 로컬 저장소(`localStorage`)와의 구분
                          </h4>
                          <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                            테마 설정(봄·여름·가을·겨울·흑백), 슬라이드 초안, 로컬 계정 별칭 및 선택형 PIN 해시만 기기 내부 저장소에 보관되며, 서버로 전송되지 않고 브라우저 설정에서 언제든 삭제할 수 있습니다.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-8 py-3.5 sm:py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 shrink-0">
              <div className="text-[12.5px] sm:text-[13px] font-medium text-[var(--studio-ink-muted)] flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                <span className="whitespace-nowrap">케이웨이브 미션 선교지원실</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-mono text-[var(--studio-ink-secondary)]">
                  admin@kwavemission.org
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto shrink-0">
                {isUnlocked && onOpenLocalAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLocalAccount();
                    }}
                    className="px-4 py-2 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {effectiveAccount || effectivePinSet ? '내 계정' : '로컬 계정 만들기'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14px] font-semibold transition-opacity cursor-pointer whitespace-nowrap"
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
