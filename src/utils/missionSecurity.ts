import { SlideData, SlideMasterConfig } from '../types';
import { reencodeDataUrlWithoutExif } from './imageUtils';

export type SecurityMaskMode = 'semantic' | 'redact';
export type SecurityRuleCategory = 'core' | 'community' | 'role' | 'practice' | 'custom';

export interface SecurityTermRule {
  id: string;
  source: string;
  semanticReplacement: string;
  redactReplacement?: string;
  category: SecurityRuleCategory;
  enabled: boolean;
  isCustom?: boolean;
}

export interface MissionSecurityConfig {
  enabled: boolean;
  mode: SecurityMaskMode;
  autoFixParticles: boolean;
  preventSearchIndexing: boolean;
  customRules: SecurityTermRule[];
  disabledDefaultIds: string[];
  customOverrides: Record<string, string>; // default rule id -> user-edited semanticReplacement
}

export interface SecurityScanMatch {
  ruleId: string;
  source: string;
  replacement: string;
  category: SecurityRuleCategory;
  count: number;
}

export interface SecurityScanResult {
  totalMatches: number;
  matches: SecurityScanMatch[];
}

export const MISSION_SECURITY_STORAGE_KEY = 'reportm_mission_security_config';

export const DEFAULT_SECURITY_RULES: SecurityTermRule[] = [
  // Core mission terms (longer compounds first conceptually; engine sorts by length desc anyway)
  { id: 'def-world-mission-org', source: '세계선교회', semanticReplacement: '글로벌 나눔네트워크', redactReplacement: '세****', category: 'core', enabled: true },
  { id: 'def-world-mission', source: '세계선교', semanticReplacement: '글로벌 협력', redactReplacement: '세***', category: 'core', enabled: true },
  { id: 'def-overseas-mission', source: '해외선교', semanticReplacement: '해외 현장 협력', redactReplacement: '해***', category: 'core', enabled: true },
  { id: 'def-short-mission', source: '단기선교', semanticReplacement: '단기 봉사 교류', redactReplacement: '단***', category: 'core', enabled: true },
  { id: 'def-mission-work', source: '선교사역', semanticReplacement: '현장 지원 활동', redactReplacement: '선***', category: 'core', enabled: true },
  { id: 'def-missionary-honor', source: '선교사님', semanticReplacement: '현장 코디네이터님', redactReplacement: '선**님', category: 'core', enabled: true },
  { id: 'def-missionary', source: '선교사', semanticReplacement: '현장 활동가', redactReplacement: '선**', category: 'core', enabled: true },
  { id: 'def-mission-field', source: '선교지', semanticReplacement: '협력 지역', redactReplacement: '선**', category: 'core', enabled: true },
  { id: 'def-mission', source: '선교', semanticReplacement: '현장 협력', redactReplacement: '선*', category: 'core', enabled: true },

  // English mission terms
  { id: 'def-en-missionaries', source: 'Missionaries', semanticReplacement: 'Field Coordinators', redactReplacement: 'M***********', category: 'core', enabled: true },
  { id: 'def-en-missionary', source: 'Missionary', semanticReplacement: 'Field Coordinator', redactReplacement: 'M*********', category: 'core', enabled: true },
  { id: 'def-en-mission-field', source: 'Mission Field', semanticReplacement: 'Outreach Region', redactReplacement: 'M****** F****', category: 'core', enabled: true },
  { id: 'def-en-missions', source: 'Missions', semanticReplacement: 'Outreach Programs', redactReplacement: 'M*******', category: 'core', enabled: true },
  { id: 'def-en-mission', source: 'Mission', semanticReplacement: 'Outreach', redactReplacement: 'M******', category: 'core', enabled: true },

  // Church & community terms
  { id: 'def-pioneer-church', source: '개척교회', semanticReplacement: '신규 지역 센터', redactReplacement: '개***', category: 'community', enabled: true },
  { id: 'def-local-church', source: '현지교회', semanticReplacement: '현지 지역 모임', redactReplacement: '현***', category: 'community', enabled: true },
  { id: 'def-house-church', source: '가정교회', semanticReplacement: '소그룹 나눔 모임', redactReplacement: '가***', category: 'community', enabled: true },
  { id: 'def-church', source: '교회', semanticReplacement: '지역 공동체', redactReplacement: '교*', category: 'community', enabled: true },
  { id: 'def-saints-honor', source: '성도님', semanticReplacement: '구성원님', redactReplacement: '성**', category: 'community', enabled: true },
  { id: 'def-saints', source: '성도', semanticReplacement: '구성원', redactReplacement: '성*', category: 'community', enabled: true },
  { id: 'def-believer', source: '교인', semanticReplacement: '참여자', redactReplacement: '교*', category: 'community', enabled: true },
  { id: 'def-christians', source: '크리스천', semanticReplacement: '공동체 참여자', redactReplacement: '크***', category: 'community', enabled: true },
  { id: 'def-christianity', source: '기독교', semanticReplacement: '신앙 공동체', redactReplacement: '기**', category: 'community', enabled: true },
  { id: 'def-en-churches', source: 'Churches', semanticReplacement: 'Community Centers', redactReplacement: 'C*******', category: 'community', enabled: true },
  { id: 'def-en-church', source: 'Church', semanticReplacement: 'Community Center', redactReplacement: 'C*****', category: 'community', enabled: true },
  { id: 'def-en-christians', source: 'Christians', semanticReplacement: 'Community Members', redactReplacement: 'C*********', category: 'community', enabled: true },
  { id: 'def-en-christian', source: 'Christian', semanticReplacement: 'Community', redactReplacement: 'C********', category: 'community', enabled: true },

  // Roles & leadership
  { id: 'def-senior-pastor', source: '담임목사', semanticReplacement: '대표 디렉터', redactReplacement: '담***', category: 'role', enabled: true },
  { id: 'def-pastor-honor', source: '목사님', semanticReplacement: '멘토님', redactReplacement: '목**', category: 'role', enabled: true },
  { id: 'def-pastor', source: '목사', semanticReplacement: '멘토', redactReplacement: '목*', category: 'role', enabled: true },
  { id: 'def-evangelist-role', source: '전도사', semanticReplacement: '프로젝트 간사', redactReplacement: '전**', category: 'role', enabled: true },
  { id: 'def-elder', source: '장로', semanticReplacement: '운영 위원', redactReplacement: '장*', category: 'role', enabled: true },
  { id: 'def-deaconess', source: '권사', semanticReplacement: '봉사 리더', redactReplacement: '권*', category: 'role', enabled: true },
  { id: 'def-deacon', source: '집사', semanticReplacement: '협력 간사', redactReplacement: '집*', category: 'role', enabled: true },
  { id: 'def-en-pastors', source: 'Pastors', semanticReplacement: 'Directors', redactReplacement: 'P******', category: 'role', enabled: true },
  { id: 'def-en-pastor', source: 'Pastor', semanticReplacement: 'Director', redactReplacement: 'P*****', category: 'role', enabled: true },

  // Worship, scripture & spiritual practices
  { id: 'def-sunday-worship', source: '주일예배', semanticReplacement: '주말 정기 모임', redactReplacement: '주***', category: 'practice', enabled: true },
  { id: 'def-dawn-prayer', source: '새벽기도', semanticReplacement: '아침 성찰 모임', redactReplacement: '새***', category: 'practice', enabled: true },
  { id: 'def-chapel', source: '예배당', semanticReplacement: '커뮤니티 홀', redactReplacement: '예**', category: 'practice', enabled: true },
  { id: 'def-worship', source: '예배', semanticReplacement: '정기 모임', redactReplacement: '예*', category: 'practice', enabled: true },
  { id: 'def-prayer-topic', source: '기도제목', semanticReplacement: '나눔과 소망', redactReplacement: '기***', category: 'practice', enabled: true },
  { id: 'def-prayer-meeting', source: '기도회', semanticReplacement: '성찰 모임', redactReplacement: '기**', category: 'practice', enabled: true },
  { id: 'def-prayer', source: '기도', semanticReplacement: '성찰과 격려', redactReplacement: '기*', category: 'practice', enabled: true },
  { id: 'def-gospel-spread', source: '복음전파', semanticReplacement: '가치 나눔', redactReplacement: '복***', category: 'practice', enabled: true },
  { id: 'def-evangelism', source: '전도', semanticReplacement: '초청 교류', redactReplacement: '전*', category: 'practice', enabled: true },
  { id: 'def-gospel', source: '복음', semanticReplacement: '핵심 가치', redactReplacement: '복*', category: 'practice', enabled: true },
  { id: 'def-baptism-ceremony', source: '세례식', semanticReplacement: '입회식', redactReplacement: '세**', category: 'practice', enabled: true },
  { id: 'def-baptism', source: '세례', semanticReplacement: '입회', redactReplacement: '세*', category: 'practice', enabled: true },
  { id: 'def-sermon', source: '설교', semanticReplacement: '강연 나눔', redactReplacement: '설*', category: 'practice', enabled: true },
  { id: 'def-praise', source: '찬양', semanticReplacement: '합창 나눔', redactReplacement: '찬*', category: 'practice', enabled: true },
  { id: 'def-bible-study', source: '성경공부', semanticReplacement: '인문 독서 모임', redactReplacement: '성***', category: 'practice', enabled: true },
  { id: 'def-bible', source: '성경', semanticReplacement: '핵심 경전', redactReplacement: '성*', category: 'practice', enabled: true },
  { id: 'def-jesus-christ', source: '예수 그리스도', semanticReplacement: '평화의 스승', redactReplacement: '예* 그***', category: 'practice', enabled: true },
  { id: 'def-jesus-honor', source: '예수님', semanticReplacement: '스승님', redactReplacement: '예*님', category: 'practice', enabled: true },
  { id: 'def-jesus', source: '예수', semanticReplacement: '스승', redactReplacement: '예*', category: 'practice', enabled: true },
  { id: 'def-god', source: '하나님', semanticReplacement: '창조주', redactReplacement: '하**', category: 'practice', enabled: true },
  { id: 'def-lord', source: '주님', semanticReplacement: '인도자', redactReplacement: '주*', category: 'practice', enabled: true },
  { id: 'def-amen', source: '아멘', semanticReplacement: '공감과 다짐', redactReplacement: '아*', category: 'practice', enabled: true },
  { id: 'def-hallelujah', source: '할렐루야', semanticReplacement: '평화와 감사', redactReplacement: '할***', category: 'practice', enabled: true },
  { id: 'def-en-gospel', source: 'Gospel', semanticReplacement: 'Core Message', redactReplacement: 'G*****', category: 'practice', enabled: true },
  { id: 'def-en-bible', source: 'Bible', semanticReplacement: 'Core Text', redactReplacement: 'B****', category: 'practice', enabled: true },
  { id: 'def-en-worship', source: 'Worship', semanticReplacement: 'Gathering', redactReplacement: 'W******', category: 'practice', enabled: true },
  { id: 'def-en-prayers', source: 'Prayers', semanticReplacement: 'Reflections', redactReplacement: 'P******', category: 'practice', enabled: true },
  { id: 'def-en-prayer', source: 'Prayer', semanticReplacement: 'Reflection', redactReplacement: 'P*****', category: 'practice', enabled: true },
  { id: 'def-en-baptism', source: 'Baptism', semanticReplacement: 'Initiation', redactReplacement: 'B******', category: 'practice', enabled: true },
  { id: 'def-en-sermon', source: 'Sermon', semanticReplacement: 'Keynote Talk', redactReplacement: 'S*****', category: 'practice', enabled: true },
  { id: 'def-en-evangelism', source: 'Evangelism', semanticReplacement: 'Community Outreach', redactReplacement: 'E*********', category: 'practice', enabled: true },
];

