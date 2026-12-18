import { ChartConfig, ChartDataPoint, SlideChartType, SlideData } from '../types';

export interface ChartTypeMeta {
  id: SlideChartType;
  label: string;
  shortLabel: string;
}

export const CHART_TYPE_OPTIONS: ChartTypeMeta[] = [
  { id: 'bar', label: '막대 차트', shortLabel: '막대' },
  { id: 'horizontal-bar', label: '가로 막대 차트', shortLabel: '가로 막대' },
  { id: 'line', label: '꺾은선 차트', shortLabel: '꺾은선' },
  { id: 'area', label: '영역 차트', shortLabel: '영역' },
  { id: 'pie', label: '파이 차트', shortLabel: '파이' },
  { id: 'donut', label: '도넛 차트', shortLabel: '도넛' },
  { id: 'radar', label: '방사형 차트', shortLabel: '방사형' },
];

export function getChartTypeLabel(type: SlideChartType): string {
  return CHART_TYPE_OPTIONS.find((item) => item.id === type)?.label || '막대 차트';
}

export function parseSlideChartType(raw?: string | null): SlideChartType | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase().replace(/[_\s]+/g, '-');
  if (
    normalized === 'horizontal-bar' ||
    normalized === 'horizontal-bar-chart' ||
    normalized === 'hbar' ||
    normalized === '가로막대' ||
    normalized === '가로-막대'
  ) {
    return 'horizontal-bar';
  }
  if (normalized === 'area' || normalized === 'area-chart' || normalized === '영역') {
    return 'area';
  }
  if (
    normalized === 'donut' ||
    normalized === 'donut-chart' ||
    normalized === 'doughnut' ||
    normalized === 'doughnut-chart' ||
    normalized === '도넛' ||
    normalized === '원환'
  ) {
    return 'donut';
  }
  if (
    normalized === 'pie' ||
    normalized === 'pie-chart' ||
    normalized === 'circle' ||
    normalized === 'circle-chart' ||
    normalized === '파이' ||
    normalized === '원형' ||
    normalized === '원'
  ) {
    return 'pie';
  }
  if (
    normalized === 'radar' ||
    normalized === 'radar-chart' ||
    normalized === 'spider' ||
    normalized === '방사형' ||
    normalized === '레이더'
  ) {
    return 'radar';
  }
  if (
    normalized === 'line' ||
    normalized === 'line-chart' ||
    normalized === '선형' ||
    normalized === '꺾은선'
  ) {
    return 'line';
  }
  if (normalized === 'bar' || normalized === 'bar-chart' || normalized === '막대') {
    return 'bar';
  }
  return undefined;
}

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function colorDistance(a: string, b: string): number {
  const rgbA = hexToRgbTuple(a);
  const rgbB = hexToRgbTuple(b);
  if (!rgbA || !rgbB) return 999;
  return Math.hypot(rgbA[0] - rgbB[0], rgbA[1] - rgbB[1], rgbA[2] - rgbB[2]);
}

export function getChartSeriesColors(
  primaryAccent: string,
  isLight: boolean,
  count: number
): string[] {
  const curatedPool = isLight
    ? ['#1D4ED8', '#047857', '#D97706', '#6D28D9', '#0E7490', '#BE123C', '#475569', '#0F766E']
    : ['#60A5FA', '#34D399', '#FBBF24', '#A78BFA', '#22D3EE', '#FB7185', '#CBD5E1', '#2DD4BF'];

  const filtered = curatedPool.filter((c) => colorDistance(c, primaryAccent) > 72);
  const palette = [primaryAccent, ...filtered];
  return Array.from({ length: Math.max(1, count) }, (_, i) => palette[i % palette.length]);
}

/**
 * 텍스트 문자열에서 유효한 숫자값과 단위(%, 명, 개국, 억, 만 등)를 추출합니다.
 */
