import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  X, 
  FileText, 
  AlertTriangle, 
  Building2, 
  Mail, 
  Globe, 
  ExternalLink, 
  Sparkles,
  Lock,
  HeartHandshake,
  CheckCircle2,
  Code2
} from 'lucide-react';

export interface LegalNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabKey = 'privacy' | 'disclaimer' | 'developer' | 'licenses' | 'security';

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabKey>('privacy');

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
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-5 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.98, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="w-full max-w-3xl bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[2px] shadow-[0_20px_56px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col max-h-[90vh] text-[var(--studio-ink)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-accent)]">
                  <ShieldCheck className="w-4 h-4 stroke-[1.8]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-medium text-[var(--studio-ink)] tracking-tight">
                    스튜디오 정보 및 법적 고지
                  </h3>
                  <p className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5 font-sans">
                    데이터 주권 보장, 면책 고지 및 오픈소스 라이선스 안내
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Navigation Rail */}
            <div className="flex items-center px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] gap-1 overflow-x-auto scrollbar-none shrink-0 py-2">
              {[
                { key: 'privacy', label: '로컬 우선 프라이버시', icon: Lock },
                { key: 'disclaimer', label: '법적 면책 고지', icon: AlertTriangle },
                { key: 'developer', label: '개발 및 사역팀 정보', icon: Building2 },
                { key: 'licenses', label: '서체 & 오픈소스', icon: Code2 },
                { key: 'security', label: '보안 아키텍처', icon: ShieldCheck }
              ].map(({ key, label, icon: TabIcon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key as TabKey)}
                  className={`px-3 py-1.5 rounded-[2px] border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === key
                      ? 'bg-[var(--studio-ink)] border-[var(--studio-ink)] text-[var(--studio-bg)]'
                      : 'border-transparent text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Scrollable Tab Content Container */}
            <div className="p-6 overflow-y-auto space-y-5 text-[var(--studio-ink-secondary)] text-xs sm:text-sm leading-relaxed max-h-[64vh] custom-scrollbar">
              {/* Tab 1: Local-First Privacy Guarantee */}
              {activeTab === 'privacy' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-start gap-3.5">
                    <Sparkles className="w-5 h-5 text-[var(--studio-accent)] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-[var(--studio-ink)] font-medium text-sm">
                        로컬 브라우저 완결형 저장 구조
                      </h4>
                      <p className="text-xs text-[var(--studio-ink-secondary)] mt-1.5 leading-relaxed">
                        본 스튜디오에서 작성되는 모든 설교문, 강연 대본, 프레젠테이션 슬라이드 및 업로드 이미지는
                        <strong className="text-[var(--studio-ink)] font-medium"> 사용자의 기기(브라우저 메모리 및 로컬 저장소)에만 안전하게 보관</strong>되며,
                        외부 원격 서버나 클라우드로 일체 전송되지 않습니다.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <div className="flex items-center gap-2 text-[var(--studio-ink)] font-medium mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>원격 추적 및 텔레메트리 없음</span>
                      </div>
                      <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                        사용자의 타이핑 내용, 마우스 이동, 슬라이드 구성 데이터를 수집하는 트래커나 로깅 코드가 존재하지 않습니다.
                      </p>
                    </div>

                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <div className="flex items-center gap-2 text-[var(--studio-ink)] font-medium mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>오프라인 독립 구동</span>
                      </div>
                      <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                        인터넷 연결이 불안정한 해외 선교지나 강연장에서도 브라우저 단독으로 안정적인 프레젠테이션이 가능합니다.
                      </p>
                    </div>

                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <div className="flex items-center gap-2 text-[var(--studio-ink)] font-medium mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>단일 영구 보존 HTML</span>
                      </div>
                      <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                        단일 파일 내보내기를 통해 스타일과 스크립트가 자체 포함된 독립형 HTML 파일을 내려받으면 플랫폼 종속 없이 영구 보존할 수 있습니다.
                      </p>
                    </div>

                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <div className="flex items-center gap-2 text-[var(--studio-ink)] font-medium mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>로컬 세션 PIN 잠금 지원</span>
                      </div>
                      <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                        공용 강연대나 방송실 PC에서 타인이 원고를 임의로 열람하지 못하도록 4자리 로컬 PIN 잠금 기능을 제공합니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Disclaimers */}
              {activeTab === 'disclaimer' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-start gap-3.5">
                    <AlertTriangle className="w-5 h-5 text-[var(--studio-accent)] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-[var(--studio-ink)] font-medium text-sm">
                        브라우저 로컬 저장소 및 캐시 데이터 주의사항
                      </h4>
                      <p className="text-xs text-[var(--studio-ink-secondary)] mt-1.5 leading-relaxed">
                        로컬 우선 아키텍처 특성상 브라우저의 방문 기록 및 캐시 삭제를 실행하거나 시크릿 모드를 닫으면 로컬에 보관된 작업 내역이 초기화될 수 있습니다.
                        <strong className="text-[var(--studio-ink)] font-medium"> 정기적으로 마크다운 다운로드 또는 독립형 HTML 내보내기를 통해 외부에 백업</strong>하시기 바랍니다.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs text-[var(--studio-ink-secondary)] leading-relaxed">
                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <h5 className="font-medium text-[var(--studio-ink)] mb-1.5">성경 본문 및 인용문 저작권 안내</h5>
                      <p>
                        기본 예제 대본에 수록된 성경 구절 및 고전 문헌 인용구는 비영리 복음 전파 및 강연 연구 지원 목적의 공정 이용 가이드라인을 따릅니다. 사용자가 작성한 독자적인 강의 원고 및 설교문의 저작권은 전적으로 사용자 본인에게 있습니다.
                      </p>
                    </div>

                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <h5 className="font-medium text-[var(--studio-ink)] mb-1.5">서비스 제공 및 보증의 한계</h5>
                      <p>
                        본 스튜디오는 사역자와 강연자를 위해 무상 제공되는 오픈 소프트웨어입니다. 사용자의 기기 고장, 브라우저 업데이트 충돌, 사용자 실수로 인한 데이터 손실에 대해 법적 책임을 지지 않으므로 정기적인 파일 백업을 권장합니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Developer & Ministry Information */}
              {activeTab === 'developer' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] space-y-4">
                    <div className="flex items-center gap-2 text-xs text-[var(--studio-accent)]">
                      <Building2 className="w-4 h-4" />
                      <span>개발 및 사역 지원</span>
                    </div>

                    <div>
                      <h4 className="text-base font-medium text-[var(--studio-ink)] flex items-center gap-2">
                        <span>케이웨이브 미션 사역지원팀</span>
                        <span className="text-xs font-normal text-[var(--studio-ink-muted)]">K-Wave Mission Support Team</span>
                      </h4>
                      <p className="text-xs text-[var(--studio-ink-secondary)] mt-1.5 leading-relaxed">
                        크리스천 사역자, 목회자, 문화 선교사 및 강연자를 위한 텍스트 중심 미니멀리즘 프레젠테이션 저작 환경과 독립형 배포 생태계를 지원합니다.
                      </p>
                    </div>

                    <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <a
                        href="https://www.kwavemission.org"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 p-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] transition-colors group cursor-pointer"
                      >
                        <Globe className="w-4 h-4 text-[var(--studio-accent)]" />
                        <span className="font-mono">www.kwavemission.org</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] ml-auto group-hover:text-[var(--studio-ink)]" />
                      </a>

                      <a
                        href="mailto:admin@kwavemission.org"
                        className="flex items-center gap-2.5 p-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] transition-colors group cursor-pointer"
                      >
                        <Mail className="w-4 h-4 text-[var(--studio-accent)]" />
                        <span className="font-mono">admin@kwavemission.org</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] ml-auto group-hover:text-[var(--studio-ink)]" />
                      </a>
                    </div>
                  </div>

                  <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center gap-3.5">
                    <HeartHandshake className="w-5 h-5 text-[var(--studio-accent)] shrink-0" />
                    <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed">
                      기술적 오류 제보, 사역 협력, 폰트 및 템플릿 기증 문의는 공식 사역 이메일로 연락주시면 신속히 지원해 드립니다.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Open-Source & Font Licenses */}
              {activeTab === 'licenses' && (
                <div className="space-y-3 text-xs">
                  <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-medium text-[var(--studio-ink)]">Cormorant Garamond & Noto Serif KR</span>
                      <span className="font-mono text-[11px] text-[var(--studio-ink-muted)]">SIL OFL 1.1</span>
                    </div>
                    <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                      클래식 세리프 및 단아한 에디토리얼 테마를 위한 구글 폰트 오픈 폰트 라이선스 규정을 준수합니다.
                    </p>
                  </div>

                  <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-medium text-[var(--studio-ink)]">Gowun Batang & Song Myung (고운바탕 / 송명)</span>
                      <span className="font-mono text-[11px] text-[var(--studio-ink-muted)]">SIL OFL 1.1</span>
                    </div>
                    <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                      단아한 에디토리얼 조판과 명조체 미학을 구현하는 오픈소스 한글 활자 서체입니다.
                    </p>
                  </div>

                  <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-medium text-[var(--studio-ink)]">Pretendard, Plus Jakarta Sans & JetBrains Mono</span>
                      <span className="font-mono text-[11px] text-[var(--studio-ink-muted)]">OFL / Apache 2.0</span>
                    </div>
                    <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                      높은 가독성과 현대적 모던 산세리프 및 고정폭 서체 라이선스를 정식 반영하고 있습니다.
                    </p>
                  </div>

                  <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-medium text-[var(--studio-ink)]">React, Lucide Icons, Tailwind CSS & Motion</span>
                      <span className="font-mono text-[11px] text-[var(--studio-ink-muted)]">MIT / ISC License</span>
                    </div>
                    <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                      오픈소스 커뮤니티의 라이브러리 및 아이콘 컴포넌트를 기반으로 구축되었습니다.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 5: Infrastructure Security Note */}
              {activeTab === 'security' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] space-y-2">
                    <h4 className="text-sm font-medium text-[var(--studio-ink)] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      비침해적 클라이언트 보안
                    </h4>
                    <p className="text-xs text-[var(--studio-ink-secondary)] leading-relaxed">
                      본 스튜디오는 사용자의 저작 자유와 프라이버시를 침해하지 않는 클라이언트 보안 설계를 채택하고 있습니다.
                      사용자의 대본 내용 분석이나 무단 추적을 일체 수행하지 않습니다.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <span className="font-medium text-[var(--studio-ink)] block mb-1.5">별도 인증 없는 즉시 작업</span>
                      <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                        회원가입이나 외부 로그인 요구 없이 브라우저를 여는 즉시 저작을 시작할 수 있습니다.
                      </p>
                    </div>
                    <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                      <span className="font-medium text-[var(--studio-ink)] block mb-1.5">로컬 Web Crypto API</span>
                      <p className="text-[var(--studio-ink-secondary)] leading-relaxed">
                        PIN 잠금은 브라우저 표준 Web Crypto API(SHA-256)를 통해 암호화 처리됩니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex items-center justify-between shrink-0">
              <div className="text-[11px] text-[var(--studio-ink-secondary)] flex items-center gap-2">
                <span>케이웨이브 미션 사역지원팀</span>
                <span aria-hidden="true" className="text-[var(--studio-ink-muted)]">·</span>
                <span className="font-mono text-[var(--studio-accent)]">admin@kwavemission.org</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-[2px] bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)] text-xs font-medium transition-opacity cursor-pointer"
              >
                닫기
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
