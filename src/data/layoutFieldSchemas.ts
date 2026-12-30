import { SlideData, SlideType } from '../types';

export type LayoutCategoryKey =
  | 'all'
  | 'mission'
  | 'basic'
  | 'split'
  | 'list'
  | 'diagram'
  | 'media';

export const LAYOUT_CATEGORY_LABELS: Array<{ id: LayoutCategoryKey; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'mission', label: '선교·사역' },
  { id: 'basic', label: '표지·기본' },
  { id: 'split', label: '분할·비교' },
  { id: 'list', label: '목록·카드' },
  { id: 'diagram', label: '지표·도식' },
  { id: 'media', label: '사진·표' },
];

export type FieldControlKind =
  | 'text'
  | 'textarea'
  | 'list'
  | 'pair-list'
  | 'columns'
  | 'table'
  | 'chart'
  | 'image-slot';

export type FieldBindingKey =
  | 'category'
  | 'title'
  | 'subtitle'
  | 'metaLine'
  | 'quoteText'
  | 'quoteAuthor'
  | 'bodyParagraphs'
  | 'items'
  | 'pairItems'
  | 'columns'
  | 'bigStatValue'
  | 'bigStatUnit'
  | 'bigStatLabel'
  | 'bigStatNote'
  | 'profileRole'
  | 'profileContact'
  | 'table'
  | 'chart'
  | 'images';

export interface LayoutFieldDef {
  key: string;
  bind: FieldBindingKey;
  kind: FieldControlKind;
  label: string;
  placeholder?: string;
  helperText?: string;
  /** For pair-list: left / right column labels */
  leftLabel?: string;
  rightLabel?: string;
  leftPlaceholder?: string;
  rightPlaceholder?: string;
  /** For columns: expected column count & default titles */
  columnCount?: number;
  columnDefaultTitles?: string[];
  /** For list/pair-list: default item template when user clicks + 추가 */
  addButtonLabel?: string;
  /** For textarea: rows hint */
  rows?: number;
  /** For image-slot: max recommended photos */
  maxImages?: number;
}

export interface StructuredLayoutSpec {
  id: SlideType;
  nameKo: string;
  category: Exclude<LayoutCategoryKey, 'all'>;
  description: string;
  defaultAlign?: 'left' | 'center' | 'right';
  fields: LayoutFieldDef[];
}

