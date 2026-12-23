export type LegalTabKey = 'privacy' | 'terms' | 'licenses' | 'community' | 'cookies';

export interface OrganizationInfo {
  brandName: string;
  tagline: string;
  description: string;
  legalLine: string;
  nameKo: string;
  supportUnit: string;
  registrationNumber: string;
  websiteDisplay: string;
  websiteUrl: string;
  email: string;
  kakaoId: string;
  movementName: string;
  movementUrl: string;
}

export interface RelatedSiteItem {
  name: string;
  href: string;
  host: string;
}

export interface LegalClause {
  code: string;
  title: string;
  body: string;
  meta?: string;
}

export interface LegalNoticeSlide {
  key: LegalTabKey;
  index: string;
  label: string;
  headline: string;
  badge: string;
  summary: string;
  clauses: LegalClause[];
}

export const ORGANIZATION_INFO: OrganizationInfo = {
  brandName: 'K-WAVE MISSION',
  tagline: 'Since 2011, Connecting South Korea and Indonesia',
  description:
    '한국학 기반 고등교육선교 전문가 그룹. 대한민국의 경제발전과 교회부흥의 경험을 교육을 통해 세계선교의 자원으로 연결합니다.',
  legalLine: '케이웨이브 미션 · 고유번호 106-82-76139',
  nameKo: '케이웨이브 미션',
  supportUnit: '케이웨이브 미션 선교지원실',
  registrationNumber: '106-82-76139',
  websiteDisplay: 'kwavemission.org',
  websiteUrl: 'https://kwavemission.org',
  email: 'admin@kwavemission.org',
  kakaoId: 'kwavemission',
  movementName: 'Net-to-Dot Movement Member',
  movementUrl: 'https://nettodot.org',
};

export const RELATED_SITES: RelatedSiteItem[] = [
  {
    name: '비전트립 플랫폼',
    href: 'https://visiontrip.kwavemission.org',
    host: 'visiontrip.kwavemission.org',
  },
  {
    name: '디지털 명함',
    href: 'https://eerum.goguma.app',
    host: 'eerum.goguma.app',
  },
  {
    name: 'AI Podium',
    href: 'https://aipodium.net',
    host: 'aipodium.net',
  },
  {
    name: 'AI 앱 기획',
    href: 'https://goguma.app',
    host: 'goguma.app',
  },
  {
    name: 'AI 슬라이드',
    href: 'https://vibeslide.goguma.app',
    host: 'vibeslide.goguma.app',
  },
  {
    name: 'AI 자산관리',
    href: 'https://vibevault.goguma.app',
    host: 'vibevault.goguma.app',
  },
  {
    name: 'AI 일정관리',
    href: 'https://vibecalendar.goguma.app',
    host: 'vibecalendar.goguma.app',
  },
];