export const DEFAULT_MISSION_SECURITY_CONFIG: MissionSecurityConfig = {
  enabled: false,
  mode: 'semantic',
  autoFixParticles: true,
  preventSearchIndexing: true,
  customRules: [],
  disabledDefaultIds: [],
  customOverrides: {},
};

export function loadMissionSecurityConfig(): MissionSecurityConfig {
  try {
    const raw = localStorage.getItem(MISSION_SECURITY_STORAGE_KEY);
    if (!raw) return DEFAULT_MISSION_SECURITY_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      mode: parsed.mode === 'redact' ? 'redact' : 'semantic',
      autoFixParticles: parsed.autoFixParticles !== false,
      preventSearchIndexing: parsed.preventSearchIndexing !== false,
      customRules: Array.isArray(parsed.customRules) ? parsed.customRules : [],
      disabledDefaultIds: Array.isArray(parsed.disabledDefaultIds) ? parsed.disabledDefaultIds : [],
      customOverrides: parsed.customOverrides && typeof parsed.customOverrides === 'object' ? parsed.customOverrides : {},
    };
  } catch {
    return DEFAULT_MISSION_SECURITY_CONFIG;
  }
}

export function saveMissionSecurityConfig(config: MissionSecurityConfig): void {
  try {
    localStorage.setItem(MISSION_SECURITY_STORAGE_KEY, JSON.stringify(config));
  } catch (_) {}
}