export const ALL_LAYOUT_SPECS: StructuredLayoutSpec[] = [
  // ── 표지 · 기본 ─────────────────────────────────────────────────────────────
  {
    id: 'cover',
    nameKo: '타이틀 표지',
    category: 'basic',
    description: '보고서 첫 장이나 대표 표지 슬라이드',
    defaultAlign: 'center',
    fields: [
      { key: 'cat', bind: 'category', kind: 'text', label: '상단 머리말 (선택)', placeholder: '예: 2026 상반기 선교 보고' },
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '보고서 제목을 입력하세요' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '한 줄 설명이나 기간·지역을 입력하세요' },
      { key: 'items', bind: 'items', kind: 'list', label: '하단 안내 문구', addButtonLabel: '문구 추가', placeholder: '예: 작성자: 홍길동 선교사' },
      { key: 'img', bind: 'images', kind: 'image-slot', label: '표지 배경 사진 (선택)', maxImages: 1 },
    ],
  },
  {
    id: 'section-divider',
    nameKo: '장(섹션) 간지',
    category: 'basic',
    description: '새로운 주제나 장(Chapter) 시작 구분 화면',
    defaultAlign: 'center',
    fields: [
      { key: 'cat', bind: 'category', kind: 'text', label: '장 번호 / 표시', placeholder: '예: 제 1 장 · PART 01' },
      { key: 'title', bind: 'title', kind: 'text', label: '섹션 대제목', placeholder: '이번 장의 제목을 입력하세요' },
      { key: 'sub', bind: 'subtitle', kind: 'textarea', label: '한 줄 요약 안내', rows: 2, placeholder: '이번 장에서 다룰 핵심 내용을 적으세요' },
    ],
  },
  {
    id: 'content-focus',
    nameKo: '본문 집중 글',
    category: 'basic',
    description: '긴 편지·소식·설교문을 편안하게 읽는 구성',
    defaultAlign: 'left',
    fields: [
      { key: 'cat', bind: 'category', kind: 'text', label: '분류 머리말 (선택)', placeholder: '예: 선교지 소식' },
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '글의 제목을 입력하세요' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목 / 날짜', placeholder: '예: 2026년 6월 치앙마이에서' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '본문 내용', rows: 7, placeholder: '동역자분들께 전할 편지나 보고 내용을 편안하게 입력하세요.' },
      { key: 'items', bind: 'items', kind: 'list', label: '핵심 요약 줄 (선택)', addButtonLabel: '요약 추가' },
    ],
  },
  {
    id: 'quote',
    nameKo: '인용문 강조',
    category: 'basic',
    description: '핵심 어록이나 다짐 문구를 크게 강조',
    defaultAlign: 'center',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '상단 제목', placeholder: '예: 우리의 다짐' },
      { key: 'quote', bind: 'quoteText', kind: 'textarea', label: '강조할 문장 (인용문)', rows: 4, placeholder: '따옴표 없이 핵심 문장을 그대로 입력하세요' },
      { key: 'author', bind: 'quoteAuthor', kind: 'text', label: '출처 / 말한 사람', placeholder: '예: 마태복음 28장 / 김선교 선교사' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '덧붙이는 짧은 설명 (선택)', rows: 2, placeholder: '추가 설명이 필요하면 입력하세요' },
    ],
  },
  {
    id: 'terminal',
    nameKo: '기록 · 명세서',
    category: 'basic',
    description: '사양, 일정 기록, 공식 내역을 정갈하게 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '문서 제목', placeholder: '예: 사업 개요 및 현황' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 공식 기록 요약' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '항목별 명세', leftLabel: '구분', rightLabel: '내용', leftPlaceholder: '예: 지역', rightPlaceholder: '예: 태국 치앙마이', addButtonLabel: '행 추가' },
    ],
  },

  // ── 선교 · 사역 ─────────────────────────────────────────────────────────────
  {
    id: 'scripture',
    nameKo: '말씀 · 성경 구절',
    category: 'mission',
    description: '성경 말씀과 출처를 경건하게 배치',
    defaultAlign: 'center',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '주제 제목', placeholder: '예: 주제 말씀' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '성경 장절', placeholder: '예: 마태복음 28:19–20' },
      { key: 'quote', bind: 'quoteText', kind: 'textarea', label: '성경 말씀 본문', rows: 4, placeholder: '성경 구절 본문을 입력하세요' },
      { key: 'author', bind: 'quoteAuthor', kind: 'text', label: '번역본 / 출처', placeholder: '예: 마태복음 28:19–20 (개역개정)' },
      { key: 'items', bind: 'items', kind: 'list', label: '묵상 · 적용 포인트 (선택)', addButtonLabel: '포인트 추가' },
    ],
  },
  {
    id: 'prayer',
    nameKo: '중보기도 제목',
    category: 'mission',
    description: '번호가 매겨진 기도 제목을 또렷하게 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 함께 드리는 중보기도' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목 / 기도 기간', placeholder: '예: 2026년 7월 기도 제목' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '기도 제목 목록', leftLabel: '기도 주제', rightLabel: '세부 기도 내용', leftPlaceholder: '예: 현지 리더십', rightPlaceholder: '지혜와 건강으로 공동체를 잘 섬기도록', addButtonLabel: '기도 제목 추가' },
    ],
  },
  {
    id: 'field-report',
    nameKo: '현장 사역 보고',
    category: 'mission',
    description: '지역·기간 정보와 사진, 핵심 보고 요점 구성',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '보고 제목', placeholder: '예: 치앙마이 마을 학교 사역' },
      { key: 'meta', bind: 'metaLine', kind: 'text', label: '지역 · 기간 · 대상', placeholder: '예: 지역: 태국 북부 · 기간: 2026 상반기 · 대상: 아동 65명' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '현장 이야기', rows: 4, placeholder: '현장에서 있었던 주요 소식을 적으세요' },
      { key: 'items', bind: 'items', kind: 'list', label: '주요 성과 목록', addButtonLabel: '성과 추가', placeholder: '예: 도서관 리모델링 완료' },
      { key: 'img', bind: 'images', kind: 'image-slot', label: '현장 대표 사진', maxImages: 1 },
    ],
  },
  {
    id: 'stewardship',
    nameKo: '재정 · 후원 결산',
    category: 'mission',
    description: '후원금 총액과 항목별 비율 막대 그래프 보고',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '재정 보고 제목', placeholder: '예: 상반기 후원금 집행 내역' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '총액 요약', placeholder: '예: 총 집행액 ₩48,000,000' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '항목별 사용 내역', helperText: '오른쪽 칸에 %를 적으면 막대 길이에 자동 반영됩니다.', leftLabel: '사용 항목', rightLabel: '비율 및 금액', leftPlaceholder: '예: 장학 지원', rightPlaceholder: '예: 45% · ₩21,600,000', addButtonLabel: '항목 추가' },
      { key: 'table', bind: 'table', kind: 'table', label: '상세 내역 표 (선택)' },
    ],
  },
  {
    id: 'testimony',
    nameKo: '사역 간증 · 이야기',
    category: 'mission',
    description: '사진과 핵심 고백 한 마디, 사연 본문 구성',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '간증 제목', placeholder: '예: 변화된 한 가정의 이야기' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '이름 · 관계', placeholder: '예: 현지 성도 쏨차이 형제 · 3년째 동역' },
      { key: 'quote', bind: 'quoteText', kind: 'textarea', label: '핵심 고백 한 문장', rows: 2, placeholder: '가장 인상 깊었던 한 마디를 적으세요' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '간증 본문', rows: 5, placeholder: '전체 이야기를 편안하게 입력하세요' },
      { key: 'img', bind: 'images', kind: 'image-slot', label: '인물 · 현장 사진 (선택)', maxImages: 1 },
    ],
  },
  {
    id: 'partnership',
    nameKo: '파송 · 동역 안내',
    category: 'mission',
    description: '기도·후원·연락처를 나란히 안내하는 마지막 장',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '마무리 인사 제목', placeholder: '예: 감사와 동역 안내' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '감사 한 줄', placeholder: '예: 함께 기도하고 동역해 주셔서 감사합니다' },
      { key: 'cols', bind: 'columns', kind: 'columns', label: '안내 구역 (3열)', columnCount: 3, columnDefaultTitles: ['기도 동역', '후원 안내', '연락 · 소식'] },
    ],
  },

  // ── 분할 · 비교 ─────────────────────────────────────────────────────────────
  {
    id: 'split',
    nameKo: '4:6 좌우 분할',
    category: 'split',
    description: '왼쪽에 제목·요약, 오른쪽에 상세 내용을 균형 배치',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '왼쪽 큰 제목', placeholder: '주제를 입력하세요' },
      { key: 'sub', bind: 'subtitle', kind: 'textarea', label: '왼쪽 요약 설명', rows: 3, placeholder: '핵심 요약을 간략히 입력하세요' },
      { key: 'items', bind: 'items', kind: 'list', label: '오른쪽 상세 항목', addButtonLabel: '항목 추가', placeholder: '상세 내용을 입력하세요' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '추가 설명 (선택)', rows: 2 },
    ],
  },
  {
    id: 'visual-split',
    nameKo: '사진 + 글 분할',
    category: 'split',
    description: '한쪽에 큰 사진, 반대쪽에 글과 항목을 나란히 배치',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '제목', placeholder: '슬라이드 제목' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '부제목 입력' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '설명 글', rows: 3, placeholder: '사진에 대한 설명을 적으세요' },
      { key: 'items', bind: 'items', kind: 'list', label: '핵심 목록', addButtonLabel: '항목 추가' },
      { key: 'img', bind: 'images', kind: 'image-slot', label: '대표 사진', maxImages: 1 },
    ],
  },
  {
    id: 'two-column',
    nameKo: '2열 좌우 비교',
    category: 'split',
    description: '현황과 계획 등 두 가지를 좌우로 비교 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 현황 및 향후 계획' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 상반기 결산과 하반기 방향' },
      { key: 'cols', bind: 'columns', kind: 'columns', label: '좌 · 우 비교 칸', columnCount: 2, columnDefaultTitles: ['현황 및 과제', '실행 계획'] },
    ],
  },
  {
    id: 'before-after',
    nameKo: '변화 전 · 후 대비',
    category: 'split',
    description: '사역 전과 후의 변화를 한눈에 비교',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 마을 변화 전과 후' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 지난 1년간의 열매' },
      { key: 'cols', bind: 'columns', kind: 'columns', label: '이전 · 이후 비교', columnCount: 2, columnDefaultTitles: ['이전 (Before)', '이후 (After)'] },
    ],
  },
  {
    id: 'three-column',
    nameKo: '3열 핵심 요약',
    category: 'split',
    description: '세 가지 주제를 나란히 3칸으로 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 3대 핵심 사역' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 올해 집중하는 세 가지 영역' },
      { key: 'cols', bind: 'columns', kind: 'columns', label: '3열 내용', columnCount: 3, columnDefaultTitles: ['첫째 영역', '둘째 영역', '셋째 영역'] },
    ],
  },

  // ── 목록 · 카드 ─────────────────────────────────────────────────────────────
  {
    id: 'list',
    nameKo: '번호 목록',
    category: 'list',
    description: '1, 2, 3 번호가 매겨진 깔끔한 핵심 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 주요 안내 사항' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 기억해 주세요' },
      { key: 'items', bind: 'items', kind: 'list', label: '목록 항목', addButtonLabel: '항목 추가', placeholder: '내용을 입력하세요' },
    ],
  },
  {
    id: 'lookbook',
    nameKo: '핵심 기둥 카드',
    category: 'list',
    description: '제목과 설명을 매거진 카드로 시원하게 배치',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 핵심 추진 방향' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 2026 중점 과제' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '카드 목록', leftLabel: '카드 제목', rightLabel: '설명', leftPlaceholder: '예: 교육 지원', rightPlaceholder: '마을 아이들 방과후 교실 운영', addButtonLabel: '카드 추가' },
    ],
  },
  {
    id: 'four-grid',
    nameKo: '2×2 네 칸 카드',
    category: 'list',
    description: '4가지 내용을 깔끔한 바둑판 4칸으로 배치',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 4대 사역 열매' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 영역별 핵심 요약' },
      { key: 'cols', bind: 'columns', kind: 'columns', label: '4칸 카드 내용', columnCount: 4, columnDefaultTitles: ['첫 번째', '두 번째', '세 번째', '네 번째'] },
    ],
  },
  {
    id: 'faq-qa',
    nameKo: '질문과 답변 (Q&A)',
    category: 'list',
    description: '자주 묻는 질문과 친절한 답변 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 자주 묻는 질문' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 후원과 방문 안내' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '질문 · 답변 쌍', leftLabel: '질문 (Q)', rightLabel: '답변 (A)', leftPlaceholder: '예: 단기 방문은 언제 가능한가요?', rightPlaceholder: '매년 1월과 8월에 팀 방문을 받습니다.', addButtonLabel: '질문 추가' },
    ],
  },
  {
    id: 'profile-team',
    nameKo: '인물 · 선교사 소개',
    category: 'list',
    description: '사진과 이름, 직분, 인사말, 연락처를 단정하게 소개',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '이름', placeholder: '예: 홍길동 선교사' },
      { key: 'role', bind: 'profileRole', kind: 'text', label: '사역지 / 직책', placeholder: '예: 태국 치앙마이 · 교회 개척 및 교육' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '인사말 / 소개', rows: 4, placeholder: '간단한 소개와 사역 비전을 적으세요' },
      { key: 'contact', bind: 'profileContact', kind: 'text', label: '연락처 / 이메일', placeholder: '예: mission@example.org' },
      { key: 'items', bind: 'items', kind: 'list', label: '주요 이력 (선택)', addButtonLabel: '이력 추가' },
      { key: 'img', bind: 'images', kind: 'image-slot', label: '인물 사진', maxImages: 1 },
    ],
  },

  // ── 지표 · 도식 ─────────────────────────────────────────────────────────────
  {
    id: 'big-number',
    nameKo: '대표 숫자 강조',
    category: 'diagram',
    description: '가장 중요한 숫자 하나를 화면 가득 크게 강조',
    defaultAlign: 'center',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '상단 제목', placeholder: '예: 올해 함께 세운 열매' },
      { key: 'val', bind: 'bigStatValue', kind: 'text', label: '큰 숫자', placeholder: '예: 1,240' },
      { key: 'unit', bind: 'bigStatUnit', kind: 'text', label: '단위', placeholder: '예: 명 / 곳 / %' },
      { key: 'label', bind: 'bigStatLabel', kind: 'text', label: '숫자 설명', placeholder: '예: 지난 1년간 복음을 들은 현지 청년' },
      { key: 'note', bind: 'bigStatNote', kind: 'text', label: '보조 비교 문구 (선택)', placeholder: '예: 전년 대비 35% 증가' },
    ],
  },
  {
    id: 'kpi-triple',
    nameKo: '3대 핵심 숫자',
    category: 'diagram',
    description: '대표 숫자 3개를 가로로 시원하게 나란히 표시',
    defaultAlign: 'center',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 한눈에 보는 사역 지표' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 2026 상반기 누적 현황' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '핵심 숫자 (3개 권장)', leftLabel: '숫자', rightLabel: '설명', leftPlaceholder: '예: 14개', rightPlaceholder: '협력 현지 교회', addButtonLabel: '지표 추가' },
    ],
  },
  {
    id: 'stats',
    nameKo: '통계 지표 요약',
    category: 'diagram',
    description: '대표 수치와 보조 지표 여러 개를 함께 표시',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 핵심 성과 지표' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 숫자로 보는 열매' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '지표 목록', leftLabel: '숫자', rightLabel: '항목 이름', leftPlaceholder: '예: 98%', rightPlaceholder: '예: 참여 만족도', addButtonLabel: '지표 추가' },
    ],
  },
  {
    id: 'chart',
    nameKo: '그래프 차트',
    category: 'diagram',
    description: '막대·선·원형 차트로 수치 변화를 한눈에 표현',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '차트 제목', placeholder: '예: 연도별 후원 참여 현황' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '단위 / 부제목', placeholder: '예: 단위: 가정 수' },
      { key: 'chart', bind: 'chart', kind: 'chart', label: '차트 종류 및 수치 입력' },
    ],
  },
  {
    id: 'process',
    nameKo: '단계별 흐름도',
    category: 'diagram',
    description: '1단계부터 순서대로 화살표로 이어지는 진행 과정',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 사역 진행 단계' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 준비부터 자립까지 4단계' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '단계 목록', leftLabel: '단계 이름', rightLabel: '설명', leftPlaceholder: '예: 1단계 만남', rightPlaceholder: '마을 방문 및 관계 형성', addButtonLabel: '단계 추가' },
    ],
  },
  {
    id: 'timeline',
    nameKo: '연혁 · 타임라인',
    category: 'diagram',
    description: '연도나 날짜 순서대로 주요 발자취 정리',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 사역 발자취' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 2023 – 2026 주요 일정' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '시기별 기록', leftLabel: '시기 (연/월)', rightLabel: '주요 사건', leftPlaceholder: '예: 2024년 3월', rightPlaceholder: '첫 예배 처소 개척', addButtonLabel: '일정 추가' },
    ],
  },
  {
    id: 'matrix',
    nameKo: '2×2 우선순위 표',
    category: 'diagram',
    description: '네 영역(사분면)으로 중요도나 전략을 분류',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '큰 제목', placeholder: '예: 우선순위 배치' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 긴급도와 중요도 기준' },
      { key: 'pairs', bind: 'pairItems', kind: 'pair-list', label: '4개 영역 (4개 권장)', leftLabel: '영역 제목', rightLabel: '세부 내용', leftPlaceholder: '예: 즉각 실행', rightPlaceholder: '긴급하고 중요한 핵심 과제', addButtonLabel: '영역 추가' },
    ],
  },

  // ── 사진 · 표 ───────────────────────────────────────────────────────────────
  {
    id: 'image-full',
    nameKo: '전면 큰 사진',
    category: 'media',
    description: '사진을 크게 채우고 하단에 제목과 한 줄 설명 표시',
    defaultAlign: 'left',
    fields: [
      { key: 'img', bind: 'images', kind: 'image-slot', label: '배경 전체 사진', maxImages: 1 },
      { key: 'title', bind: 'title', kind: 'text', label: '사진 제목', placeholder: '예: 아이들과 함께한 여름 성경학교' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '위치 / 날짜', placeholder: '예: 치앙라이 산족 마을 · 2026년 7월' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '짧은 설명 (선택)', rows: 2 },
    ],
  },
  {
    id: 'gallery',
    nameKo: '사진 갤러리',
    category: 'media',
    description: '여러 장의 현장 사진을 전시 도록처럼 깔끔하게 배치',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '갤러리 제목', placeholder: '예: 현장의 기쁜 순간들' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목', placeholder: '예: 상반기 주요 활동 사진' },
      { key: 'img', bind: 'images', kind: 'image-slot', label: '사진 모음 (여러 장 추가 가능)', maxImages: 6 },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '사진 설명 (선택)', rows: 2 },
    ],
  },
  {
    id: 'schedule-table',
    nameKo: '일정 · 내역 표',
    category: 'media',
    description: '날짜·담당·내용을 표 칸에 직접 입력하는 전용 양식',
    defaultAlign: 'left',
    fields: [
      { key: 'title', bind: 'title', kind: 'text', label: '표 제목', placeholder: '예: 하반기 주요 일정표' },
      { key: 'sub', bind: 'subtitle', kind: 'text', label: '부제목 / 안내', placeholder: '예: 변동 시 별도 공지합니다' },
      { key: 'table', bind: 'table', kind: 'table', label: '표 내용 직접 입력' },
      { key: 'body', bind: 'bodyParagraphs', kind: 'textarea', label: '하단 참고 메모 (선택)', rows: 2 },
    ],
  },
];