export const LEGAL_NOTICE_SLIDES: LegalNoticeSlide[] = [
  {
    key: 'privacy',
    index: '01',
    label: '개인정보처리방침',
    headline: '개인정보 수집 없음 (Zero Collection)',
    badge: 'No Server Storage',
    summary:
      'Report M은 별도의 회원 가입 서버나 중앙 데이터베이스를 운영하지 않으며, 성명·이메일·전화번호·IP 주소·작성 원고 등 어떠한 개인정보도 수집, 저장, 전송 또는 제3자에게 제공하지 않습니다.',
    clauses: [
      {
        code: '01',
        title: '브라우저 로컬 완결형 보관',
        body: '사용자가 입력한 설교문, 사역 보고서, 로컬 계정 별칭 및 테마 설정은 오직 현재 기기의 브라우저 저장소(localStorage) 내부에만 머무릅니다.',
      },
      {
        code: '02',
        title: '원격 분석·외부 전송 없음',
        body: '사용자 행동을 추적하는 텔레메트리, 광고 트래커, 외부 서버 자동 전송 코드가 일절 포함되지 않은 오프라인 호환 웹 애플리케이션입니다.',
      },
      {
        code: '03',
        title: '기기 내 Web Crypto 보안',
        body: '선택형 4자리 PIN 잠금(SHA-256)과 배포용 단일 HTML 비밀번호 잠금(AES-256-GCM)은 외부 서버 없이 브라우저 내장 암호화 API로만 처리됩니다.',
      },
      {
        code: '04',
        title: '개인정보 보호 문의처',
        body: '운영 단체: 케이웨이브 미션(고유번호 106-82-76139) · 문의: admin@kwavemission.org',
      },
    ],
  },
  {
    key: 'terms',
    index: '02',
    label: '이용약관',
    headline: '무상 제공 및 로컬 우선 이용약관',
    badge: 'AS-IS · Free to Use',
    summary:
      'Report M은 케이웨이브 미션 선교지원실이 선교사·목회자·강연자를 위해 무상으로 제공하는 로컬 우선 프레젠테이션 도구입니다. 회원가입이나 개인정보 제공 없이 즉시 이용할 수 있습니다.',
    clauses: [
      {
        code: '01',
        title: '저작물의 권리 및 소유권',
        body: '사용자가 Report M을 통해 작성·편집·내보낸 모든 설교문, 사역 보고, 이미지 및 단일 HTML 파일의 저작권과 소유권은 전적으로 사용자 본인에게 있습니다.',
      },
      {
        code: '02',
        title: '로컬 데이터 보관 및 백업 의무',
        body: '모든 편집 데이터는 브라우저 내부에만 저장되므로, 브라우저 캐시 삭제·초기화 또는 시크릿 창 종료 시 원고가 사라질 수 있습니다. 중요한 보고서는 .md 또는 단일 HTML 파일로 수시 백업해 주시기 바랍니다.',
      },
      {
        code: '03',
        title: '보증의 제한 및 운영 주체',
        body: '본 소프트웨어는 MIT 라이선스 조건에 따라 “있는 그대로(AS-IS)” 제공되며, 기기 장애나 사용자 부주의로 인한 데이터 손실에 대해서는 법적 책임을 부담하지 않습니다. (케이웨이브 미션 · 고유번호 106-82-76139)',
      },
    ],
  },
  {
    key: 'licenses',
    index: '03',
    label: '오픈소스 라이선스',
    headline: 'Report M MIT 라이선스 및 사용 오픈소스',
    badge: 'MIT License',
    summary:
      'Copyright (c) K-Wave Mission Support Team (케이웨이브 미션 선교지원실). 저작권 표시 및 본 허가 고지를 포함하는 조건으로, 사역 및 비영리·상업적 목적을 불문하고 누구나 자유롭게 사용, 복제, 수정 및 배포할 수 있습니다.',
    clauses: [
      {
        code: '01',
        title: 'React, React DOM & Vite',
        meta: 'MIT License',
        body: '선언형 UI 렌더링과 빠른 오프라인 정적 번들링을 위한 핵심 프레임워크입니다.',
      },
      {
        code: '02',
        title: 'Tailwind CSS, TipTap, Motion & Lucide Icons',
        meta: 'MIT / ISC License',
        body: '에디토리얼 타이포그래피, 리치 텍스트 편집, 부드러운 모션 및 미니멀 아이콘 세트입니다.',
      },
      {
        code: '03',
        title: 'jsPDF, html2canvas & JSZip',
        meta: 'MIT License',
        body: '외부 서버 업로드 없이 브라우저 내에서 16:9 와이드 PDF 문서와 PNG 압축 파일을 생성합니다.',
      },
      {
        code: '04',
        title: 'Pretendard, Plus Jakarta Sans, IBM Plex Sans KR, Noto Sans KR & JetBrains Mono',
        meta: 'SIL OFL 1.1 / Apache 2.0',
        body: '오프라인 환경에서도 즉시 조판되도록 로컬 번들에 포함된 오픈소스 서체입니다.',
      },
    ],
  },
  {
    key: 'community',
    index: '04',
    label: '커뮤니티 이용 규약',
    headline: '공동체 공유 및 선교 현장 보안 원칙',
    badge: 'Safety First',
    summary:
      'Report M으로 제작된 웹 링크(kwavemission.org) 및 발표 자료를 교회·선교 공동체와 나눌 때 다음 기본 원칙을 함께 지켜주시기 바랍니다.',
    clauses: [
      {
        code: '01',
        title: '상호 존중과 진실성',
        body: '타인에 대한 비방, 혐오 표현, 허위 사실 유포 또는 후원자를 기만하는 목적의 보고서 생성 및 공유를 금지합니다.',
      },
      {
        code: '02',
        title: '선교 현장 안전 및 초상권 보호',
        body: '보안이 요구되는 선교지 소식을 공유할 때는 내보내기 화면의 ‘선교 보안 용어 마스킹’, ‘사진 EXIF 위치정보 제거’, ‘AES-256-GCM 열람 비밀번호’ 기능을 적극 활용해 주세요.',
      },
      {
        code: '03',
        title: '공동체 문의 및 협력 채널',
        body: '케이웨이브 미션 선교지원실 · 이메일: admin@kwavemission.org · 웹사이트: kwavemission.org · 카카오톡: kwavemission',
      },
    ],
  },
  {
    key: 'cookies',
    index: '05',
    label: '쿠키 정책',
    headline: '쿠키를 사용하지 않습니다 (No Cookies)',
    badge: '0 HTTP Cookies',
    summary:
      'Report M은 방문자 추적, 맞춤형 광고, 외부 통계 분석 또는 서버 세션 유지를 위한 어떠한 HTTP 쿠키(document.cookie 및 제3자 쿠키 포함)도 생성·읽기·전송하지 않습니다.',
    clauses: [
      {
        code: '01',
        title: 'HTTP 쿠키: 0개 사용',
        body: '브라우저 쿠키 동의 배너가 필요 없는 완전 무쿠키(Cookie-free) 구조이며, 네트워크 요청 시 어떠한 식별 쿠키도 첨부되지 않습니다.',
      },
      {
        code: '02',
        title: '로컬 저장소(localStorage)와의 구분',
        body: '테마 설정(봄·여름·가을·겨울·흑백), 슬라이드 초안, 로컬 계정 별칭 및 선택형 PIN 해시만 기기 내부 저장소에 보관되며, 서버로 전송되지 않고 브라우저 설정에서 언제든 삭제할 수 있습니다.',
      },
    ],
  },
];

export const LEGAL_MENU_ITEMS: { tab: LegalTabKey; label: string }[] =
  LEGAL_NOTICE_SLIDES.map((slide) => ({ tab: slide.key, label: slide.label }));