export function generateRedactMask(term: string): string {
  const trimmed = term.trim();
  if (!trimmed) return '***';
  if (/^[a-zA-Z0-9\s.-]+$/.test(trimmed)) {
    return trimmed
      .split(/\s+/)
      .map(part => (part.length <= 1 ? '*' : part[0] + '*'.repeat(Math.min(part.length - 1, 6))))
      .join(' ');
  }
  if (trimmed.length === 1) return '*';
  return trimmed[0] + '*'.repeat(Math.min(trimmed.length - 1, 3));
}

export function getEffectiveSecurityRules(config: MissionSecurityConfig): SecurityTermRule[] {
  const disabledSet = new Set(config.disabledDefaultIds);
  const defaults = DEFAULT_SECURITY_RULES.map(rule => ({
    ...rule,
    semanticReplacement: config.customOverrides[rule.id] ?? rule.semanticReplacement,
    enabled: !disabledSet.has(rule.id),
    isCustom: false,
  }));

  const customs = config.customRules.map(rule => ({
    ...rule,
    redactReplacement: rule.redactReplacement || generateRedactMask(rule.source),
    isCustom: true,
  }));

  // Custom rules take precedence if source matches; sort by source length descending to match longest compounds first
  const seenSources = new Set<string>();
  const combined: SecurityTermRule[] = [];

  for (const r of [...customs, ...defaults]) {
    const key = r.source.trim().toLowerCase();
    if (!key || seenSources.has(key)) continue;
    seenSources.add(key);
    combined.push(r);
  }

  return combined.sort((a, b) => b.source.length - a.source.length);
}

function getHangulBatchimInfo(text: string): { isHangul: boolean; hasBatchim: boolean; batchimIndex: number } {
  const trimmed = text.trim();
  if (!trimmed) return { isHangul: false, hasBatchim: false, batchimIndex: 0 };
  const lastChar = trimmed.charCodeAt(trimmed.length - 1);
  if (lastChar >= 0xac00 && lastChar <= 0xd7a3) {
    const batchimIndex = (lastChar - 0xac00) % 28;
    return {
      isHangul: true,
      hasBatchim: batchimIndex !== 0,
      batchimIndex,
    };
  }
  return { isHangul: false, hasBatchim: false, batchimIndex: 0 };
}

