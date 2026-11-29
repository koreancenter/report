import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  ShieldCheck,
  ShieldOff,
  X,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  ArrowRight,
  Search,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  MissionSecurityConfig,
  SecurityMaskMode,
  SecurityScanResult,
  SecurityTermRule,
  DEFAULT_MISSION_SECURITY_CONFIG,
  getEffectiveSecurityRules,
  generateRedactMask,
  applyMissionSecurityToText,
} from '../utils/missionSecurity';
import {
  LocalAccountProfile,
  getLocalAccountProfile,
  isVaultPinSet,
} from '../utils/vaultCrypto';

export interface MissionSecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: MissionSecurityConfig;
  onChangeConfig: (next: MissionSecurityConfig) => void;
  scanResult: SecurityScanResult;
  onToast?: (type: 'success' | 'error' | 'info', msg: string, title?: string) => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
  isGuestSession?: boolean;
  onOpenLocalAccount?: () => void;
}

type ModalTab = 'overview' | 'dictionary';

const CATEGORY_LABELS: Record<string, string> = {
  all: '전체',
  custom: '내 단어장',
  core: '선교 · 사역',
  community: '교회 · 공동체',
  role: '직분 · 호칭',
  practice: '예배 · 신앙',
};

export const MissionSecurityModal: React.FC<MissionSecurityModalProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  scanResult,
  onToast,
  localAccount,
  isPinSet,
  isGuestSession = false,
  onOpenLocalAccount,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('overview');
  const [newSource, setNewSource] = useState('');
  const [newReplacement, setNewReplacement] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [testInput, setTestInput] = useState('교회를 세우고 선교사님과 복음을 전하며 기도합니다.');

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

  const effectiveRules = useMemo(() => getEffectiveSecurityRules(config), [config]);

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveRules.filter((rule) => {
      if (categoryFilter === 'custom' && !rule.isCustom) return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'custom' && rule.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rule.source.toLowerCase().includes(q) ||
        rule.semanticReplacement.toLowerCase().includes(q)
      );
    });
  }, [effectiveRules, searchQuery, categoryFilter]);

  const samplePreviewText = useMemo(() => {
    const simulatedConfig: MissionSecurityConfig = { ...config, enabled: true };
    return applyMissionSecurityToText(testInput, simulatedConfig, effectiveRules);
  }, [testInput, config, effectiveRules]);

  const handleToggleEnabled = () => {
    const nextEnabled = !config.enabled;
    onChangeConfig({ ...config, enabled: nextEnabled });
    onToast?.(
      nextEnabled ? 'success' : 'info',
      nextEnabled
        ? `선교 보안 모드가 활성화되었습니다. (${scanResult.totalMatches}곳 보호 적용)`
        : '선교 보안 모드가 해제되어 원본 문구가 표시됩니다.',
      nextEnabled ? '선교 보안 ON' : '선교 보안 OFF'
    );
  };

  const handleChangeMode = (mode: SecurityMaskMode) => {
    onChangeConfig({ ...config, mode, enabled: true });
  };

  const handleAddCustomRule = (e: React.FormEvent) => {
    e.preventDefault();
    const src = newSource.trim();
    const rep = newReplacement.trim();
    if (!src || !rep) {
      onToast?.('error', '원본 단어와 대체 단어를 모두 입력해 주세요.');
      return;
    }
    const existingIdx = config.customRules.findIndex(
      (r) => r.source.trim().toLowerCase() === src.toLowerCase()
    );
    const nextRule: SecurityTermRule = {
      id: existingIdx >= 0 ? config.customRules[existingIdx].id : `custom-${Date.now()}`,
      source: src,
      semanticReplacement: rep,
      redactReplacement: generateRedactMask(src),
      category: 'custom',
      enabled: true,
      isCustom: true,
    };

    const nextCustom =
      existingIdx >= 0
        ? config.customRules.map((r, i) => (i === existingIdx ? nextRule : r))
        : [nextRule, ...config.customRules];

    onChangeConfig({
      ...config,
      enabled: true,
      customRules: nextCustom,
    });
    setNewSource('');
    setNewReplacement('');
    onToast?.('success', `'${src}' → '${rep}' 규칙이 내 단어장에 추가되었습니다.`, '단어장 추가');
  };

  const handleToggleRule = (rule: SecurityTermRule) => {
    if (rule.isCustom) {
      onChangeConfig({
        ...config,
        customRules: config.customRules.map((r) =>
          r.id === rule.id ? { ...r, enabled: !r.enabled } : r
        ),
      });
    } else {
      const disabledSet = new Set(config.disabledDefaultIds);
      if (disabledSet.has(rule.id)) {
        disabledSet.delete(rule.id);
      } else {
        disabledSet.add(rule.id);
      }
      onChangeConfig({
        ...config,
        disabledDefaultIds: Array.from(disabledSet),
      });
    }
  };

  const handleDeleteCustomRule = (id: string) => {
    onChangeConfig({
      ...config,
      customRules: config.customRules.filter((r) => r.id !== id),
    });
    onToast?.('info', '커스텀 단어가 삭제되었습니다.');
  };

  const handleUpdateDefaultReplacement = (id: string, value: string) => {
    onChangeConfig({
      ...config,
      customOverrides: {
        ...config.customOverrides,
        [id]: value,
      },
    });
  };

  const handleResetDefaults = () => {
    onChangeConfig({
      ...DEFAULT_MISSION_SECURITY_CONFIG,
      enabled: config.enabled,
    });
    onToast?.('info', '기본 한/영 선교 보안 사전으로 초기화되었습니다.', '사전 초기화');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-[var(--studio-backdrop)] flex items-center justify-center p-3 sm:p-6 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.985, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.985, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-4xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden flex flex-col max-h-[90vh] text-[var(--studio-ink)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mission-security-title"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                <div>
                  <h3
                    id="mission-security-title"
                    className="font-sans text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]"
                  >
                    선교 보안 · 기독교 용어 마스킹
                  </h3>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                    원본 원고는 그대로 보관하고, 화면·발표·HTML·PDF 출력 시에만 한/영 민감 용어를 안전하게 변환합니다.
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

            {/* Unified Editorial Tab Rail + Master Switch */}
            <div className="px-6 sm:px-7 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <nav aria-label="선교 보안 탭" className="flex items-center gap-6 overflow-x-auto scrollbar-none">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={`py-3.5 border-b-2 text-[14px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'overview'
                      ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                      : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                  }`}
                >
                  보안 방식 · 탐지 검수
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('dictionary')}
                  className={`py-3.5 border-b-2 text-[14px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'dictionary'
                      ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                      : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                  }`}
                >
                  단어장 · 한/영 사전 ({effectiveRules.filter((r) => r.enabled).length})
                </button>
              </nav>

              <button
                type="button"
                onClick={handleToggleEnabled}
                className={`mb-2.5 sm:mb-0 px-3.5 py-1.5 rounded-[2px] border text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center ${
                  config.enabled
                    ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                    : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                {config.enabled ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                ) : (
                  <ShieldOff className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.7} />
                )}
                <span>{config.enabled ? '보호 켜짐' : '보호 꺼짐'}</span>
                <span className="font-mono tabular-nums">· {scanResult.totalMatches}곳</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 sm:p-7 overflow-y-auto space-y-6 text-[14px] text-[var(--studio-ink-secondary)] custom-scrollbar flex-1">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Local Account & Privacy Status Link */}
                  <div className="pb-5 border-b border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {effectiveAccount || effectivePinSet ? (
                        <UserCheck className="w-4 h-4 text-[var(--studio-accent)] mt-0.5 shrink-0" />
                      ) : (
                        <UserPlus className="w-4 h-4 text-[var(--studio-ink-muted)] mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                          {effectiveAccount
                            ? `로컬 계정 · ${effectiveAccount.accountName}`
                            : effectivePinSet
                            ? '로컬 PIN 잠금 활성 (프로필 미등록)'
                            : '로컬 계정 미설정 · 현재 브라우저 전용 저장 중'}
                        </div>
                        <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                          {effectivePinSet
                            ? '4자리 브라우저 PIN 보호가 활성화되어 있으며 보안 사전은 기기 내부에만 저장됩니다.'
                            : '보안 사전과 대체 단어는 외부 서버 전송 없이 이 브라우저에만 보관됩니다.'}
                        </p>
                      </div>
                    </div>

                    {onOpenLocalAccount && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenLocalAccount();
                        }}
                        className="text-[14px] font-semibold text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        {effectiveAccount || effectivePinSet ? '로컬 계정 · PIN 관리 →' : '로컬 계정 만들기 →'}
                      </button>
                    )}
                  </div>

                  {/* 01. Mode Selector (Clean Hairline Options) */}
                  <section className="space-y-3">
                    <div className="text-[14px] font-bold text-[var(--studio-ink)] tracking-[-0.01em]">
                      01 · 마스킹 변환 방식
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleChangeMode('semantic')}
                        className={`text-left p-4 rounded-[2px] border transition-colors cursor-pointer ${
                          config.mode === 'semantic'
                            ? 'bg-[var(--studio-surface-alt)] border-[var(--studio-accent)]'
                            : 'bg-transparent border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[15px] font-semibold text-[var(--studio-ink)]">
                            중립 대체어 치환 (추천)
                          </span>
                          {config.mode === 'semantic' && (
                            <Check className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                          )}
                        </div>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.65]">
                          선교·교회·복음·Mission 등을 NGO 및 지역 교류 보고서 톤의 자연스러운 단어로 치환합니다.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleChangeMode('redact')}
                        className={`text-left p-4 rounded-[2px] border transition-colors cursor-pointer ${
                          config.mode === 'redact'
                            ? 'bg-[var(--studio-surface-alt)] border-[var(--studio-accent)]'
                            : 'bg-transparent border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[15px] font-semibold text-[var(--studio-ink)]">
                            부분 가림 마스킹 (선* / M****)
                          </span>
                          {config.mode === 'redact' && (
                            <Check className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                          )}
                        </div>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.65]">
                          기독교 용어 및 등록된 고유명사의 첫 글자만 남기고 별표(*) 기호로 직접 가립니다.
                        </p>
                      </button>
                    </div>
                  </section>

                  {/* 02. Particle Auto-Fix & Search Block (Hairline Divided) */}
                  <section className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)]">
                    <div className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-[var(--studio-ink)] text-[15px]">
                          한국어 조사 자동 보정 (은/는 · 이/가 · 을/를 · 으로/로)
                        </div>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] mt-1 leading-relaxed">
                          단어 교체로 받침 유무가 달라져도 ‘선교가 → 현장 협력이’, ‘복음을 → 핵심 가치를’처럼 문장을 매끄럽게 맞춥니다.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({ ...config, autoFixParticles: !config.autoFixParticles })
                        }
                        className={`px-3.5 py-2 rounded-[2px] border text-[13px] font-semibold shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                          config.autoFixParticles
                            ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                            : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        {config.autoFixParticles ? '켜짐' : '꺼짐'}
                      </button>
                    </div>

                    <div className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-[var(--studio-ink)] text-[15px]">
                          검색엔진 노출 차단 (noindex · nofollow)
                        </div>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] mt-1 leading-relaxed">
                          보안 모드에서 웹 링크나 단일 HTML을 배포할 때 검색엔진 크롤러 수집 차단 태그를 자동 삽입합니다.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            preventSearchIndexing: !config.preventSearchIndexing,
                          })
                        }
                        className={`px-3.5 py-2 rounded-[2px] border text-[13px] font-semibold shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                          config.preventSearchIndexing
                            ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                            : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        {config.preventSearchIndexing ? '차단 켜짐' : '허용'}
                      </button>
                    </div>
                  </section>

                  {/* 03. Live Scan Result */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-bold text-[var(--studio-ink)]">
                        02 · 현재 문서 내 탐지된 용어 검수 ({scanResult.totalMatches}건)
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('dictionary')}
                        className="text-[14px] text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer font-semibold whitespace-nowrap"
                      >
                        고유명사 · 단어 추가 →
                      </button>
                    </div>

                    {scanResult.matches.length > 0 ? (
                      <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)] max-h-52 overflow-y-auto custom-scrollbar">
                        {scanResult.matches.map((item) => (
                          <div
                            key={item.ruleId}
                            className="py-2.5 px-1 flex items-center justify-between gap-3 text-[14px]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-semibold text-[var(--studio-ink)] truncate">
                                {item.source}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" />
                              <span className="text-[var(--studio-accent)] font-semibold truncate">
                                {item.replacement}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums text-[13px] font-medium text-[var(--studio-ink-muted)] shrink-0">
                              {item.count}회
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="py-6 border-t border-b border-[var(--studio-border)] text-center text-[14px] font-medium text-[var(--studio-ink-muted)]">
                        현재 슬라이드 원고에서 사전에 등록된 민감 용어가 발견되지 않았습니다.
                      </p>
                    )}
                  </section>

                  {/* 04. Quick Test Sandbox */}
                  <section className="pt-2 space-y-2.5">
                    <div className="text-[14px] font-bold text-[var(--studio-ink)]">
                      문장 변환 즉시 테스트
                    </div>
                    <input
                      type="text"
                      value={testInput}
                      onChange={(e) => setTestInput(e.target.value)}
                      placeholder="테스트할 문장을 입력해 보세요..."
                      className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                    />
                    <div className="text-[14px] text-[var(--studio-ink)] px-1 py-2 border-b border-[var(--studio-border)] leading-relaxed">
                      <span className="font-medium text-[var(--studio-ink-muted)] mr-2">변환 결과:</span>
                      <span className="font-semibold">{samplePreviewText}</span>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'dictionary' && (
                <div className="space-y-5">
                  {/* Add Custom Rule Form */}
                  <form onSubmit={handleAddCustomRule} className="pb-5 border-b border-[var(--studio-border)] space-y-3">
                    <div className="text-[14px] font-bold text-[var(--studio-ink)]">
                      우리 현장 고유명사 · 커스텀 단어 추가
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5">
                      <input
                        type="text"
                        value={newSource}
                        onChange={(e) => setNewSource(e.target.value)}
                        placeholder="원본 단어 (예: 태국, 김은혜)"
                        className="px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[14px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                      <input
                        type="text"
                        value={newReplacement}
                        onChange={(e) => setNewReplacement(e.target.value)}
                        placeholder="대체 단어 (예: M국, 김OO 코디)"
                        className="px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[14px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>추가</span>
                      </button>
                    </div>
                    <p className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                      추가한 단어는 외부 서버로 전송되지 않고 현재 기기 브라우저에만 안전하게 저장됩니다.
                    </p>
                  </form>

                  {/* Search & Category Filter */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCategoryFilter(key)}
                          className={`px-3 py-1.5 rounded-[2px] border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            categoryFilter === key
                              ? 'bg-[var(--studio-surface-alt)] border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                              : 'border-transparent text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="relative sm:w-56">
                      <Search className="w-4 h-4 text-[var(--studio-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="사전 단어 검색..."
                        className="w-full pl-9 pr-3 py-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[14px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Dictionary List */}
                  <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)] max-h-64 overflow-y-auto custom-scrollbar">
                    {filteredRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="px-1 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 text-[14px]">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={() => handleToggleRule(rule)}
                            aria-label={`${rule.source} 마스킹 사용`}
                            className="w-4 h-4 accent-[var(--studio-accent)] cursor-pointer shrink-0"
                          />
                          <span
                            className={`font-semibold min-w-[96px] truncate ${
                              rule.enabled
                                ? 'text-[var(--studio-ink)]'
                                : 'text-[var(--studio-ink-muted)] line-through'
                            }`}
                          >
                            {rule.source}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" />
                          {rule.isCustom ? (
                            <span
                              className={`font-semibold truncate ${
                                rule.enabled
                                  ? 'text-[var(--studio-accent)]'
                                  : 'text-[var(--studio-ink-muted)] line-through'
                              }`}
                            >
                              {rule.semanticReplacement}
                            </span>
                          ) : (
                            <input
                              type="text"
                              value={rule.semanticReplacement}
                              onChange={(e) =>
                                handleUpdateDefaultReplacement(rule.id, e.target.value)
                              }
                              aria-label={`${rule.source} 대체어 수정`}
                              className={`flex-1 min-w-0 px-2 py-1 rounded-[2px] border border-transparent hover:border-[var(--studio-border)] focus:border-[var(--studio-accent)] bg-transparent text-[14px] font-semibold focus:outline-none ${
                                rule.enabled
                                  ? 'text-[var(--studio-accent)]'
                                  : 'text-[var(--studio-ink-muted)] line-through'
                              }`}
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                            {rule.isCustom ? '내 단어' : CATEGORY_LABELS[rule.category]}
                          </span>
                          {rule.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomRule(rule.id)}
                              className="p-1 text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] cursor-pointer"
                              title="삭제"
                              aria-label={`${rule.source} 삭제`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      className="px-3.5 py-2 rounded-[2px] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink-secondary)] flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>기본 사전으로 초기화</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 sm:px-7 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--studio-ink-muted)] min-w-0 truncate">
                <Shield className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                <span className="truncate">원본 마크다운 문서는 수정되지 않으며 로컬에만 적용됩니다</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14px] font-semibold transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                확인 및 적용
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
