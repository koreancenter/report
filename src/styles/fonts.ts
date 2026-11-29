// Self-hosted sans-serif & mono typography bundled locally in the initial entry (additional font families load on demand via fontUtils.ts)
import 'pretendard/dist/web/static/pretendard-subset.css';

import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';

export const EDITORIAL_SANS_FONT_STACK =
  '"Pretendard", "Plus Jakarta Sans", "IBM Plex Sans KR", "Noto Sans KR", "Inter", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", ui-sans-serif, system-ui, sans-serif';