export function getLayoutSpec(layoutId?: string): StructuredLayoutSpec {
  const key = (layoutId || '').trim().toLowerCase();
  const aliasMap: Record<string, SlideType> = {
    'big-title-centered': 'cover',
    'split-image-text': 'visual-split',
    'image-split': 'visual-split',
    'quote-highlight': 'quote',
    'two-column-compare': 'two-column',
    '2-column': 'two-column',
    'feature-grid': 'lookbook',
    'text-focus': 'content-focus',
    reading: 'content-focus',
    'image-gallery': 'gallery',
    narrative: 'split',
    bullets: 'list',
    bullet: 'list',
    metrics: 'stats',
    metric: 'stats',
    stat: 'stats',
    statement: 'quote',
    manifesto: 'quote',
    specification: 'terminal',
    verse: 'scripture',
    bible: 'scripture',
    intercession: 'prayer',
    dispatch: 'field-report',
    finance: 'stewardship',
    budget: 'stewardship',
    funding: 'stewardship',
    story: 'testimony',
    commissioning: 'partnership',
    benediction: 'partnership',
  };
  const resolved = aliasMap[key] || key;
  return ALL_LAYOUT_SPECS.find((s) => s.id === resolved) || ALL_LAYOUT_SPECS[0];
}

/**
 * Synchronizes legacy rendering arrays (`content[]` & `items[]`) from the structured
 * MS Access JSON fields so all 30 layout renderers, thumbnails, PDF/HTML/PPTX exporters
 * work seamlessly with zero markdown parsing.
 */