function isAsciiWord(text: string): boolean {
  return /^[A-Za-z0-9\s'-]+$/.test(text);
}

function matchCasePattern(sourceMatched: string, replacement: string): string {
  if (!isAsciiWord(sourceMatched)) return replacement;
  if (sourceMatched === sourceMatched.toUpperCase() && sourceMatched !== sourceMatched.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (sourceMatched === sourceMatched.toLowerCase()) {
    return replacement.toLowerCase();
  }
  if (sourceMatched[0] === sourceMatched[0].toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Adjusts the leading Korean particle immediately following a replaced term.
 * Returns { replacementParticleLength, replacementParticle }.
 */
function adjustFollowingKoreanParticle(
  sourceTerm: string,
  replacementTerm: string,
  afterText: string
): { consumeLen: number; newParticle: string } | null {
  if (!afterText) return null;
  const srcInfo = getHangulBatchimInfo(sourceTerm);
  const repInfo = getHangulBatchimInfo(replacementTerm);

  if (!repInfo.isHangul) return null;

  // Determine source batchim behavior (treat ASCII source as non-batchim fallback if needed, or skip if unknown)
  if (!srcInfo.isHangul) return null;

  const boundary = '(?=$|[\\s.,!?"\')\\]~·:;])';

  // 1. (으)로 / 으로(도|는|서|써|부터|의|만|까지) vs 로(...)
  const srcUsesEuro = srcInfo.hasBatchim && srcInfo.batchimIndex !== 8;
  const repUsesEuro = repInfo.hasBatchim && repInfo.batchimIndex !== 8;

  if (srcUsesEuro !== repUsesEuro) {
    const euroMatch = afterText.match(new RegExp(`^으로(도|는|서|써|부터|의|만|까지)?${boundary}`));
    if (euroMatch && srcUsesEuro) {
      const suffix = euroMatch[1] || '';
      return { consumeLen: 2 + suffix.length, newParticle: `로${suffix}` };
    }
    const roMatch = afterText.match(new RegExp(`^로(도|는|서|써|부터|의|만|까지)?${boundary}`));
    if (roMatch && !srcUsesEuro) {
      const suffix = roMatch[1] || '';
      return { consumeLen: 1 + suffix.length, newParticle: `으로${suffix}` };
    }
  }

  // Only batchim presence matters for remaining pairs
  if (srcInfo.hasBatchim === repInfo.hasBatchim) return null;

  const pairs: Array<[string, string]> = [
    ['은', '는'],
    ['이', '가'],
    ['을', '를'],
    ['과', '와'],
    ['아', '야'],
    ['이라', '라'],
    ['이나', '나'],
    ['이며', '며'],
    ['이랑', '랑'],
    ['이란', '란'],
  ];

  for (const [withB, withoutB] of pairs) {
    if (srcInfo.hasBatchim && !repInfo.hasBatchim) {
      const m = afterText.match(new RegExp(`^${withB}${boundary}`));
      if (m) return { consumeLen: withB.length, newParticle: withoutB };
    } else if (!srcInfo.hasBatchim && repInfo.hasBatchim) {
      const m = afterText.match(new RegExp(`^${withoutB}${boundary}`));
      if (m) return { consumeLen: withoutB.length, newParticle: withB };
    }
  }

  return null;
}

function getRuleReplacement(rule: SecurityTermRule, mode: SecurityMaskMode): string {
  if (mode === 'redact') {
    return rule.redactReplacement || generateRedactMask(rule.source);
  }
  return rule.semanticReplacement;
}

interface CompiledRule {
  rule: SecurityTermRule;
  replacement: string;
  isAscii: boolean;
}

function buildMaskingRegex(rules: SecurityTermRule[], mode: SecurityMaskMode): {
  regex: RegExp | null;
  ruleByLowerSource: Map<string, CompiledRule>;
} {
  const active = rules.filter(r => r.enabled && r.source.trim().length > 0);
  if (active.length === 0) {
    return { regex: null, ruleByLowerSource: new Map() };
  }

  const ruleByLowerSource = new Map<string, CompiledRule>();
  const patterns: string[] = [];

  for (const rule of active) {
    const src = rule.source.trim();
    const ascii = isAsciiWord(src);
    const replacement = getRuleReplacement(rule, mode);
    ruleByLowerSource.set(src.toLowerCase(), { rule, replacement, isAscii: ascii });

    const escaped = escapeRegExp(src);
    if (ascii) {
      patterns.push(`\\b${escaped}\\b`);
    } else {
      patterns.push(escaped);
    }
  }

  // Preserve URLs so masking never breaks https:// links
  const urlPattern = `https?:\\/\\/[^\\s)\\]>"']+`;
  const combined = new RegExp(`(${urlPattern})|(${patterns.join('|')})`, 'gi');
  return { regex: combined, ruleByLowerSource };
}

export function applyMissionSecurityToText(
  text: string,
  config: MissionSecurityConfig,
  rulesCache?: SecurityTermRule[]
): string {
  if (!config.enabled || !text) return text;
  const rules = rulesCache || getEffectiveSecurityRules(config);
  const { regex, ruleByLowerSource } = buildMaskingRegex(rules, config.mode);
  if (!regex) return text;

  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const fullMatch = match[0];
    const urlGroup = match[1];
    const termGroup = match[2];
    const matchStart = match.index;

    // If URL was matched, copy untouched
    if (urlGroup || !termGroup) {
      result += text.slice(lastIndex, matchStart) + fullMatch;
      lastIndex = regex.lastIndex;
      continue;
    }

    const compiled = ruleByLowerSource.get(termGroup.toLowerCase());
    if (!compiled) {
      result += text.slice(lastIndex, matchStart) + fullMatch;
      lastIndex = regex.lastIndex;
      continue;
    }

    let repText = compiled.isAscii
      ? matchCasePattern(termGroup, compiled.replacement)
      : compiled.replacement;

    let consumeExtra = 0;
    if (config.autoFixParticles && config.mode === 'semantic') {
      const afterText = text.slice(regex.lastIndex);
      const particleAdj = adjustFollowingKoreanParticle(termGroup, repText, afterText);
      if (particleAdj) {
        repText += particleAdj.newParticle;
        consumeExtra = particleAdj.consumeLen;
      }
    }

    result += text.slice(lastIndex, matchStart) + repText;
    lastIndex = regex.lastIndex + consumeExtra;
    if (consumeExtra > 0) {
      regex.lastIndex = lastIndex;
    }
  }

  result += text.slice(lastIndex);
  return result;
}

export function applyMissionSecurityToSlide(
  slide: SlideData,
  config: MissionSecurityConfig,
  rulesCache?: SecurityTermRule[]
): SlideData {
  if (!config.enabled) return slide;
  const rules = rulesCache || getEffectiveSecurityRules(config);
  const mask = (str?: string) => (str ? applyMissionSecurityToText(str, config, rules) : str);

  return {
    ...slide,
    title: applyMissionSecurityToText(slide.title, config, rules),
    subtitle: mask(slide.subtitle),
    category: mask(slide.category),
    items: slide.items.map(item => applyMissionSecurityToText(item, config, rules)),
    content: slide.content.map(c => applyMissionSecurityToText(c, config, rules)),
    bodyBlocks: slide.bodyBlocks?.map(b => ({
      ...b,
      text: b.kind === 'image' ? b.text : applyMissionSecurityToText(b.text, config, rules),
      image: b.image
        ? {
            ...b.image,
            alt: mask(b.image.alt),
            caption: mask(b.image.caption),
          }
        : undefined,
    })),
    highlightWords: slide.highlightWords?.map(w => applyMissionSecurityToText(w, config, rules)),
    speakerNotes: mask(slide.speakerNotes),
    images: slide.images?.map(img => ({
      ...img,
      alt: mask(img.alt),
      caption: mask(img.caption),
    })),
    chart: slide.chart
      ? {
          ...slide.chart,
          title: mask(slide.chart.title),
          unit: mask(slide.chart.unit),
          dataPoints: slide.chart.dataPoints.map(dp => ({
            ...dp,
            label: applyMissionSecurityToText(dp.label, config, rules),
            formattedValue: mask(dp.formattedValue),
            unit: mask(dp.unit),
            category: mask(dp.category),
          })),
        }
      : undefined,
    table: slide.table
      ? {
          headers: slide.table.headers.map(h => applyMissionSecurityToText(h, config, rules)),
          rows: slide.table.rows.map(row => row.map(cell => applyMissionSecurityToText(cell, config, rules))),
        }
      : undefined,
  };
}

export function applyMissionSecurityToSlides(
  slides: SlideData[],
  config: MissionSecurityConfig
): SlideData[] {
  if (!config.enabled) return slides;
  const rules = getEffectiveSecurityRules(config);
  return slides.map(s => applyMissionSecurityToSlide(s, config, rules));
}

export function applyMissionSecurityToMasterConfig(
  masterConfig: SlideMasterConfig | undefined,
  config: MissionSecurityConfig
): SlideMasterConfig | undefined {
  if (!masterConfig || !config.enabled) return masterConfig;
  const rules = getEffectiveSecurityRules(config);
  return {
    ...masterConfig,
    logoText: masterConfig.logoText ? applyMissionSecurityToText(masterConfig.logoText, config, rules) : '',
    headerText: masterConfig.headerText ? applyMissionSecurityToText(masterConfig.headerText, config, rules) : '',
    footerText: masterConfig.footerText ? applyMissionSecurityToText(masterConfig.footerText, config, rules) : '',
  };
}

export function scanSecurityMatches(
  slides: SlideData[],
  docTitle: string,
  config: MissionSecurityConfig
): SecurityScanResult {
  const rules = getEffectiveSecurityRules(config);
  const { regex, ruleByLowerSource } = buildMaskingRegex(rules, config.mode);
  if (!regex) return { totalMatches: 0, matches: [] };

  const counts = new Map<string, SecurityScanMatch>();
  const scanString = (text?: string) => {
    if (!text) return;
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match[1] || !match[2]) continue;
      const compiled = ruleByLowerSource.get(match[2].toLowerCase());
      if (!compiled) continue;
      const key = compiled.rule.id;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, {
          ruleId: compiled.rule.id,
          source: compiled.rule.source,
          replacement: compiled.replacement,
          category: compiled.rule.category,
          count: 1,
        });
      }
    }
  };

  scanString(docTitle);
  for (const slide of slides) {
    scanString(slide.title);
    scanString(slide.subtitle);
    scanString(slide.category);
    slide.items.forEach(scanString);
    slide.content.forEach(scanString);
    scanString(slide.speakerNotes);
    slide.images?.forEach(img => {
      scanString(img.alt);
      scanString(img.caption);
    });
    if (slide.chart) {
      scanString(slide.chart.title);
      slide.chart.dataPoints.forEach(dp => scanString(dp.label));
    }
    if (slide.table) {
      slide.table.headers.forEach(scanString);
      slide.table.rows.forEach(row => row.forEach(scanString));
    }
  }

  const matches = Array.from(counts.values()).sort((a, b) => b.count - a.count);
  const totalMatches = matches.reduce((sum, item) => sum + item.count, 0);
  return { totalMatches, matches };
}

