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
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="w-full max-w-3xl bg-[#141519]/95 border border-stone-800 rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90vh] text-[#f3efe6]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-neutral-800 bg-[#16171d]/90 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#c8a97e]/15 border border-[#c8a97e]/30 flex items-center justify-center text-[#c8a97e] shadow-xs">
                  <ShieldCheck className="w-5 h-5 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-stone-100 flex items-center gap-2">
                    스튜디오 정보 및 법적 고지
                    <span className="text-[10px] font-mono text-[#c8a97e] uppercase tracking-wider bg-[#c8a97e]/10 px-2 py-0.5 rounded border border-[#c8a97e]/20">
                      LOCAL-FIRST TRUST
                    </span>
                  </h3>
                  <p className="text-[11px] text-stone-400 mt-0.5 font-sans">
                    데이터 주권 보장, 면책 고지 및 오픈소스 라이선스 명시
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Navigation Rail */}
            <div className="flex items-center px-6 border-b border-neutral-800/80 bg-[#121316] gap-1 overflow-x-auto scrollbar-none shrink-0 py-1.5">
              {[
                { key: 'privacy', label: '로컬 우선 프라이버시', icon: Lock },
                { key: 'disclaimer', label: '법적 면책 고지', icon: AlertTriangle },
                { key: 'developer', label: '개발 및 사역팀 정보', icon: Building2 },
                { key: 'licenses', label: '서체 & 오픈소스', icon: Code2 },
                { key: 'security', label: '보안 아키텍처', icon: ShieldCheck }
              ].map(({ key, label, icon: TabIcon }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key as TabKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === key
                      ? 'bg-[#c8a97e]/15 text-[#c8a97e] border border-[#c8a97e]/30 shadow-xs'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Scrollable Tab Content Container */}
            <div className="p-6 overflow-y-auto space-y-6 text-stone-300 text-xs sm:text-sm leading-relaxed max-h-[64vh]">
              {/* Tab 1: Local-First Privacy Guarantee */}
              {activeTab === 'privacy' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="p-4 rounded-xl bg-[#c8a97e]/10 border border-[#c8a97e]/20 flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-[#c8a97e] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-stone-100 font-semibold text-sm">
                        100% 로컬 브라우저 완결형 (Local-First Guarantee)
                      </h4>
                      <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                        본 스튜디오에서 작성되는 모든 설교문, 강연 대본, 프리젠테이션 슬라이드 및 업로드 이미지는 
                        <strong> 사용자의 기기(브라우저 메모리 및 로컬 스토리지)에만 안전하게 보관</strong>되며, 
                        외부 원격 서버나 클라우드로 일체 전송되지 않습니다.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center gap-2 text-stone-100 font-semibold mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>무원격 추적 & 무텔레메트리</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        사용자의 타이핑 내용, 마우스 이동, 슬라이드 구성 데이터를 수집하는 트래커나 백도어 로깅 코드가 존재하지 않습니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center gap-2 text-stone-100 font-semibold mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>오프라인 독립 구동</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        인터넷 연결이 불안정한 해외 선교지나 강연장에서도 브라우저 단독으로 100% 안정적으로 프레젠테이션할 수 있습니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center gap-2 text-stone-100 font-semibold mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>단일 영구 보존 HTML</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        '단일 파일 내보내기'를 통해 CSS와 JS가 자체 포함된 독립형 HTML 파일을 내려받으면, 플랫폼 종속 없이 영구 보존 가능합니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center gap-2 text-stone-100 font-semibold mb-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>로컬 세션 잠금(PIN) 지원</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        공용 강연대나 교회 방송실 PC에서 타인이 원고를 임의 열람하지 못하도록 4자리 로컬 PIN 잠금 기능을 제공합니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Disclaimers (면책 고지) */}
              {activeTab === 'disclaimer' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-amber-200 font-semibold text-sm">
                        브라우저 로컬 저장소 및 캐시 데이터 주의사항
                      </h4>
                      <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                        로컬 우선 아키텍처 특성상, 브라우저의 '방문 기록 및 캐시 삭제'를 실행하거나 시크릿 모드(Incognito)를 닫으면 로컬에 보관된 작업 내역이 초기화될 수 있습니다. 
                        <strong> 정기적으로 '마크다운 다운로드' 또는 '독립형 HTML 내보내기'를 통해 외부에 백업</strong>하시기 바랍니다.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs text-stone-300 leading-relaxed">
                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <h5 className="font-semibold text-stone-100 mb-1">성경 본문 및 인용문 저작권 안내</h5>
                      <p className="text-stone-400">
                        기본 예제 대본에 수록된 성경 구절 및 고전 문헌 인용구는 비영리 복음 전파 및 강연 연구 지원 목적의 공정 이용(Fair Use) 가이드라인을 따릅니다. 사용자가 작성한 독자적인 강의 원고 및 설교문의 저작권은 100% 사용자 본인에게 있습니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <h5 className="font-semibold text-stone-100 mb-1">서비스 제공 및 보증의 한계</h5>
                      <p className="text-stone-400">
                        본 스튜디오는 전 세계 사역자와 강연자를 위해 무상 제공되는 오픈 소프트웨어 스위트입니다. 사용자의 기기 고장, 브라우저 업데이트 충돌, 사용자 실수로 인한 데이터 손실에 대해 법적 책임을 지지 않으므로 파일 백업을 권장합니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Developer & Ministry Information */}
              {activeTab === 'developer' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-4 h-4 text-[#c8a97e]" />
                        <span className="text-xs text-stone-400 font-mono uppercase tracking-wider">DEVELOPER & MINISTRY</span>
                      </div>
                      <span className="text-[11px] font-mono text-[#c8a97e] bg-[#c8a97e]/10 px-2 py-0.5 rounded border border-[#c8a97e]/20">
                        v2.5.0 Hanji Editorial
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-stone-100 flex items-center gap-2">
                        케이웨이브 미션 사역지원팀
                        <span className="text-xs font-normal text-stone-400">K-Wave Mission Support Team</span>
                      </h4>
                      <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                        전 세계 크리스천 사역자, 목회자, 문화 선교사 및 강연자를 위한 텍스트 중심 미니멀리즘 프레젠테이션 저작 환경과 독립형 배포 생태계를 지원합니다.
                      </p>
                    </div>

                    <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <a
                        href="https://www.kwavemission.org"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2.5 rounded-lg bg-neutral-800/60 hover:bg-neutral-800 text-stone-200 hover:text-white transition-colors border border-neutral-700/60 group cursor-pointer"
                      >
                        <Globe className="w-4 h-4 text-[#c8a97e]" />
                        <span className="font-mono">www.kwavemission.org</span>
                        <ExternalLink className="w-3 h-3 text-stone-400 ml-auto group-hover:text-stone-200" />
                      </a>

                      <a
                        href="mailto:admin@kwavemission.org"
                        className="flex items-center gap-2 p-2.5 rounded-lg bg-neutral-800/60 hover:bg-neutral-800 text-stone-200 hover:text-white transition-colors border border-neutral-700/60 group cursor-pointer"
                      >
                        <Mail className="w-4 h-4 text-[#c8a97e]" />
                        <span className="font-mono">admin@kwavemission.org</span>
                        <ExternalLink className="w-3 h-3 text-stone-400 ml-auto group-hover:text-stone-200" />
                      </a>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#c8a97e]/5 border border-[#c8a97e]/15 flex items-center gap-3">
                    <HeartHandshake className="w-5 h-5 text-[#c8a97e] shrink-0" />
                    <p className="text-xs text-stone-300">
                      기술적 오류 제보, 사역 협력, 폰트 및 템플릿 기증 문의는 공식 사역 이메일로 연락주시면 신속히 지원해 드립니다.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Open-Source & Font Licenses */}
              {activeTab === 'licenses' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-stone-100">Cormorant Garamond & Noto Serif KR</span>
                        <span className="font-mono text-[10px] text-stone-400 bg-neutral-800 px-1.5 py-0.5 rounded">SIL OFL 1.1</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        클래식 세리프 및 단아한 한지 미색 테마를 위한 구글 폰트(Google Fonts) 오픈 폰트 라이선스 규정을 준수합니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-stone-100">Gowun Batang & Song Myung (고운바탕 / 송명)</span>
                        <span className="font-mono text-[10px] text-stone-400 bg-neutral-800 px-1.5 py-0.5 rounded">SIL OFL 1.1</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        단아한 에디토리얼 조판과 명조체 미학을 구현하는 오픈소스 한글 활자 서체입니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-stone-100">Pretendard, Inter & JetBrains Mono</span>
                        <span className="font-mono text-[10px] text-stone-400 bg-neutral-800 px-1.5 py-0.5 rounded">OFL / Apache 2.0</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        높은 가독성과 현대적 모던 산세리프 및 프로그래밍 고정폭 서체 라이선스를 정식 반영하고 있습니다.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-stone-100">React, Lucide Icons, Tailwind CSS & Motion</span>
                        <span className="font-mono text-[10px] text-stone-400 bg-neutral-800 px-1.5 py-0.5 rounded">MIT / ISC License</span>
                      </div>
                      <p className="text-stone-400 leading-normal">
                        전 세계 오픈소스 커뮤니티의 훌륭한 라이브러리 및 아이콘 컴포넌트를 기반으로 구축되었습니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 5: Bot & Infrastructure Security Note */}
              {activeTab === 'security' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-2">
                    <h4 className="text-sm font-semibold text-stone-100 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      비침해적 클라이언트 보안 (Non-Intrusive Security)
                    </h4>
                    <p className="text-xs text-stone-300 leading-relaxed">
                      본 스튜디오는 사용자의 저작 자유와 프라이버시를 침해하지 않는 클라이언트 보안 설계를 채택하고 있습니다. 
                      Cloudflare Turnstile 등 엣지 보안 인프라와 완벽히 호환되면서도 사용자의 대본 내용 분석이나 무단 추적을 일체 수행하지 않습니다.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <span className="font-semibold text-stone-100 block mb-1">인증 없는 0ms 즉시 작업</span>
                      <p className="text-stone-400">
                        회원가입이나 외부 로그인 요구 없이 브라우저를 여는 즉시 저작을 시작할 수 있습니다.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800">
                      <span className="font-semibold text-stone-100 block mb-1">로컬 Web Crypto API</span>
                      <p className="text-stone-400">
                        PIN 잠금은 브라우저 표준 Web Crypto API(SHA-256)를 통해 암호화 처리됩니다.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-neutral-800 bg-[#16171d] flex items-center justify-between shrink-0">
              <div className="text-[11px] text-stone-400 font-mono flex items-center gap-2">
                <span>케이웨이브 미션 사역지원팀</span>
                <span className="text-stone-600">·</span>
                <span className="text-[#c8a97e]">admin@kwavemission.org</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-stone-200 hover:text-white text-xs font-medium transition-colors cursor-pointer"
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