export function syncSlideDerivedFields(slide: SlideData): SlideData {
  const spec = getLayoutSpec(slide.layoutPreset || slide.type);
  const nextContent: string[] = [];
  const nextItems: string[] = [];

  const bodyLines = (slide.bodyParagraphs ?? [])
    .map((p) => p.trim())
    .filter(Boolean);

  if (spec.id === 'quote' || spec.id === 'scripture' || spec.id === 'testimony') {
    const q = (slide.quoteText ?? '').trim();
    if (q) {
      nextContent.push(`> "${q.replace(/^["'“”]+|["'“”]+$/g, '')}"`);
    }
    const auth = (slide.quoteAuthor ?? '').trim();
    if (auth) {
      nextContent.push(`— ${auth}`);
    }
    nextContent.push(...bodyLines);
    nextItems.push(...(slide.items ?? []).filter((x) => x.trim()));
  } else if (
    spec.id === 'two-column' ||
    spec.id === 'three-column' ||
    spec.id === 'four-grid' ||
    spec.id === 'before-after' ||
    spec.id === 'partnership'
  ) {
    const cols = slide.columns ?? [];
    cols.forEach((col) => {
      if (col.title.trim()) {
        nextContent.push(`### ${col.title.trim()}`);
      }
      col.items
        .map((it) => it.trim())
        .filter(Boolean)
        .forEach((it) => {
          nextContent.push(`- ${it}`);
        });
    });
    if (bodyLines.length > 0 && cols.length === 0) {
      nextContent.push(...bodyLines);
    }
  } else if (
    spec.id === 'prayer' ||
    spec.id === 'stats' ||
    spec.id === 'kpi-triple' ||
    spec.id === 'stewardship' ||
    spec.id === 'process' ||
    spec.id === 'timeline' ||
    spec.id === 'matrix' ||
    spec.id === 'lookbook' ||
    spec.id === 'terminal' ||
    spec.id === 'faq-qa'
  ) {
    const pairs = slide.pairItems ?? [];
    pairs.forEach((p) => {
      const l = p.left.trim();
      const r = p.right.trim();
      if (l && r) nextItems.push(`${l} : ${r}`);
      else if (l) nextItems.push(l);
      else if (r) nextItems.push(r);
    });
    nextContent.push(...bodyLines);
  } else {
    nextContent.push(...bodyLines);
    nextItems.push(...(slide.items ?? []).filter((x) => x.trim()));
  }

  // Keep subtitle synced for field-report metaLine if subtitle is empty
  const resolvedSubtitle =
    spec.id === 'field-report'
      ? (slide.metaLine ?? slide.subtitle ?? '')
      : (slide.subtitle ?? '');

  return {
    ...slide,
    type: spec.id,
    layoutPreset: spec.id,
    subtitle: resolvedSubtitle,
    content: nextContent,
    items: nextItems,
    rawText: slide.rawText || '',
  };
}

