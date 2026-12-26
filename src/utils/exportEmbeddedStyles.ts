// 빌트인 임베디드 완성형 글로벌 CSS 템플릿
export function getEmbeddedStyles(): string {
  return `
    /* 제로 베이스 여백 */
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #0f1115;
      font-size: 16px;
      transition: background-color 0.5s ease;
    }

    /* 테마별 색상셋 설정 */
    /* Studio 5-Theme Editorial Editions */
    body.theme-studio-bw {
      background-color: #F4F4F4;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", ui-sans-serif, system-ui, sans-serif;
      color: #0A0A0A;
    }
    body.theme-studio-bw .presentation-stage { background: #F4F4F4; }
    body.theme-studio-bw .slide-interior {
      background-color: #FFFFFF;
      border-radius: 2px;
      border: 1px solid rgba(10, 10, 10, 0.1);
      box-shadow: 0 22px 48px rgba(10, 10, 10, 0.1);
    }
    body.theme-studio-bw .church-accent-line { background: #0A0A0A; }
    body.theme-studio-bw .cover-title { color: #0A0A0A; }
    body.theme-studio-bw .verse-num,
    body.theme-studio-bw .bible-badge,
    body.theme-studio-bw .stat-number,
    body.theme-studio-bw .list-bullet { color: #0A0A0A; }

    body.theme-studio-spring {
      background-color: #E8EFE6;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #14221A;
    }
    body.theme-studio-spring .presentation-stage { background: #E8EFE6; }
    body.theme-studio-spring .slide-interior {
      background-color: #F2F7F0;
      border-radius: 2px;
      border: 1px solid rgba(20, 34, 26, 0.1);
      box-shadow: 0 22px 48px rgba(20, 34, 26, 0.1);
    }
    body.theme-studio-spring .church-accent-line { background: #3B6B4C; }
    body.theme-studio-spring .cover-title { color: #14221A; }
    body.theme-studio-spring .verse-num,
    body.theme-studio-spring .bible-badge,
    body.theme-studio-spring .stat-number,
    body.theme-studio-spring .list-bullet { color: #3B6B4C; }

    body.theme-studio-summer {
      background-color: #E2ECF7;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #0E1B2A;
    }
    body.theme-studio-summer .presentation-stage { background: #E2ECF7; }
    body.theme-studio-summer .slide-interior {
      background-color: #EDF4FB;
      border-radius: 2px;
      border: 1px solid rgba(14, 27, 42, 0.1);
      box-shadow: 0 22px 48px rgba(14, 27, 42, 0.1);
    }
    body.theme-studio-summer .church-accent-line { background: #1C5F8C; }
    body.theme-studio-summer .cover-title { color: #0E1B2A; }
    body.theme-studio-summer .verse-num,
    body.theme-studio-summer .bible-badge,
    body.theme-studio-summer .stat-number,
    body.theme-studio-summer .list-bullet { color: #1C5F8C; }

    body.theme-studio-autumn {
      background-color: #EFE4D6;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #221914;
    }
    body.theme-studio-autumn .presentation-stage { background: #EFE4D6; }
    body.theme-studio-autumn .slide-interior {
      background-color: #F7EFE4;
      border-radius: 2px;
      border: 1px solid rgba(34, 25, 20, 0.11);
      box-shadow: 0 22px 48px rgba(34, 25, 20, 0.12);
    }
    body.theme-studio-autumn .church-accent-line { background: #9E472A; }
    body.theme-studio-autumn .cover-title { color: #221914; }
    body.theme-studio-autumn .verse-num,
    body.theme-studio-autumn .bible-badge,
    body.theme-studio-autumn .stat-number,
    body.theme-studio-autumn .list-bullet { color: #9E472A; }

    body.theme-studio-winter {
      background-color: #E3EAF2;
      font-family: "Pretendard", "Plus Jakarta Sans", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif;
      color: #111C28;
    }
    body.theme-studio-winter .presentation-stage { background: #E3EAF2; }
    body.theme-studio-winter .slide-interior {
      background-color: #EDF2F8;
      border-radius: 2px;
      border: 1px solid rgba(17, 28, 40, 0.1);
      box-shadow: 0 22px 48px rgba(17, 28, 40, 0.1);
    }
    body.theme-studio-winter .church-accent-line { background: #1D5D8E; }
    body.theme-studio-winter .cover-title { color: #111C28; }
    body.theme-studio-winter .verse-num,
    body.theme-studio-winter .bible-badge,
    body.theme-studio-winter .stat-number,
    body.theme-studio-winter .list-bullet { color: #1D5D8E; }

    /* 0-A. 세종 에디토리얼 화이트 (Sejong Flagship) */
    body.theme-sejong-editorial {
      background-color: #F4F3EE;
      font-family: "Pretendard", "Cormorant Garamond", "Noto Serif KR", ui-sans-serif, system-ui, sans-serif;
      color: #111111;
    }
    body.theme-sejong-editorial .presentation-stage {
      background: #F4F3EE;
    }
    body.theme-sejong-editorial .slide-interior {
      background-color: #FFFFFF;
      border-radius: 2px;
      border: 1px solid rgba(17, 17, 17, 0.14);
      box-shadow: 0 24px 60px rgba(17, 17, 17, 0.1);
    }
    body.theme-sejong-editorial .church-accent-line {
      background: #B81D24;
    }
    body.theme-sejong-editorial .cover-title {
      color: #111111;
    }
    body.theme-sejong-editorial .verse-num,
    body.theme-sejong-editorial .bible-badge,
    body.theme-sejong-editorial .stat-number,
    body.theme-sejong-editorial .list-bullet {
      color: #B81D24;
    }

    /* 0-B. 세종 모노크롬 다크 */
    body.theme-calm-monochrome {
      background-color: #0A0A0B;
      font-family: "Pretendard", "Cormorant Garamond", "Noto Serif KR", ui-sans-serif, system-ui, sans-serif;
      color: #F2EFE9;
    }
    body.theme-calm-monochrome .presentation-stage {
      background: #0A0A0B;
    }
    body.theme-calm-monochrome .slide-interior {
      background-color: #0C0C0E;
      border-radius: 2px;
      border: 1px solid rgba(242, 239, 233, 0.14);
      box-shadow: 0 40px 100px rgba(0, 0, 0, 0.72);
    }
    body.theme-calm-monochrome .church-accent-line {
      background: #DFD6C7;
    }
    body.theme-calm-monochrome .cover-title {
      color: #F2EFE9;
    }
    body.theme-calm-monochrome .verse-num,
    body.theme-calm-monochrome .bible-badge,
    body.theme-calm-monochrome .stat-number,
    body.theme-calm-monochrome .list-bullet {
      color: #DFD6C7;
    }

    /* 0. 수미 블랙 & 럭셔리 블루 (Dark Tech) */
    body.theme-sumi-azure {
      background-color: #08090C;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Roboto, 'Pretendard', 'Plus Jakarta Sans', sans-serif;
      color: #F1F5F9;
    }
    body.theme-sumi-azure .presentation-stage {
      background: #08090C;
    }
    body.theme-sumi-azure .slide-interior {
      background-color: #10141D;
      border: 1px solid rgba(142, 197, 252, 0.22);
      box-shadow: 0 40px 100px rgba(0, 0, 0, 0.75);
    }
    body.theme-sumi-azure .church-accent-line {
      background: linear-gradient(90deg, transparent, #8EC5FC, transparent);
    }
    body.theme-sumi-azure .cover-title {
      color: #F1F5F9;
    }
    body.theme-sumi-azure .verse-num {
      color: #8EC5FC;
    }
    body.theme-sumi-azure .bible-badge {
      color: #8EC5FC;
    }
    body.theme-sumi-azure .stat-number {
      color: #8EC5FC;
    }
    body.theme-sumi-azure .list-bullet {
      color: #8EC5FC;
    }

    /* 1. 경건한 사역 테마 */
    body.theme-deep-mission {
      background-color: #170911;
      font-family: ui-serif, Georgia, "AppleMyungjo", "Batang", 'Nanum Myeongjo', serif;
      color: #F4EFEB;
    }
    body.theme-deep-mission .presentation-stage {
      background-gradient: linear-gradient(135deg, #170911 0%, #200f19 100%);
    }
    body.theme-deep-mission .slide-interior {
      background-color: #1f0d17;
      border: 1px solid rgba(212, 175, 55, 0.15);
      box-shadow: 0 40px 100px rgba(0,0,0,0.6);
    }
    body.theme-deep-mission .church-accent-line {
      background: linear-gradient(90deg, transparent, #D4AF37, transparent);
    }
    body.theme-deep-mission .cover-title {
      color: #D4AF37;
    }
    body.theme-deep-mission .verse-num {
      color: #D4AF37;
    }
    body.theme-deep-mission .bible-badge {
      color: #D4AF37;
    }
    body.theme-deep-mission .stat-number {
      color: #D4AF37;
    }
    body.theme-deep-mission .list-bullet {
      color: #D4AF37;
    }

    /* 2. 클래식 아이보리 테마 */
    body.theme-sacred-ivory {
      background-color: #ece7db;
      font-family: ui-serif, Georgia, "AppleMyungjo", "Batang", 'Nanum Myeongjo', serif;
      color: #2e3532;
    }
    body.theme-sacred-ivory .presentation-stage {
      background: #ece7db;
    }
    body.theme-sacred-ivory .slide-interior {
      background-color: #FAF7F0;
      border: 1px solid rgba(14, 92, 50, 0.1);
      box-shadow: 0 30px 80px rgba(46, 53, 50, 0.12);
    }
    body.theme-sacred-ivory .church-accent-line {
      background: linear-gradient(90deg, transparent, #0e5c32, transparent);
    }
    body.theme-sacred-ivory .cover-title {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .verse-num {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .bible-badge {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .stat-number {
      color: #0e5c32;
    }
    body.theme-sacred-ivory .list-bullet {
      color: #0e5c32;
    }

    /* 3. 우주적 슬레이트 */
    body.theme-cosmic-slate {
      background-color: #090c0f;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #f1f5f9;
    }
    body.theme-cosmic-slate .presentation-stage {
      background: #090c0f;
    }
    body.theme-cosmic-slate .slide-interior {
      background-color: #13171d;
      border: 1px solid rgba(56, 189, 248, 0.12);
      box-shadow: 0 40px 100px rgba(0,0,0,0.7);
    }
    body.theme-cosmic-slate .church-accent-line {
      background: linear-gradient(90deg, transparent, #38bdf8, transparent);
    }
    body.theme-cosmic-slate .cover-title {
      color: #ffffff;
      text-shadow: 0 4px 20px rgba(56, 189, 248, 0.2);
    }
    body.theme-cosmic-slate .verse-num {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .bible-badge {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .stat-number {
      color: #38bdf8;
    }
    body.theme-cosmic-slate .list-bullet {
      color: #38bdf8;
    }

    /* 4. 스위스 미니멀 */
    body.theme-swiss-light {
      background-color: #f4f4f5;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #111111;
    }
    body.theme-swiss-light .presentation-stage {
      background: #f4f4f5;
    }
    body.theme-swiss-light .slide-interior {
      background-color: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 20px 60px rgba(0,0,0,0.06);
    }
    body.theme-swiss-light .church-accent-line {
      background: #e11d48;
    }
    body.theme-swiss-light .cover-title {
      color: #111111;
      font-weight: 800;
    }
    body.theme-swiss-light .verse-num {
      color: #e11d48;
    }
    body.theme-swiss-light .bible-badge {
      color: #e11d48;
    }
    body.theme-swiss-light .stat-number {
      color: #e11d48;
    }
    body.theme-swiss-light .list-bullet {
      color: #e11d48;
    }

    /* 5. 다크 옵시디언 */
    body.theme-dark-obsidian {
      background-color: #07090c;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #f8fafc;
    }
    body.theme-dark-obsidian .presentation-stage {
      background: #07090c;
    }
    body.theme-dark-obsidian .slide-interior {
      background-color: #14181f;
      border: 1px solid rgba(245, 199, 93, 0.25);
      box-shadow: 0 25px 70px rgba(0,0,0,0.5);
    }
    body.theme-dark-obsidian .church-accent-line {
      background: #f5c75d;
    }
    body.theme-dark-obsidian .cover-title {
      color: #f8fafc;
      font-weight: 800;
    }
    body.theme-dark-obsidian .verse-num {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .bible-badge {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .stat-number {
      color: #f5c75d;
    }
    body.theme-dark-obsidian .list-bullet {
      color: #f5c75d;
    }

    /* 6. 모던 비즈니스 */
    body.theme-modern-business {
      background-color: #ffffff;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", 'Nanum Gothic', sans-serif;
      color: #111827;
    }
    body.theme-modern-business .presentation-stage {
      background: #ffffff;
    }
    body.theme-modern-business .slide-interior {
      background-color: #f8fafc;
      border: 1px solid #bfdbfe;
      box-shadow: 0 10px 30px rgba(0,0,0,0.05);
    }
    body.theme-modern-business .church-accent-line {
      background: linear-gradient(90deg, transparent, #1e3a8a, transparent);
    }
    body.theme-modern-business .cover-title {
      color: #111827;
      font-weight: 800;
    }
    body.theme-modern-business .verse-num {
      color: #1e3a8a;
    }
    body.theme-modern-business .bible-badge {
      color: #1e3a8a;
    }
    body.theme-modern-business .stat-number {
      color: #1e3a8a;
    }
    body.theme-modern-business .list-bullet {
      color: #1e3a8a;
    }


    /* 기저 마스터 레이아웃 (16:9 슬라이드 홀더) */
    .presentation-stage {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 64px; /* 하단 툴바 안전 공간 */
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    /* 표준 PPT 1920x1080 뷰포트 배치 */
    .slides-viewport {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 1920px;
      height: 1080px;
      transform-origin: center center;
    }

    .slide {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .slide.active {
      opacity: 1;
      pointer-events: auto;
    }

    /* 슬라이드 화려한 카드 마운팅 */
    .slide-interior {
      position: relative;
      width: 92%;
      height: 90%;
      border-radius: 20px;
      padding: 80px 100px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      overflow: hidden;
      word-break: keep-all;
      overflow-wrap: break-word;
      transition: background-color 0.4s, border-color 0.4s, box-shadow 0.4s;
    }

    .slide,
    .slide h1, .slide h2, .slide h3, .slide h4,
    .slide p, .slide li, .slide blockquote, .slide td, .slide th,
    .cover-title, .cover-subtitle,
    .section-title, .section-subtitle,
    .bible-title, .bible-subtitle,
    .verse-text, .bible-paragraph,
    .stat-label, .stat-label-full,
    .list-text, .list-footer-desc,
    .text-p, .text-p-bullet {
      word-break: keep-all;
      overflow-wrap: break-word;
    }

    .slide h1, .slide h2, .slide h3,
    .cover-title, .cover-subtitle,
    .section-title, .section-subtitle,
    .bible-title, .bible-subtitle,
    .slide blockquote {
      white-space: pre-line;
    }

    /* 1. 커버(표지) 레이아웃 스타일 */
    .layout-cover .cover-container {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
    }
    .church-accent-line {
      width: 250px;
      height: 4px;
      margin-bottom: 40px;
      border-radius: 2px;
    }
    .cover-title {
      font-size: 5.5rem;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 24px;
      letter-spacing: -0.02em;
    }
    .cover-subtitle {
      font-size: 2.5rem;
      font-weight: 400;
      opacity: 0.85;
      line-height: 1.5;
    }
    .cover-footer {
      margin-top: 60px;
      font-size: 1.2rem;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      opacity: 0.45;
    }

    /* 2. 성경(말씀) 레이아웃 스타일 */
    .layout-bible .bible-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .bible-badge {
      align-self: flex-start;
      padding: 0;
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 24px;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      opacity: 0.7;
      border: none !important;
      background: transparent !important;
    }
    .bible-title {
      font-size: 3.5rem;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .bible-subtitle {
      font-size: 2rem;
      opacity: 0.7;
      margin-bottom: 40px;
    }
    .bible-box {
      flex: 1;
      overflow-y: auto;
      padding-right: 15px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .bible-verse-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      margin-bottom: 8px;
    }
    .verse-num {
      font-size: 1.8rem;
      font-weight: 700;
      min-width: 40px;
      text-align: right;
      padding-top: 4px;
    }
    .verse-text {
      font-size: 2.1rem;
      line-height: 1.65;
      opacity: 0.95;
    }
    .bible-paragraph {
      font-size: 2.1rem;
      line-height: 1.65;
      opacity: 0.95;
    }

    /* 3. 통계(수치) 레이아웃 스타일 */
    .layout-stats .stats-container {
      width: 100%;
    }
    .section-title {
      font-size: 4rem;
      font-weight: 600;
      margin-bottom: 10px;
      letter-spacing: -0.02em;
    }
    .section-subtitle {
      font-size: 2rem;
      opacity: 0.62;
      margin-bottom: 50px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 32px;
      margin-top: 20px;
    }
    .stat-card {
      padding: 28px 0 0;
      border: none !important;
      border-top: 1px solid rgba(255,255,255,0.12) !important;
      background: transparent !important;
      box-shadow: none !important;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .stat-number {
      font-size: 4.5rem;
      font-weight: 600;
      margin-bottom: 12px;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .stat-label {
      font-size: 1.6rem;
      font-weight: 400;
      line-height: 1.6;
      opacity: 0.85;
    }
    .stat-card.plain {
      border-top: 1px solid rgba(255,255,255,0.12) !important;
      background: transparent !important;
    }
    .stat-label-full {
      font-size: 2rem;
      line-height: 1.6;
      opacity: 0.9;
    }

    /* 4. 불릿 리스트 레이아웃 스타일 */
    .layout-list .list-container {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    .list-box {
      display: flex;
      flex-direction: column;
      gap: 30px;
      margin: 20px 0;
    }
    .list-item-row {
      display: flex;
      align-items: flex-start;
      gap: 24px;
      opacity: 0;
      animation: slideInItem 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .list-bullet {
      font-size: 1.5rem;
      padding-top: 8px;
    }
    .list-text {
      font-size: 2.3rem;
      line-height: 1.5;
      font-weight: 500;
    }
    .list-footer-desc {
      margin-top: auto;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 30px;
      font-size: 1.6rem;
      opacity: 0.6;
      line-height: 1.6;
    }

    /* 5. 텍스트 레이아웃 */
    .text-container {
      width: 100%;
      display: flex;
      flex-direction: column;
    }
    .text-paragraphs {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .text-p {
      font-size: 2.2rem;
      line-height: 1.65;
    }
    .text-p-bullet {
      font-size: 2.2rem;
      line-height: 1.6;
      padding-left: 20px;
      opacity: 0.85;
    }

    /* 하단 통제 패널 */
    .control-panel {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 64px;
      background-color: #0A0C10;
      border-top: 1px solid rgba(142,197,252,0.12);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 30px;
      z-index: 100;
    }
    .control-left, .control-right {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    .slide-indicator {
      font-size: 1.15rem;
      font-weight: 600;
      color: #94a3b8;
    }
    .theme-badge {
      background-color: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.1);
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 0.85rem;
      color: #e2e8f0;
      font-family: inherit;
    }
    .control-center {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .nav-btn {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.05);
      color: #f8fafc;
      padding: 8px 18px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.95rem;
      font-weight: 600;
      transition: all 0.2s;
      outline: none;
    }
    .nav-btn:hover:not(:disabled) {
      background-color: #334155;
    }
    .nav-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .active-run {
      background-color: #059669;
    }
    .active-run:hover {
      background-color: #047857;
    }
    .active-stop {
      background-color: #dc2626;
    }
    .active-stop:hover {
      background-color: #b91c1c;
    }
    .theme-select {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.08);
      color: #f1f5f9;
      padding: 8px 14px;
      border-radius: 6px;
      outline: none;
      cursor: pointer;
      font-size: 0.9rem;
    }

    /* 단축키 도움말 오버레이 */
    .help-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0,0,0,0.85);
      backdrop-filter: blur(8px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s;
    }
    .help-overlay.active {
      opacity: 1;
      pointer-events: auto;
    }
    .help-box {
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 16px;
      padding: 40px;
      max-width: 600px;
      width: 90%;
      box-shadow: 0 30px 60px rgba(0,0,0,0.5);
    }
    .help-box h3 {
      font-size: 1.8rem;
      color: #ffffff;
      margin-bottom: 24px;
      font-weight: 700;
    }
    .help-box ul {
      list-style-type: none;
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 30px;
    }
    .help-box li {
      font-size: 1.15rem;
      color: #94a3b8;
    }
    .help-box strong {
      color: #38bdf8;
      display: inline-block;
      min-width: 160px;
    }
    .help-close-btn {
      background-color: #38bdf8;
      color: #0f172a;
      border: none;
      padding: 12px 30px;
      border-radius: 8px;
      font-size: 1.1rem;
      font-weight: 700;
      cursor: pointer;
      display: block;
      margin-left: auto;
      transition: background-color 0.2s;
    }
    .help-close-btn:hover {
      background-color: #0ea5e9;
    }

    .help-trigger-btn {
      position: fixed;
      bottom: 80px;
      right: 30px;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background-color: #1e293b;
      border: 1px solid rgba(255,255,255,0.1);
      color: #f1f5f9;
      font-size: 1.4rem;
      font-weight: 700;
      cursor: pointer;
      z-index: 99;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background-color 0.2s;
    }
    .help-trigger-btn:hover {
      background-color: #334155;
    }

    /* 리스트 아이템 서서히 드러나기 애니메이션 */
    @keyframes slideInItem {
      from {
        opacity: 0;
        transform: translateX(-30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    /* 발표자 모드 사이드바 및 레이아웃 이동 격자 */
    body.presenter-mode-active .presentation-stage {
      right: 380px !important;
    }
    
    .presenter-sidebar {
      position: absolute;
      top: 0;
      right: 0;
      width: 380px;
      bottom: 64px;
      background-color: #11141a;
      border-left: 1px solid rgba(255,255,255,0.08);
      display: flex;
      flex-direction: column;
      transform: translateX(100%);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 95;
      padding: 24px;
      gap: 20px;
    }
    
    body.presenter-mode-active .presenter-sidebar {
      transform: translateX(0);
    }
    
    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      padding-bottom: 14px;
      flex-shrink: 0;
    }
    
    .sidebar-title {
      font-size: 0.95rem;
      font-weight: 700;
      color: #8EC5FC;
      letter-spacing: -0.01em;
    }
    
    .lecture-timer {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace;
      font-size: 1.05rem;
      font-weight: bold;
      background-color: rgba(5,150,105,0.15);
      border: 1px solid rgba(5,150,105,0.4);
      padding: 3px 10px;
      border-radius: 6px;
      color: #34d399;
      cursor: pointer;
      transition: all 0.2s;
    }
    .lecture-timer:hover {
      background-color: rgba(220,38,38,0.15);
      border-color: rgba(220,38,38,0.4);
      color: #f87171;
    }
    
    .sidebar-body {
      display: flex;
      flex-direction: column;
      gap: 18px;
      flex: 1;
      min-height: 0;
    }
    
    .sidebar-body .sidebar-section {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      min-height: 0;
    }
    
    .sidebar-body .sidebar-section.next-preview-sec {
      flex: 0 0 auto;
      border-top: 1px solid rgba(255,255,255,0.08);
      padding-top: 16px;
    }
    
    .section-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      font-weight: 700;
    }
    
    .notes-content-box {
      flex: 1;
      background-color: #161a22;
      border: 1px solid rgba(255,255,255,0.04);
      border-radius: 12px;
      padding: 18px;
      overflow-y: auto;
      font-size: 1.1rem;
      line-height: 1.7;
      color: #cbd5e1;
    }
    
    .presenter-note-item {
      margin-bottom: 14px;
      word-break: keep-all;
      overflow-wrap: break-word;
      background-color: rgba(255,255,255,0.01);
      padding: 8px 12px;
      border-radius: 8px;
      border-left: 3px solid #8EC5FC;
    }
    
    .presenter-note-item.empty {
      color: #475569;
      font-style: italic;
      border-left: 3px dashed #475569;
      background: transparent;
      padding: 0;
      font-size: 0.9rem;
    }
    
    .next-slide-title {
      background-color: #161a22;
      border: 1px dashed rgba(255,255,255,0.1);
      border-radius: 8px;
      padding: 14px;
      font-size: 0.92rem;
      color: #94a3b8;
      line-height: 1.5;
    }

    /* 개별 슬라이드 정렬 및 글자 스케일 */
    .slide.align-left .slide-interior {
      align-items: flex-start !important;
      text-align: left !important;
    }
    .slide.align-left .bible-badge {
      align-self: flex-start !important;
    }
    .slide.align-left .list-item-row {
      justify-content: flex-start !important;
      text-align: left !important;
    }
    
    .slide.align-center .slide-interior {
      align-items: center !important;
      text-align: center !important;
    }
    .slide.align-center .bible-badge {
      align-self: center !important;
    }
    .slide.align-center .list-item-row {
      justify-content: center !important;
      text-align: center !important;
    }
    .slide.align-center .bible-container,
    .slide.align-center .stats-container,
    .slide.align-center .list-container,
    .slide.align-center .text-container {
      align-items: center !important;
      text-align: center !important;
    }

    .slide.align-right .slide-interior {
      align-items: flex-end !important;
      text-align: right !important;
    }
    .slide.align-right .bible-badge {
      align-self: flex-end !important;
    }
    .slide.align-right .list-item-row {
      justify-content: flex-end !important;
      text-align: right !important;
    }
    .slide.align-right .bible-container,
    .slide.align-right .stats-container,
    .slide.align-right .list-container,
    .slide.align-right .text-container {
      align-items: flex-end !important;
      text-align: right !important;
    }

    /* 포지션 스케일 */
    .slide.size-normal {
      /* 디폴트 배율 */
    }
    .slide.size-large {
      font-size: 1.18em !important;
    }
    .slide.size-large .cover-title { font-size: 6.5rem !important; }
    .slide.size-large .cover-subtitle { font-size: 3rem !important; }
    .slide.size-large .bible-title, 
    .slide.size-large .section-title { font-size: 4.1rem !important; }
    .slide.size-large .bible-subtitle, 
    .slide.size-large .section-subtitle { font-size: 2.3rem !important; }
    .slide.size-large .verse-text, 
    .slide.size-large .bible-paragraph, 
    .slide.size-large .list-text, 
    .slide.size-large .text-p, 
    .slide.size-large .text-p-bullet { font-size: 2.45rem !important; }
    .slide.size-large .stat-number { font-size: 5rem !important; }
    .slide.size-large .stat-label { font-size: 1.85rem !important; }

    .slide.size-xl {
      font-size: 1.38em !important;
    }
    .slide.size-xl .cover-title { font-size: 7.6rem !important; }
    .slide.size-xl .cover-subtitle { font-size: 3.45rem !important; }
    .slide.size-xl .bible-title, 
    .slide.size-xl .section-title { font-size: 4.8rem !important; }
    .slide.size-xl .bible-subtitle, 
    .slide.size-xl .section-subtitle { font-size: 2.7rem !important; }
    .slide.size-xl .verse-text, 
    .slide.size-xl .bible-paragraph, 
    .slide.size-xl .list-text, 
    .slide.size-xl .text-p, 
    .slide.size-xl .text-p-bullet { font-size: 2.85rem !important; }
    .slide.size-xl .stat-number { font-size: 5.8rem !important; }
    .slide.size-xl .stat-label { font-size: 2.15rem !important; }

    .slide.size-xxl {
      font-size: 1.6em !important;
    }
    .slide.size-xxl .cover-title { font-size: 8.8rem !important; }
    .slide.size-xxl .cover-subtitle { font-size: 4rem !important; }
    .slide.size-xxl .bible-title, 
    .slide.size-xxl .section-title { font-size: 5.6rem !important; }
    .slide.size-xxl .bible-subtitle, 
    .slide.size-xxl .section-subtitle { font-size: 3.15rem !important; }
    .slide.size-xxl .verse-text, 
    .slide.size-xxl .bible-paragraph, 
    .slide.size-xxl .list-text, 
    .slide.size-xxl .text-p, 
    .slide.size-xxl .text-p-bullet { font-size: 3.3rem !important; }
    .slide.size-xxl .stat-number { font-size: 6.7rem !important; }
    .slide.size-xxl .stat-label { font-size: 2.5rem !important; }

    /* UI 레이블 볼드체 정리 (사용자 지정 strong/b 인라인 강조는 보존) */
    th:not(h1 *):not(h2 *),
    h3, h4, h5, h6,
    .stat-number,
    .sidebar-title,
    .section-label,
    .lecture-timer {
      font-weight: 400 !important;
    }
    h1, h2, h1 *, h2 * {
      font-weight: 700 !important;
    }
    strong, b {
      font-weight: 800 !important;
    }
    h1 strong, h2 strong, h1 b, h2 b {
      font-weight: 900 !important;
    }

    /* 네이티브 벡터 PDF 인쇄 최적화 */
    @media print {
      @page {
        size: landscape;
        margin: 0;
      }
      body, html {
        background: transparent !important;
        overflow: visible !important;
        height: auto !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .control-panel,
      .presenter-sidebar,
      .help-overlay,
      .keyboard-hint,
      #help-modal {
        display: none !important;
      }
      .presentation-stage {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        position: static !important;
        transform: none !important;
      }
      .slides-viewport {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        position: static !important;
        transform: none !important;
      }
      .slide {
        display: block !important;
        position: relative !important;
        opacity: 1 !important;
        visibility: visible !important;
        width: 100vw !important;
        height: 100vh !important;
        page-break-after: always;
        break-after: page;
        box-sizing: border-box !important;
      }
    }
  `;
}