// ============================================================================
// Phase 2: Pre-Flight Export Audit, Neutral Slug & Image EXIF Hygiene
// ============================================================================

const RISKY_SLUG_KEYWORDS = [
  'mission',
  'missionary',
  'church',
  'gospel',
  'christian',
  'pastor',
  'bible',
  'worship',
  'prayer',
  'baptism',
  'sermon',
  'evangelism',
  'mekong',
  'thailand',
  'laos',
  'seongyo',
  'gyohoe',
  'moksa',
  'bogum',
  'yebae',
  'gido',
];

export interface MediaSecurityAudit {
  totalImages: number;
  safeWebpOrCanvasCount: number;
  rawDataImageCount: number;
  externalImageCount: number;
  exifSafe: boolean;
}

export interface ExportSecurityAudit {
  termScan: SecurityScanResult;
  riskySlugTerms: string[];
  recommendedNeutralSlug: string;
  mediaAudit: MediaSecurityAudit;
  speakerNotesWithTermsCount: number;
  issueCount: number;
}

export function findRiskySlugTerms(slug: string, config: MissionSecurityConfig): string[] {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return [];

  const found = new Set<string>();
  for (const kw of RISKY_SLUG_KEYWORDS) {
    if (normalized.includes(kw)) {
      found.add(kw);
    }
  }

  for (const rule of config.customRules) {
    if (!rule.enabled) continue;
    const src = rule.source.trim().toLowerCase();
    if (/^[a-z0-9-]{2,}$/.test(src) && normalized.includes(src)) {
      found.add(src);
    }
  }

  return Array.from(found);
}