/**
 * Hydrates structured JSON fields (`quoteText`, `quoteAuthor`, `bodyParagraphs`, `pairItems`,
 * `columns`, `metaLine`, `bigStat*`, `profile*`) from a legacy parsed `SlideData`.
 */
export function hydrateStructuredFields(slide: SlideData): SlideData {
  const spec = getLayoutSpec(slide.layoutPreset || slide.type);
  const contentLines = slide.content || [];
  const itemLines = slide.items || [];

  // Extract quotes & citations
  let quoteText = slide.quoteText ?? '';
  let quoteAuthor = slide.quoteAuthor ?? '';
  const bodyParagraphs: string[] = slide.bodyParagraphs ? [...slide.bodyParagraphs] : [];
  const extractedColumns: Array<{ title: string; items: string[] }> = [];
  let activeCol: { title: string; items: string[] } | null = null;

  if (!slide.quoteText && !slide.bodyParagraphs && !slide.columns) {
    for (const raw of contentLines) {
      const line = raw.trim();
      if (!line || /^!\[[^\]]*\]\([^)]+\)$/.test(line)) continue;
      if (line.startsWith('> ')) {
        const cleaned = line.replace(/^>\s*/, '').replace(/^["'“”]+|["'“”]+$/g, '');
        quoteText = quoteText ? `${quoteText}\n${cleaned}` : cleaned;
      } else if (/^[—\-–]\s+/.test(line) && !quoteAuthor && (spec.id === 'quote' || spec.id === 'scripture')) {
        quoteAuthor = line.replace(/^[—\-–]\s+/, '').trim();
      } else if (line.startsWith('### ')) {
        if (activeCol) extractedColumns.push(activeCol);
        activeCol = { title: line.replace(/^###\s+/, '').trim(), items: [] };
      } else if (activeCol) {
        activeCol.items.push(line.replace(/^[-*]\s+/, '').trim());
      } else if (!line.startsWith('- ')) {
        bodyParagraphs.push(line);
      }
    }
    if (activeCol) extractedColumns.push(activeCol);
  }

  // Extract pairItems
  const pairItems =
    slide.pairItems ??
    itemLines
      .filter((it) => it.trim() && !/^!\[[^\]]*\]\([^)]+\)$/.test(it.trim()))
      .map((it) => {
        const colonIdx = it.indexOf(':');
        const dashIdx = it.indexOf('—');
        if (colonIdx > 0 && (dashIdx === -1 || colonIdx < dashIdx)) {
          return {
            left: it.slice(0, colonIdx).trim(),
            right: it.slice(colonIdx + 1).trim(),
          };
        }
        if (dashIdx > 0) {
          return {
            left: it.slice(0, dashIdx).trim(),
            right: it.slice(dashIdx + 1).trim(),
          };
        }
        return { left: it.trim(), right: '' };
      });

  // Extract columns if needed by schema
  const colSpec = spec.fields.find((f) => f.kind === 'columns');
  let columns = slide.columns ?? (extractedColumns.length > 0 ? extractedColumns : undefined);
  if (colSpec && (!columns || columns.length === 0)) {
    const count = colSpec.columnCount || 2;
    const defaults = colSpec.columnDefaultTitles || [];
    columns = Array.from({ length: count }, (_, idx) => ({
      title: defaults[idx] || `구역 ${idx + 1}`,
      items: itemLines[idx] ? [itemLines[idx]] : [],
    }));
  } else if (colSpec && columns && colSpec.columnCount && columns.length < colSpec.columnCount) {
    const defaults = colSpec.columnDefaultTitles || [];
    const nextCols = [...columns];
    while (nextCols.length < colSpec.columnCount) {
      const idx = nextCols.length;
      nextCols.push({
        title: defaults[idx] || `구역 ${idx + 1}`,
        items: [],
      });
    }
    columns = nextCols;
  }

  return {
    ...slide,
    type: spec.id,
    layoutPreset: spec.id,
    quoteText,
    quoteAuthor,
    metaLine: slide.metaLine ?? (spec.id === 'field-report' ? slide.subtitle ?? '' : ''),
    bodyParagraphs,
    items: itemLines.filter((it) => it.trim() && !/^!\[[^\]]*\]\([^)]+\)$/.test(it.trim())),
    pairItems,
    columns,
    bigStatValue: slide.bigStatValue ?? '',
    bigStatUnit: slide.bigStatUnit ?? '',
    bigStatLabel: slide.bigStatLabel ?? '',
    bigStatNote: slide.bigStatNote ?? '',
    profileRole: slide.profileRole ?? '',
    profileContact: slide.profileContact ?? '',
  };
}