export function extractNumberAndUnit(text: string): { value: number; unit?: string; rawNumStr: string } | null {
  // 1) 콤마 포함 숫자 + 소수점 + 선택적 단위 (예: 1,500명, 0.17%, 192개국, 140, 23만)
  const regex = /([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(%|개국|명|위|배|만|억|천|원|달러|개|곳|회|건|점|점수)?/i;
  const match = text.match(regex);
  if (!match) return null;

  const rawNumStr = match[1];
  const numClean = rawNumStr.replace(/,/g, '');
  const parsedVal = parseFloat(numClean);
  if (isNaN(parsedVal)) return null;

  return {
    value: parsedVal,
    unit: match[2] || undefined,
    rawNumStr: match[0].trim()
  };
}

/**
 * 슬라이드 본문 및 리스트에서 수치 데이터를 정밀 파싱하여 차트 설정 객체를 생성합니다.
 */
export function extractChartData(slide: SlideData): ChartConfig | null {
  // 이미 유효한 차트 데이터가 존재하면 그대로 반환
  if (slide.chart && slide.chart.dataPoints && slide.chart.dataPoints.length > 0) {
    return slide.chart;
  }

  const rawLines = [...slide.items, ...slide.content];
  if (rawLines.length === 0 && !slide.table) return null;

  const points: ChartDataPoint[] = [];
  let commonUnit: string | undefined = undefined;

  // 1) 파싱된 표(slide.table) 또는 마크다운 테이블 형식 감지 (| 구분자)
  if (slide.table && slide.table.rows.length > 0) {
    for (const cells of slide.table.rows) {
      if (cells.length >= 2) {
        const label = cells[0].trim();
        const valStr = cells[1].trim();
        const numRes = extractNumberAndUnit(valStr);
        if (label && numRes && !isNaN(numRes.value)) {
          points.push({
            label,
            value: numRes.value,
            formattedValue: numRes.rawNumStr,
            unit: numRes.unit
          });
          if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
        }
      }
    }
  }

  const tableLines = rawLines.filter(l => l.includes('|') && !l.includes('---'));
  if (points.length < 2 && tableLines.length >= 2) {
    points.length = 0;
    for (const row of tableLines) {
      const cells = row.split('|').map(c => c.trim()).filter(Boolean);
      if (cells.length >= 2) {
        const label = cells[0];
        const valStr = cells[1];
        const numRes = extractNumberAndUnit(valStr);
        if (numRes && !isNaN(numRes.value)) {
          points.push({
            label,
            value: numRes.value,
            formattedValue: numRes.rawNumStr,
            unit: numRes.unit
          });
          if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
        }
      }
    }
  }

  // 2) 리스트 항목 및 일반 본문 행 파싱 (테이블에서 추출되지 않은 경우)
  if (points.length < 2) {
    points.length = 0; // 초기화 후 재시도

    for (const line of rawLines) {
      // 2-1) 콤마로 연결된 복수 수치 감지 (예: "인도 18%, 중국 7%, 미국 2.73%, 한국 0.17%")
      if (line.includes(',') && line.split(',').length >= 3 && !line.includes(':')) {
        const segments = line.split(',');
        let linePointsCount = 0;
        for (const seg of segments) {
          const segTrim = seg.trim();
          const matchSeg = segTrim.match(/^([가-힣a-zA-Z0-9\s]+?)\s+([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?.*)$/);
          if (matchSeg) {
            const label = matchSeg[1].trim();
            const numRes = extractNumberAndUnit(matchSeg[2]);
            if (numRes && label) {
              points.push({
                label,
                value: numRes.value,
                formattedValue: numRes.rawNumStr,
                unit: numRes.unit
              });
              if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
              linePointsCount++;
            }
          }
        }
        if (linePointsCount >= 2) continue;
      }

      // 2-2) "라벨 : 수치" 콜론 구분 포맷 (예: "싱가포르 : 192개국", "2024년 : 165", "1위 : 싱가포르 (192개국)")
      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        let labelPart = line.substring(0, colonIdx).trim();
        const valuePart = line.substring(colonIdx + 1).trim();

        // 만약 라벨이 "1위", "2위" 같은 순위이고 값에 국가명과 괄호 숫자가 있는 경우 (예: 1위 : 싱가포르 (192개국))
        if (/^\d+\s*위$/.test(labelPart)) {
          const parenMatch = valuePart.match(/^(.*?)\s*\((.*?)\)$/);
          if (parenMatch) {
            labelPart = `${parenMatch[1].trim()} (${labelPart})`;
            const numRes = extractNumberAndUnit(parenMatch[2]);
            if (numRes) {
              points.push({
                label: labelPart,
                value: numRes.value,
                formattedValue: numRes.rawNumStr,
                unit: numRes.unit
              });
              if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
              continue;
            }
          }
        }

        const numRes = extractNumberAndUnit(valuePart);
        if (numRes) {
          // 라벨 앞의 마크다운 기호 제거
          const cleanLabel = labelPart.replace(/^[-*#\s]+/, '').trim();
          if (cleanLabel.length > 0 && cleanLabel.length < 30) {
            points.push({
              label: cleanLabel,
              value: numRes.value,
              formattedValue: numRes.rawNumStr,
              unit: numRes.unit
            });
            if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
            continue;
          }
        }
      }

      // 2-3) 대괄호 지표 포맷 (예: "[선교지 120개국] 전 세계 네트워크 확장")
      const bracketMatch = line.match(/\[([가-힣a-zA-Z\s]+?)\s*([\d,]+(?:\.\d+)?%?[가-힣a-zA-Z]*)\]\s*(.*)/);
      if (bracketMatch) {
        const label = bracketMatch[1].trim();
        const numRes = extractNumberAndUnit(bracketMatch[2]);
        if (numRes) {
          points.push({
            label: label,
            value: numRes.value,
            formattedValue: numRes.rawNumStr,
            unit: numRes.unit
          });
          if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
          continue;
        }
      }

      // 2-4) "라벨 수치" 단순 나열 (예: "아시아 142개국", "2021년 45명")
      const simpleMatch = line.match(/^[-*]?\s*([가-힣a-zA-Z0-9\s~]+?)\s+([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:%|개국|명|위|배|만|억|건|곳)?)\s*$/);
      if (simpleMatch) {
        const label = simpleMatch[1].replace(/^[-*#\s]+/, '').trim();
        const numRes = extractNumberAndUnit(simpleMatch[2]);
        if (numRes && label && label.length < 25) {
          points.push({
            label,
            value: numRes.value,
            formattedValue: numRes.rawNumStr,
            unit: numRes.unit
          });
          if (numRes.unit && !commonUnit) commonUnit = numRes.unit;
        }
      }
    }
  }

  // 데이터 포인트가 2개 미만이면 유효한 차트 구성 불가
  if (points.length < 2) return null;

  // 시계열 데이터 여부 판정 (연도, 월, 분기 패턴이 대다수인 경우 선형 차트를 기본값으로 채택)
  const isTimeSeries = points.filter(p => /(?:\d{2,4}년|\d{1,2}월|Q[1-4]|\d분기|\b20\d\d\b)/.test(p.label)).length >= Math.ceil(points.length * 0.6);

  let defaultType: SlideChartType = isTimeSeries ? 'line' : 'bar';
  const presetType = parseSlideChartType(slide.layoutPreset);
  if (slide.chartType) {
    defaultType = slide.chartType;
  } else if (presetType) {
    defaultType = presetType;
  }

  return {
    type: defaultType,
    title: slide.subtitle || slide.title,
    unit: commonUnit,
    dataPoints: points
  };
}