export function generateNeutralSlug(title?: string): string {
  const yearMatch = title?.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? yearMatch[0] : new Date().getFullYear().toString();
  const suffix = Math.random().toString(36).substring(2, 6);
  return `field-brief-${year}-${suffix}`;
}

export function analyzeDeckMediaSecurity(slides: SlideData[]): MediaSecurityAudit {
  let totalImages = 0;
  let safeWebpOrCanvasCount = 0;
  let rawDataImageCount = 0;
  let externalImageCount = 0;

  for (const slide of slides) {
    if (!slide.images) continue;
    for (const img of slide.images) {
      const url = (img.url || '').trim();
      if (!url) continue;
      totalImages += 1;
      if (url.startsWith('data:image/webp')) {
        safeWebpOrCanvasCount += 1;
      } else if (url.startsWith('data:image/')) {
        rawDataImageCount += 1;
      } else {
        externalImageCount += 1;
      }
    }
  }

  return {
    totalImages,
    safeWebpOrCanvasCount,
    rawDataImageCount,
    externalImageCount,
    exifSafe: rawDataImageCount === 0,
  };
}

export function runExportSecurityAudit(
  slides: SlideData[],
  docTitle: string,
  slug: string,
  config: MissionSecurityConfig
): ExportSecurityAudit {
  const termScan = scanSecurityMatches(slides, docTitle, config);
  const riskySlugTerms = findRiskySlugTerms(slug, config);
  const recommendedNeutralSlug = generateNeutralSlug(docTitle);
  const mediaAudit = analyzeDeckMediaSecurity(slides);

  const rules = getEffectiveSecurityRules(config);
  const { regex } = buildMaskingRegex(rules, config.mode);
  let speakerNotesWithTermsCount = 0;
  if (regex) {
    for (const slide of slides) {
      if (!slide.speakerNotes) continue;
      regex.lastIndex = 0;
      const m = regex.exec(slide.speakerNotes);
      if (m && m[2]) {
        speakerNotesWithTermsCount += 1;
      }
    }
  }

  let issueCount = 0;
  if (!config.enabled && termScan.totalMatches > 0) issueCount += 1;
  if (riskySlugTerms.length > 0) issueCount += 1;
  if (mediaAudit.rawDataImageCount > 0) issueCount += 1;
  if (config.enabled && !config.preventSearchIndexing) issueCount += 1;

  return {
    termScan,
    riskySlugTerms,
    recommendedNeutralSlug,
    mediaAudit,
    speakerNotesWithTermsCount,
    issueCount,
  };
}