/**
 * Creates a clean starter slide for a given layout ID with helpful Korean placeholder data.
 */
export function createSlideForLayout(layoutId: SlideType, id: number): SlideData {
  const spec = getLayoutSpec(layoutId);
  const base: SlideData = {
    id,
    type: spec.id,
    layoutPreset: spec.id,
    align: spec.defaultAlign || 'left',
    title: '새 슬라이드 제목',
    subtitle: '부제목을 입력하세요',
    category: '',
    metaLine: '',
    quoteText: '',
    quoteAuthor: '',
    bodyParagraphs: [],
    items: [],
    pairItems: [],
    columns: [],
    content: [],
    rawText: '',
    images: [],
    canvasObjects: [],
  };

  switch (spec.id) {
    case 'cover':
      base.category = '선교 사역 보고';
      base.title = '2026 사역 보고서';
      base.subtitle = '함께 기도하고 동역해 주신 분들께 감사드립니다';
      base.items = ['작성자: 홍길동 선교사'];
      break;
    case 'section-divider':
      base.category = '제 1 장';
      base.title = '상반기 주요 사역';
      base.subtitle = '현장에서 하나님께서 이루신 열매를 나눕니다';
      break;
    case 'scripture':
      base.title = '주제 말씀';
      base.subtitle = '마태복음 28:19–20';
      base.quoteText = '그러므로 너희는 가서 모든 민족을 제자로 삼아 아버지와 아들과 성령의 이름으로 세례를 베풀고';
      base.quoteAuthor = '마태복음 28:19 (개역개정)';
      break;
    case 'prayer':
      base.title = '함께 드리는 중보기도';
      base.subtitle = '현장 사역을 위한 기도 제목';
      base.pairItems = [
        { left: '현지 리더십', right: '지혜와 성실함으로 공동체를 섬기도록' },
        { left: '건강과 안전', right: '모든 사역팀과 가정의 평안을 위하여' },
      ];
      break;
    case 'field-report':
      base.title = '현장 사역 보고';
      base.metaLine = '지역: 치앙마이 · 기간: 2026 상반기';
      base.bodyParagraphs = ['현장 사역 소식을 이곳에 입력하세요.'];
      base.items = ['핵심 성과 1', '핵심 성과 2'];
      break;
    case 'stewardship':
      base.title = '재정 · 후원 결산';
      base.subtitle = '총 집행액 ₩48,000,000';
      base.pairItems = [
        { left: '장학 · 교육 지원', right: '45% · ₩21,600,000' },
        { left: '현장 운영', right: '35% · ₩16,800,000' },
        { left: '긴급 · 예비비', right: '20% · ₩9,600,000' },
      ];
      break;
    case 'testimony':
      base.title = '현장의 고백';
      base.subtitle = '현지 성도 간증';
      base.quoteText = '작은 사랑의 나눔이 우리 마을을 바꾸었습니다.';
      base.bodyParagraphs = ['간증 이야기를 편안하게 입력하세요.'];
      break;
    case 'partnership':
      base.title = '감사와 동역 안내';
      base.subtitle = '기도와 후원으로 함께해 주셔서 감사합니다';
      base.columns = [
        { title: '기도 동역', items: ['매월 기도편지 받아보기'] },
        { title: '후원 안내', items: ['정기 · 일시 후원 문의'] },
        { title: '연락 · 소식', items: ['이메일: mission@example.org'] },
      ];
      break;
    case 'big-number':
      base.title = '올해 함께 세운 열매';
      base.bigStatValue = '124';
      base.bigStatUnit = '명';
      base.bigStatLabel = '장학 지원을 받은 마을 어린이';
      base.bigStatNote = '전년 대비 24명 증가';
      break;
    case 'kpi-triple':
      base.title = '한눈에 보는 사역 지표';
      base.subtitle = '2026 상반기 누적 현황';
      base.pairItems = [
        { left: '14곳', right: '협력 현지 교회' },
        { left: '124명', right: '장학생 후원' },
        { left: '3개', right: '마을 도서관 개관' },
      ];
      break;
    case 'stats':
      base.title = '핵심 성과 지표';
      base.subtitle = '숫자로 정리한 사역 요약';
      base.pairItems = [
        { left: '98%', right: '현장 만족도' },
        { left: '120명', right: '참여 인원' },
        { left: '14개', right: '협력 교회' },
      ];
      break;
    case 'two-column':
      base.title = '현황 및 향후 계획';
      base.subtitle = '상반기 정리와 하반기 방향';
      base.columns = [
        { title: '현황 및 과제', items: ['핵심 내용 1', '핵심 내용 2'] },
        { title: '실행 계획', items: ['계획 항목 1', '계획 항목 2'] },
      ];
      break;
    case 'before-after':
      base.title = '사역 전 · 후 변화';
      base.subtitle = '지난 1년간의 열매';
      base.columns = [
        { title: '이전 (Before)', items: ['어려웠던 상황 입력'] },
        { title: '이후 (After)', items: ['변화된 모습 입력'] },
      ];
      break;
    case 'three-column':
      base.title = '3대 핵심 사역';
      base.subtitle = '올해 중점 추진 영역';
      base.columns = [
        { title: '예배 · 양육', items: ['주일 예배 및 제자훈련'] },
        { title: '교육 · 장학', items: ['방과후 학교 운영'] },
        { title: '지역 섬김', items: ['마을 의료 봉사'] },
      ];
      break;
    case 'four-grid':
      base.title = '4대 사역 요약';
      base.subtitle = '영역별 핵심 내용';
      base.columns = [
        { title: '예배 공동체', items: ['지역 가정 모임 확대'] },
        { title: '다음 세대', items: ['어린이 성경학교 운영'] },
        { title: '자립 지원', items: ['현지 소농 협력 사업'] },
        { title: '리더십 훈련', items: ['현지 사역자 세미나'] },
      ];
      break;
    case 'faq-qa':
      base.title = '자주 묻는 질문';
      base.subtitle = '후원 및 방문 안내';
      base.pairItems = [
        { left: '단기 선교팀 방문은 언제 가능한가요?', right: '매년 1월과 8월에 사전 조율 후 가능합니다.' },
        { left: '기도편지는 어떻게 받을 수 있나요?', right: '이메일이나 카카오톡으로 매월 초 보내드립니다.' },
      ];
      break;
    case 'profile-team':
      base.title = '홍길동 선교사';
      base.profileRole = '태국 치앙마이 · 교회 개척 및 교육 사역';
      base.bodyParagraphs = ['현지 이웃과 더불어 살아가며 복음의 씨앗을 심고 있습니다.'];
      base.profileContact = 'mission@example.org';
      base.items = ['2018년 파송', '현지 마을 학교 설립'];
      break;
    case 'process':
      base.title = '사역 진행 단계';
      base.subtitle = '준비에서 자립까지';
      base.pairItems = [
        { left: '1단계 준비', right: '마을 조사 및 기도' },
        { left: '2단계 시작', right: '관계 형성 및 모임' },
        { left: '3단계 성장', right: '현지 리더 세우기' },
        { left: '4단계 자립', right: '현지 교회 이양' },
      ];
      break;
    case 'timeline':
      base.title = '사역 발자취';
      base.subtitle = '주요 연혁';
      base.pairItems = [
        { left: '2024년 3월', right: '사역지 첫 정착' },
        { left: '2025년 5월', right: '어린이 도서관 개관' },
        { left: '2026년 6월', right: '현지 리더 3명 임명' },
      ];
      break;
    case 'matrix':
      base.title = '우선순위 정리';
      base.subtitle = '중요도와 시급성 기준';
      base.pairItems = [
        { left: '즉시 실행', right: '긴급하고 중요한 사역' },
        { left: '장기 육성', right: '꾸준히 키울 리더십' },
        { left: '체계 정리', right: '재정 및 행정 표준화' },
        { left: '점검 보류', right: '여건 확인 후 추진' },
      ];
      break;
    case 'lookbook':
      base.title = '핵심 사역 기둥';
      base.subtitle = '3가지 중점 가치';
      base.pairItems = [
        { left: '말씀 중심', right: '성경을 기초로 공동체를 세웁니다' },
        { left: '동역 존중', right: '현지 교회와 함께 걸어갑니다' },
        { left: '투명한 보고', right: '모든 재정과 소식을 정직히 나눕니다' },
      ];
      break;
    case 'schedule-table':
      base.title = '하반기 주요 일정표';
      base.subtitle = '일정은 현지 사정에 따라 변경될 수 있습니다';
      base.table = {
        headers: ['날짜', '사역 내용', '장소 / 담당'],
        rows: [
          ['7월 12일', '여름 성경학교', '치앙마이 센터'],
          ['9월 05일', '현지 리더 수련회', '북부 기도원'],
          ['12월 20일', '성탄 감사 예배', '마을 예배당'],
        ],
      };
      break;
    case 'chart':
      base.title = '연도별 사역 현황';
      base.subtitle = '단위: 참여 인원 (명)';
      base.chart = {
        type: 'bar',
        dataPoints: [
          { label: '2023', value: 45 },
          { label: '2024', value: 78 },
          { label: '2025', value: 112 },
          { label: '2026', value: 148 },
        ],
      };
      base.chartType = 'bar';
      break;
    case 'image-full':
      base.title = '현장의 기쁜 하루';
      base.subtitle = '치앙마이 · 2026년 6월';
      base.bodyParagraphs = ['하단 [내 사진] 버튼을 눌러 큰 사진을 넣어보세요.'];
      break;
    case 'gallery':
      base.title = '사역 사진 모음';
      base.subtitle = '상반기 활동 기록';
      base.bodyParagraphs = ['하단 [내 사진] 버튼으로 여러 장의 사진을 추가할 수 있습니다.'];
      break;
    default:
      base.title = '새 슬라이드 제목';
      base.subtitle = '부제목을 입력하세요';
      base.bodyParagraphs = ['내용을 이곳에 입력하세요.'];
      base.items = ['첫 번째 핵심 항목', '두 번째 핵심 항목'];
      break;
  }

  return syncSlideDerivedFields(base);
}