/**
 * Re-encodes any non-WebP embedded data:image/* inside markdown via Canvas
 * so binary EXIF/GPS metadata is stripped before export.
 */
export async function scrubEmbeddedImagesExifInMarkdown(
  markdown: string
): Promise<{ updatedMarkdown: string; scrubbedCount: number }> {
  const dataUrlRegex = /data:image\/(?!webp\b)[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/g;
  const matches = Array.from(new Set(markdown.match(dataUrlRegex) || []));
  if (matches.length === 0) {
    return { updatedMarkdown: markdown, scrubbedCount: 0 };
  }

  let updated = markdown;
  let scrubbedCount = 0;

  for (const rawUrl of matches) {
    try {
      const cleanWebpUrl = await reencodeDataUrlWithoutExif(rawUrl);
      if (cleanWebpUrl && cleanWebpUrl !== rawUrl) {
        updated = updated.split(rawUrl).join(cleanWebpUrl);
        scrubbedCount += 1;
      }
    } catch {
      // Skip malformed embedded image safely
    }
  }

  return { updatedMarkdown: updated, scrubbedCount };
}

export interface ExportPasscodeConfig {
  enabled: boolean;
  passcode: string;
  hint: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x4000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode(...slice));
  }
  return btoa(parts.join(''));
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface EncryptedHtmlOptions {
  hint?: string;
}

export function wrapEncryptedHtmlDocument(params: {
  saltB64: string;
  ivB64: string;
  ctB64: string;
  hint?: string;
}): string {
  const cleanHint = params.hint?.trim() ? params.hint.trim().slice(0, 120) : '';
  const payloadJson = JSON.stringify({
    v: 1,
    iter: 100000,
    salt: params.saltB64,
    iv: params.ivB64,
    ct: params.ctB64,
    ...(cleanHint ? { hint: cleanHint } : {}),
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const safeHint = cleanHint ? escapeHtmlText(cleanHint) : '';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />
  <title>Protected Document</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      background: #121213;
      color: #F2EFE9;
      font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      -webkit-font-smoothing: antialiased;
    }
    .gate-card {
      width: 100%;
      max-width: 440px;
      background: #1B1B1D;
      border: 1px solid #303036;
      border-radius: 2px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
      overflow: hidden;
    }
    .gate-header {
      padding: 20px 24px 16px;
      background: #161618;
      border-bottom: 1px solid #2A2A2F;
    }
    .gate-kicker {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #E25B60;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .gate-title {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #F2EFE9;
    }
    .gate-body {
      padding: 22px 24px 24px;
    }
    .gate-desc {
      margin: 0 0 18px;
      font-size: 13.5px;
      line-height: 1.65;
      color: #B8B3A8;
    }
    .gate-hint {
      margin: 0 0 16px;
      padding: 10px 12px;
      background: #141416;
      border: 1px solid #2C2C32;
      border-radius: 2px;
      font-size: 12px;
      line-height: 1.5;
      color: #D4CFC4;
    }
    .gate-hint strong {
      color: #E25B60;
      font-weight: 600;
      margin-right: 6px;
    }
    .input-wrap {
      position: relative;
      display: flex;
      align-items: stretch;
      border: 1px solid #3A3A42;
      border-radius: 2px;
      background: #101012;
      margin-bottom: 12px;
    }
    .input-wrap:focus-within {
      border-color: #E25B60;
    }
    .pass-input {
      flex: 1;
      min-width: 0;
      background: transparent;
      border: 0;
      outline: 0;
      padding: 12px 14px;
      font-size: 15px;
      color: #F2EFE9;
      letter-spacing: 0.08em;
    }
    .pass-input::placeholder {
      letter-spacing: normal;
      color: #6E6B64;
      font-size: 13px;
    }
    .toggle-btn {
      background: transparent;
      border: 0;
      border-left: 1px solid #2A2A2F;
      color: #A5A096;
      padding: 0 12px;
      font-size: 12px;
      cursor: pointer;
    }
    .toggle-btn:hover {
      color: #F2EFE9;
      background: rgba(255, 255, 255, 0.04);
    }
    .submit-btn {
      width: 100%;
      padding: 12px 16px;
      border: 0;
      border-radius: 2px;
      background: #B81D24;
      color: #FFFFFF;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.02em;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }
    .submit-btn:hover:not(:disabled) {
      opacity: 0.92;
    }
    .submit-btn:disabled {
      opacity: 0.55;
      cursor: wait;
    }
    .gate-error {
      display: none;
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 2px;
      border: 1px solid rgba(226, 91, 96, 0.45);
      background: rgba(184, 29, 36, 0.14);
      color: #F5B5B8;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .gate-footer {
      padding: 12px 24px;
      background: #161618;
      border-top: 1px solid #2A2A2F;
      font-size: 11px;
      color: #7D7970;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
  </style>
</head>
<body>
  <main class="gate-card" role="main" aria-labelledby="gate-heading">
    <div class="gate-header">
      <div class="gate-kicker">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="1"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <span>AES-256-GCM END-TO-END LOCKED</span>
      </div>
      <h1 class="gate-title" id="gate-heading">보호된 보고서 열람 인증</h1>
    </div>

    <div class="gate-body">
      <p class="gate-desc">
        이 문서는 보안을 위해 전체 내용이 암호화되어 있습니다. 전달받으신 열람 비밀번호를 입력하시면 브라우저에서 즉시 복호화되어 열립니다.
      </p>

      ${safeHint ? `<div class="gate-hint"><strong>힌트</strong><span>${safeHint}</span></div>` : ''}

      <form id="unlock-form" autocomplete="off">
        <div class="input-wrap">
          <input
            id="passcode-input"
            class="pass-input"
            type="password"
            placeholder="열람 비밀번호를 입력하세요"
            required
            autofocus
          />
          <button type="button" id="toggle-visibility" class="toggle-btn">보기</button>
        </div>
        <button type="submit" id="unlock-submit" class="submit-btn">암호 해제 및 문서 열기</button>
        <div id="gate-error" class="gate-error" role="alert"></div>
      </form>
    </div>

    <div class="gate-footer">
      <span>Zero-Knowledge Client Decryption</span>
      <span>PBKDF2 · SHA-256</span>
    </div>
  </main>

  <script type="application/json" id="rm-encrypted-payload">${payloadJson}</script>
  <script>
    (function () {
      var form = document.getElementById('unlock-form');
      var input = document.getElementById('passcode-input');
      var toggleBtn = document.getElementById('toggle-visibility');
      var submitBtn = document.getElementById('unlock-submit');
      var errorBox = document.getElementById('gate-error');
      var payloadEl = document.getElementById('rm-encrypted-payload');

      function showError(msg) {
        errorBox.textContent = msg;
        errorBox.style.display = 'block';
      }

      function clearError() {
        errorBox.textContent = '';
        errorBox.style.display = 'none';
      }

      function base64ToUint8(b64) {
        var bin = atob(b64);
        var len = bin.length;
        var out = new Uint8Array(len);
        for (var i = 0; i < len; i++) {
          out[i] = bin.charCodeAt(i);
        }
        return out;
      }

      toggleBtn.addEventListener('click', function () {
        var isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        toggleBtn.textContent = isHidden ? '숨김' : '보기';
        input.focus();
      });

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        clearError();

        var passcode = (input.value || '').trim();
        if (!passcode) {
          showError('비밀번호를 입력해 주세요.');
          return;
        }

        if (!window.crypto || !window.crypto.subtle) {
          showError('현재 브라우저 환경(비보안 HTTP 등)에서는 복호화 엔진을 사용할 수 없습니다. HTTPS 환경에서 열어 주세요.');
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = '브라우저에서 복호화 중...';

        try {
          var payload = JSON.parse(payloadEl.textContent || '{}');
          var salt = base64ToUint8(payload.salt);
          var iv = base64ToUint8(payload.iv);
          var ct = base64ToUint8(payload.ct);
          var iterations = payload.iter || 100000;

          var enc = new TextEncoder();
          var baseKey = await window.crypto.subtle.importKey(
            'raw',
            enc.encode(passcode),
            { name: 'PBKDF2' },
            false,
            ['deriveKey']
          );

          var aesKey = await window.crypto.subtle.deriveKey(
            {
              name: 'PBKDF2',
              salt: salt,
              iterations: iterations,
              hash: 'SHA-256'
            },
            baseKey,
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
          );

          var plainBuffer = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv },
            aesKey,
            ct
          );

          var decryptedHtml = new TextDecoder('utf-8').decode(plainBuffer);
          document.open();
          document.write(decryptedHtml);
          document.close();
        } catch (err) {
          showError('비밀번호가 올바르지 않거나 문서가 손상되었습니다. 대소문자와 공백을 확인해 주세요.');
          submitBtn.disabled = false;
          submitBtn.textContent = '암호 해제 및 문서 열기';
          input.select();
        }
      });
    })();
  </script>
</body>
</html>`;
}

/**
 * Encrypts a full standalone presentation HTML document client-side with PBKDF2 + AES-256-GCM.
 * Viewing source reveals zero plaintext slides, titles, or embedded media.
 */
export async function encryptHtmlForPasscode(
  plainHtml: string,
  passcode: string,
  options?: EncryptedHtmlOptions
): Promise<string> {
  const cleanPass = passcode.trim();
  if (cleanPass.length < 4) {
    throw new Error('Passcode must be at least 4 characters long.');
  }
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  const encoder = new TextEncoder();
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(cleanPass),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const aesKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoder.encode(plainHtml)
  );

  return wrapEncryptedHtmlDocument({
    saltB64: uint8ToBase64(salt),
    ivB64: uint8ToBase64(iv),
    ctB64: uint8ToBase64(new Uint8Array(cipherBuffer)),
    hint: options?.hint,
  });
}