/**
 * Lossless JSON-to-JSON layout conversion: preserves title, subtitle, quotes,
 * paragraphs, items, pairItems, columns, images, tables, charts, speakerNotes,
 * background, and canvas objects when switching between any of the 30 layouts.
 */
export function convertSlideToLayout(slide: SlideData, targetLayoutId: string): SlideData {
  const hydrated = hydrateStructuredFields(slide);
  const spec = getLayoutSpec(targetLayoutId);

  let nextQuoteText = hydrated.quoteText || '';
  let nextBody = [...(hydrated.bodyParagraphs || [])];
  let nextItems = [...(hydrated.items || [])];
  let nextPairItems = [...(hydrated.pairItems || [])];
  let nextColumns = hydrated.columns ? hydrated.columns.map((c) => ({ ...c, items: [...c.items] })) : [];

  // If moving TO a quote/scripture/testimony layout and quoteText is empty, promote first paragraph or item
  if ((spec.id === 'quote' || spec.id === 'scripture' || spec.id === 'testimony') && !nextQuoteText.trim()) {
    if (nextBody.length > 0) {
      nextQuoteText = nextBody[0];
      nextBody = nextBody.slice(1);
    } else if (nextItems.length > 0) {
      nextQuoteText = nextItems[0];
      nextItems = nextItems.slice(1);
    }
  }

  // If moving TO a pair-list layout and pairItems is empty, convert items or columns
  const needsPairs = spec.fields.some((f) => f.kind === 'pair-list');
  if (needsPairs && nextPairItems.length === 0) {
    if (nextItems.length > 0) {
      nextPairItems = nextItems.map((it) => {
        const idx = it.indexOf(':');
        return idx > 0
          ? { left: it.slice(0, idx).trim(), right: it.slice(idx + 1).trim() }
          : { left: it.trim(), right: '' };
      });
    } else if (nextColumns.length > 0) {
      nextPairItems = nextColumns.map((col) => ({
        left: col.title,
        right: col.items.join(', '),
      }));
    } else if (nextBody.length > 0) {
      nextPairItems = nextBody.map((b, i) => ({ left: `항목 ${i + 1}`, right: b }));
    }
  }

  // If moving TO a columns layout, ensure columnCount slots exist & preserve existing entries
  const colSpec = spec.fields.find((f) => f.kind === 'columns');
  if (colSpec) {
    const count = colSpec.columnCount || 2;
    const defaults = colSpec.columnDefaultTitles || [];
    if (nextColumns.length === 0) {
      const pool = [
        ...nextItems,
        ...nextPairItems.map((p) => (p.right ? `${p.left} : ${p.right}` : p.left)),
      ].filter(Boolean);
      const chunkSize = Math.max(1, Math.ceil(pool.length / count));
      nextColumns = Array.from({ length: count }, (_, idx) => ({
        title: defaults[idx] || `구역 ${idx + 1}`,
        items: pool.slice(idx * chunkSize, (idx + 1) * chunkSize),
      }));
    } else {
      while (nextColumns.length < count) {
        const idx = nextColumns.length;
        nextColumns.push({ title: defaults[idx] || `구역 ${idx + 1}`, items: [] });
      }
    }
  }

  // If moving TO a plain list layout and items is empty, fold pairItems / columns back into items
  const needsList = spec.fields.some((f) => f.kind === 'list');
  if (needsList && nextItems.length === 0) {
    if (nextPairItems.length > 0) {
      nextItems = nextPairItems.map((p) => (p.right ? `${p.left} : ${p.right}` : p.left)).filter(Boolean);
    } else if (nextColumns.length > 0) {
      nextItems = nextColumns.flatMap((c) => c.items).filter(Boolean);
    }
  }

  // Ensure table exists if switching to schedule-table
  const nextTable =
    spec.id === 'schedule-table' && !hydrated.table
      ? {
          headers: ['구분', '내용', '비고'],
          rows: [
            ['항목 1', '', ''],
            ['항목 2', '', ''],
          ],
        }
      : hydrated.table;

  // Ensure chart exists if switching to chart
  const nextChart =
    spec.id === 'chart' && !hydrated.chart
      ? {
          type: 'bar' as const,
          dataPoints:
            nextPairItems.length >= 2
              ? nextPairItems.map((p) => ({
                  label: p.left || '항목',
                  value: parseFloat((p.right || '0').replace(/[^\d.-]/g, '')) || 10,
                }))
              : [
                  { label: '항목 1', value: 40 },
                  { label: '항목 2', value: 75 },
                  { label: '항목 3', value: 60 },
                ],
        }
      : hydrated.chart;

  // Ensure big number defaults when switching to big-number
  const nextBigVal = hydrated.bigStatValue || (spec.id === 'big-number' ? '100' : '');
  const nextBigUnit = hydrated.bigStatUnit || (spec.id === 'big-number' ? '%' : '');
  const nextBigLabel =
    hydrated.bigStatLabel || (spec.id === 'big-number' ? hydrated.subtitle || '핵심 지표 설명' : '');

  const updated: SlideData = {
    ...hydrated,
    type: spec.id,
    layoutPreset: spec.id,
    align: hydrated.align || spec.defaultAlign || 'left',
    quoteText: nextQuoteText,
    bodyParagraphs: nextBody,
    items: nextItems,
    pairItems: nextPairItems,
    columns: nextColumns,
    table: nextTable,
    chart: nextChart,
    chartType: nextChart?.type || hydrated.chartType,
    bigStatValue: nextBigVal,
    bigStatUnit: nextBigUnit,
    bigStatLabel: nextBigLabel,
  };

  return syncSlideDerivedFields(updated);
}
