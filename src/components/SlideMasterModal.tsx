import React, { useState } from 'react';
import { 
  X, 
  RotateCcw, 
  Image as ImageIcon, 
  Type, 
  Hash, 
  Layout, 
  Check, 
  Upload, 
  Layers, 
  Sliders,
  Eye,
  SlidersHorizontal,
  Sparkles
} from 'lucide-react';
import { 
  SlideMasterConfig, 
  MasterLogoPosition, 
  MasterPageNumberPosition, 
  MasterPageNumberFormat, 
  DEFAULT_MASTER_CONFIG, 
  SlideTheme 
} from '../types';
import { MASTER_FONTS, formatMasterPageNumber, getMasterFontFamilyCss } from '../utils/masterUtils';

export interface SlideMasterModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterConfig: SlideMasterConfig;
  onUpdateConfig: (config: SlideMasterConfig) => void;
  currentTheme: SlideTheme;
  totalSlides: number;
}

export function SlideMasterModal({
  isOpen,
  onClose,
  masterConfig,
  onUpdateConfig,
  currentTheme,
  totalSlides
}: SlideMasterModalProps) {
  const [activeSubTab, setActiveSubTab] = useState<'logo' | 'pagenum' | 'headerfooter' | 'font'>('logo');
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleChange = <K extends keyof SlideMasterConfig>(key: K, value: SlideMasterConfig[K]) => {
    onUpdateConfig({
      ...masterConfig,
      [key]: value
    });
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const result = loadEvent.target?.result as string;
      if (result) {
        onUpdateConfig({
          ...masterConfig,
          logoType: 'image',
          logoUrl: result
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetToDefault = () => {
    if (window.confirm('슬라이드 마스터 설정을 기본값으로 복원하시겠습니까?')) {
      onUpdateConfig(DEFAULT_MASTER_CONFIG);
    }
  };

  const previewFont = getMasterFontFamilyCss(masterConfig.globalFontFamily);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6 select-none animate-in fade-in duration-200">
      <div 
        className="w-full max-w-4xl bg-[#0c1017] border border-[#222d3d] rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-stone-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#10151f] border-b border-[#1f2937] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-stone-100 tracking-tight">
                  슬라이드 마스터 서식 (Slide Master Studio)
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-300 border border-amber-400/25 font-mono font-medium">
                  전역 템플릿 · M
                </span>
              </div>
              <p className="text-[11px] text-stone-400 mt-0.5 font-sans">
                전체 슬라이드에 일괄 적용되는 워드마크, 페이지 번호, 머리글/바닥글, 전역 타이포그래피를 동기화합니다.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetToDefault}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151c27] hover:bg-[#1d2737] text-stone-400 hover:text-stone-200 border border-[#253245] text-xs font-medium transition-colors cursor-pointer"
              title="기본값 복원"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>초기화</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#151c27] hover:bg-[#1d2737] text-stone-400 hover:text-stone-200 border border-[#253245] transition-colors cursor-pointer"
              aria-label="닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Sub-Tabs: Luxury Segmented Control */}
        <div className="px-6 py-2.5 bg-[#0e131b] border-b border-[#1b2330] flex items-center gap-1.5 shrink-0 overflow-x-auto">
          {[
            { id: 'logo', label: '공통 로고', icon: ImageIcon, hasActive: masterConfig.logoType !== 'none' },
            { id: 'pagenum', label: '페이지 번호', icon: Hash, hasActive: masterConfig.pageNumberPosition !== 'none' },
            { id: 'headerfooter', label: '머리글 / 바닥글', icon: Layout, hasActive: Boolean(masterConfig.headerText || masterConfig.footerText) },
            { id: 'font', label: '전역 서체 스타일', icon: Type, hasActive: true }
          ].map(tab => {
            const isCurrent = activeSubTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center gap-2 py-1.5 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isCurrent
                    ? 'bg-[#18212e] text-amber-200 border border-amber-400/30 shadow-xs'
                    : 'text-stone-400 hover:text-stone-200 hover:bg-[#121722] border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isCurrent ? 'text-amber-300' : 'text-stone-400'}`} />
                <span>{tab.label}</span>
                {tab.hasActive && (
                  <span className={`w-1.5 h-1.5 rounded-full ${isCurrent ? 'bg-amber-300' : 'bg-stone-500'}`} />
                )}
              </button>
            );
          })}
        </div>

        {/* Modal Main Body (2 Columns: Controls on Left, Scaled Live Canvas on Right) */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          
          {/* Controls Column */}
          <div className="w-full md:w-1/2 p-6 overflow-y-auto custom-scrollbar border-b md:border-b-0 md:border-r border-[#1e2736] space-y-5 bg-[#0c1017]">
            
            {/* Master Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#10151f] border border-[#212b3a]">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-amber-300" />
                <div>
                  <span className="text-xs font-semibold text-stone-100 block">마스터 템플릿 레이어 활성화</span>
                  <span className="text-[11px] text-stone-400">모든 슬라이드에 마스터 요소 실시간 반영</span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={masterConfig.enabled}
                  onChange={(e) => handleChange('enabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-[#202939] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-stone-900 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-400"></div>
              </label>
            </div>

            {/* TAB 1: LOGO */}
            {activeSubTab === 'logo' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-300 block mb-2">로고 유형</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'text', label: '텍스트 워드마크', icon: Type },
                      { id: 'image', label: '이미지 로고', icon: ImageIcon },
                      { id: 'none', label: '로고 숨김', icon: X }
                    ].map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleChange('logoType', item.id as any)}
                        className={`p-2.5 rounded-xl border text-center text-xs font-medium flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          masterConfig.logoType === item.id
                            ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-semibold'
                            : 'bg-[#10151f] border-[#212b3a] text-stone-400 hover:text-stone-200 hover:bg-[#141b27]'
                        }`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {masterConfig.logoType === 'text' && (
                  <div>
                    <label className="text-xs font-semibold text-stone-300 block mb-1.5">로고 텍스트 (Wordmark)</label>
                    <input 
                      type="text"
                      value={masterConfig.logoText}
                      onChange={(e) => handleChange('logoText', e.target.value)}
                      placeholder="예: ATELIER ARCHIVE, ACME CORP"
                      className="w-full px-3 py-2 rounded-lg bg-[#0a0d13] border border-[#212b3a] text-stone-100 text-xs font-mono focus:outline-none focus:border-amber-400/60 placeholder:text-stone-600"
                    />
                  </div>
                )}

                {masterConfig.logoType === 'image' && (
                  <div className="space-y-3">
                    <label className="text-xs font-semibold text-stone-300 block mb-1.5">이미지 로고 설정</label>
                    
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        value={masterConfig.logoUrl || ''}
                        onChange={(e) => handleChange('logoUrl', e.target.value)}
                        placeholder="이미지 URL 입력 (https://...)"
                        className="flex-1 px-3 py-2 rounded-lg bg-[#0a0d13] border border-[#212b3a] text-stone-100 text-xs font-mono focus:outline-none focus:border-amber-400/60 placeholder:text-stone-600"
                      />
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageFileUpload} 
                        accept="image/*" 
                        className="hidden" 
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-2 rounded-lg bg-[#141b27] hover:bg-[#1b2535] border border-amber-400/30 text-amber-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        title="로컬 이미지 파일 선택"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>업로드</span>
                      </button>
                    </div>

                    {masterConfig.logoUrl && (
                      <div className="p-3 bg-[#0a0d13] border border-[#212b3a] rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <img 
                            src={masterConfig.logoUrl} 
                            alt="Logo Preview" 
                            className="h-7 max-w-[120px] object-contain"
                          />
                          <span className="text-[11px] text-stone-400 font-mono truncate max-w-[180px]">
                            {masterConfig.logoUrl.startsWith('data:') ? '로컬 이미지 데이터' : masterConfig.logoUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleChange('logoUrl', '')}
                          className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          제거
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {masterConfig.logoType !== 'none' && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-stone-300 block mb-2">로고 배치 위치 (Position)</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'top-left', label: '좌측 상단 (Top-Left)' },
                          { id: 'top-right', label: '우측 상단 (Top-Right)' },
                          { id: 'bottom-left', label: '좌측 하단 (Bottom-Left · 기본)' },
                          { id: 'bottom-right', label: '우측 하단 (Bottom-Right)' }
                        ].map(pos => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => handleChange('logoPosition', pos.id as MasterLogoPosition)}
                            className={`p-2.5 rounded-lg border text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                              masterConfig.logoPosition === pos.id
                                ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-medium'
                                : 'bg-[#10151f] border-[#212b3a] text-stone-400 hover:text-stone-200 hover:bg-[#141b27]'
                            }`}
                          >
                            <span>{pos.label}</span>
                            {masterConfig.logoPosition === pos.id && <Check className="w-3.5 h-3.5 text-amber-300" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-stone-300">로고 크기 (높이)</label>
                          <span className="text-[11px] font-mono text-amber-300">{masterConfig.logoHeight}px</span>
                        </div>
                        <input 
                          type="range"
                          min="16"
                          max="60"
                          step="2"
                          value={masterConfig.logoHeight}
                          onChange={(e) => handleChange('logoHeight', Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-stone-300">불투명도 (Opacity)</label>
                          <span className="text-[11px] font-mono text-amber-300">{Math.round(masterConfig.logoOpacity * 100)}%</span>
                        </div>
                        <input 
                          type="range"
                          min="0.1"
                          max="1.0"
                          step="0.05"
                          value={masterConfig.logoOpacity}
                          onChange={(e) => handleChange('logoOpacity', Number(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Cover exclusion toggle */}
                    <div className="p-3 rounded-xl bg-[#10151f] border border-[#212b3a] flex items-center justify-between">
                      <div>
                        <span className="text-xs font-medium text-stone-200 block">표지 슬라이드(Cover)에도 표시</span>
                        <span className="text-[11px] text-stone-400">꺼두면 첫 표지에서는 로고가 깔끔하게 숨겨집니다.</span>
                      </div>
                      <input 
                        type="checkbox"
                        checked={masterConfig.showLogoOnCover}
                        onChange={(e) => handleChange('showLogoOnCover', e.target.checked)}
                        className="w-4 h-4 accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 2: PAGE NUMBER */}
            {activeSubTab === 'pagenum' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-300 block mb-2">페이지 번호 위치</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'bottom-right', label: '우측 하단 (추천 · 기본)' },
                      { id: 'bottom-center', label: '중앙 하단 (Center)' },
                      { id: 'bottom-left', label: '좌측 하단 (Bottom-Left)' },
                      { id: 'top-right', label: '우측 상단 (Top-Right)' },
                      { id: 'top-left', label: '좌측 상단 (Top-Left)' },
                      { id: 'none', label: '번호 표시 안 함 (숨김)' }
                    ].map(pos => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => handleChange('pageNumberPosition', pos.id as MasterPageNumberPosition)}
                        className={`p-2.5 rounded-lg border text-left text-xs transition-all cursor-pointer flex items-center justify-between ${
                          masterConfig.pageNumberPosition === pos.id
                            ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-medium'
                            : 'bg-[#10151f] border-[#212b3a] text-stone-400 hover:text-stone-200 hover:bg-[#141b27]'
                        }`}
                      >
                        <span>{pos.label}</span>
                        {masterConfig.pageNumberPosition === pos.id && <Check className="w-3.5 h-3.5 text-amber-300" />}
                      </button>
                    ))}
                  </div>
                </div>

                {masterConfig.pageNumberPosition !== 'none' && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-stone-300 block mb-2">번호 표기 서식 (Format)</label>
                      <div className="space-y-1.5">
                        {[
                          { id: 'current-slash-total', label: '현재 / 전체', sample: '01 / 12' },
                          { id: 'number-only', label: '단독 번호', sample: '01' },
                          { id: 'page-prefix', label: 'PAGE 접두사', sample: 'PAGE 01' },
                          { id: 'roman', label: '로마 숫자 (Roman)', sample: 'I / XII' },
                          { id: 'minimal-dash', label: '에디토리얼 대시', sample: '— 01 —' }
                        ].map(fmt => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => handleChange('pageNumberFormat', fmt.id as MasterPageNumberFormat)}
                            className={`w-full p-2.5 rounded-lg border flex items-center justify-between text-xs transition-all cursor-pointer ${
                              masterConfig.pageNumberFormat === fmt.id
                                ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 font-medium'
                                : 'bg-[#10151f] border-[#212b3a] text-stone-400 hover:text-stone-200 hover:bg-[#141b27]'
                            }`}
                          >
                            <span>{fmt.label}</span>
                            <span className="font-mono text-xs bg-black/40 px-2 py-0.5 rounded text-amber-300 border border-amber-400/20">
                              {fmt.sample}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#10151f] border border-[#212b3a] flex items-center justify-between">
                      <div>
                        <span className="text-xs font-medium text-stone-200 block">표지 슬라이드(Cover)에도 번호 표시</span>
                        <span className="text-[11px] text-stone-400">일반적으로 표지 슬라이드에는 번호를 숨기는 것이 표준입니다.</span>
                      </div>
                      <input 
                        type="checkbox"
                        checked={masterConfig.showPageNumberOnCover}
                        onChange={(e) => handleChange('showPageNumberOnCover', e.target.checked)}
                        className="w-4 h-4 accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: HEADER & FOOTER */}
            {activeSubTab === 'headerfooter' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-300">머리글 텍스트 (Global Header)</label>
                    <label className="flex items-center gap-1.5 text-[11px] text-stone-400 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={masterConfig.showHeaderLine}
                        onChange={(e) => handleChange('showHeaderLine', e.target.checked)}
                        className="w-3.5 h-3.5 accent-amber-400"
                      />
                      <span>상단 구분선</span>
                    </label>
                  </div>
                  <input 
                    type="text"
                    value={masterConfig.headerText}
                    onChange={(e) => handleChange('headerText', e.target.value)}
                    placeholder="예: 2026 ARCHITECTURAL ANNUAL REPORT"
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0d13] border border-[#212b3a] text-stone-100 text-xs font-mono focus:outline-none focus:border-amber-400/60 placeholder:text-stone-600"
                  />
                  <p className="text-[10px] text-stone-500 mt-1">모든 본문 슬라이드 최상단에 은은하게 출력되는 공통 헤더입니다.</p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-300">바닥글 텍스트 (Global Footer / Disclaimer)</label>
                    <label className="flex items-center gap-1.5 text-[11px] text-stone-400 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={masterConfig.showFooterLine}
                        onChange={(e) => handleChange('showFooterLine', e.target.checked)}
                        className="w-3.5 h-3.5 accent-amber-400"
                      />
                      <span>하단 구분선</span>
                    </label>
                  </div>
                  <input 
                    type="text"
                    value={masterConfig.footerText}
                    onChange={(e) => handleChange('footerText', e.target.value)}
                    placeholder="예: CONFIDENTIAL & PROPRIETARY • STRICTLY EMBARGOED"
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0d13] border border-[#212b3a] text-stone-100 text-xs font-mono focus:outline-none focus:border-amber-400/60 placeholder:text-stone-600"
                  />
                  <p className="text-[10px] text-stone-500 mt-1">회사 저작권, 기밀 유지 고지문 등을 하단에 자동 표기합니다.</p>
                </div>

                <div className="p-3 rounded-xl bg-[#10151f] border border-[#212b3a] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-stone-200 block">표지 슬라이드에도 머리글/바닥글 표시</span>
                    <span className="text-[11px] text-stone-400">꺼두면 표지 디자인의 순수성이 유지됩니다.</span>
                  </div>
                  <input 
                    type="checkbox"
                    checked={masterConfig.showFooterOnCover}
                    onChange={(e) => {
                      handleChange('showFooterOnCover', e.target.checked);
                      handleChange('showHeaderOnCover', e.target.checked);
                    }}
                    className="w-4 h-4 accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* TAB 4: TYPOGRAPHY */}
            {activeSubTab === 'font' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-300 block mb-2">전역 서체 스타일 (Global Font Family)</label>
                  <div className="space-y-2">
                    {MASTER_FONTS.map(font => {
                      const isSelected = masterConfig.globalFontFamily === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => handleChange('globalFontFamily', font.id)}
                          className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 shadow-sm'
                              : 'bg-[#10151f] border-[#212b3a] text-stone-300 hover:bg-[#141b27]'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold flex items-center gap-2">
                              <span>{font.label}</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/40 text-stone-400 font-mono border border-stone-800">
                                {font.category}
                              </span>
                            </div>
                            <div 
                              className="text-sm mt-1 text-stone-100"
                              style={{ fontFamily: getMasterFontFamilyCss(font.id) }}
                            >
                              {font.preview}
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 bg-[#10151f] rounded-xl border border-[#212b3a] text-xs text-stone-400">
                  <span className="font-semibold text-amber-300">💡 서체 상속 원칙:</span> 마스터에서 선택한 서체는 슬라이드 마크다운 내 개별 폰트 오버라이드가 없을 때 모든 슬라이드의 본문 및 제목에 전역 기본값으로 적용됩니다.
                </div>
              </div>
            )}

          </div>

          {/* Right Column: Live Scaled Interactive Preview */}
          <div className="w-full md:w-1/2 p-6 bg-[#080b10] flex flex-col justify-center items-center overflow-hidden">
            <div className="w-full max-w-[420px] flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-semibold text-stone-300 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-300" />
                마스터 실시간 프리뷰
              </span>
              <span className="text-[10px] text-stone-400 font-mono">
                16:9 WIDE · {currentTheme.name.split('(')[0]}
              </span>
            </div>

            {/* Simulated 16:9 Slide Canvas */}
            <div 
              className={`w-full max-w-[420px] aspect-video rounded-xl border ${currentTheme.accentBorder} shadow-2xl relative overflow-hidden flex flex-col justify-between p-5 select-none transition-all ${currentTheme.bg} ${currentTheme.text}`}
              style={{ fontFamily: previewFont }}
            >
              {/* Header inside preview */}
              <div className="w-full flex items-center justify-between relative z-10 text-[9px] font-mono opacity-50 uppercase">
                <span>{masterConfig.headerText || 'EDITORIAL SLIDE'}</span>
                {masterConfig.showHeaderLine && <div className="absolute -bottom-1 left-0 right-0 h-px bg-current opacity-20" />}
              </div>

              {/* Sample Slide Content */}
              <div className="relative z-10 my-auto py-2">
                <div className={`text-[9px] font-bold tracking-widest uppercase mb-1 ${currentTheme.accent}`}>
                  MASTER PREVIEW
                </div>
                <h3 className="text-sm font-extrabold leading-tight tracking-tight">
                  타이포그래피 미니멀리즘과 마스터 템플릿의 결합
                </h3>
                <p className="text-[10px] opacity-75 mt-1 line-clamp-2">
                  본문 텍스트와 레이아웃이 마스터 요소와 시각적 충돌 없이 조화롭게 공존합니다.
                </p>
              </div>

              {/* Simulated Master Logo */}
              {masterConfig.enabled && masterConfig.logoType !== 'none' && (
                <div 
                  className={`absolute z-20 pointer-events-none transition-all ${
                    masterConfig.logoPosition === 'top-left' ? 'top-3 left-4' :
                    masterConfig.logoPosition === 'top-right' ? 'top-3 right-4' :
                    masterConfig.logoPosition === 'bottom-right' ? 'bottom-3 right-4' :
                    'bottom-3 left-4'
                  }`}
                  style={{ opacity: masterConfig.logoOpacity }}
                >
                  {masterConfig.logoType === 'image' && masterConfig.logoUrl ? (
                    <img 
                      src={masterConfig.logoUrl} 
                      alt="Logo" 
                      className="h-4 max-w-[70px] object-contain" 
                    />
                  ) : masterConfig.logoType === 'text' && masterConfig.logoText ? (
                    <span className="font-bold tracking-widest text-[9px] uppercase font-mono">
                      {masterConfig.logoText}
                    </span>
                  ) : null}
                </div>
              )}

              {/* Simulated Page Number */}
              {masterConfig.enabled && masterConfig.pageNumberPosition !== 'none' && (
                <div 
                  className={`absolute z-20 pointer-events-none text-[9px] font-mono font-medium opacity-60 transition-all ${
                    masterConfig.pageNumberPosition === 'top-left' ? 'top-3 left-4' :
                    masterConfig.pageNumberPosition === 'top-right' ? 'top-3 right-4' :
                    masterConfig.pageNumberPosition === 'bottom-left' ? 'bottom-3 left-4' :
                    masterConfig.pageNumberPosition === 'bottom-center' ? 'bottom-3 left-1/2 -translate-x-1/2 text-center' :
                    'bottom-3 right-4 text-right'
                  }`}
                >
                  {formatMasterPageNumber(1, Math.max(1, totalSlides), masterConfig.pageNumberFormat)}
                </div>
              )}

              {/* Footer inside preview */}
              <div className="w-full relative z-10 text-[8px] font-mono opacity-40 text-center truncate">
                {masterConfig.showFooterLine && <div className="w-full h-px bg-current opacity-20 mb-1" />}
                {masterConfig.footerText || ''}
              </div>
            </div>

            <p className="text-[11px] text-stone-500 mt-3.5 text-center max-w-xs font-sans">
              슬라이드 쇼 발표, 웹 뷰어, 단일 HTML 배포 파일 및 PDF 인쇄물에 모두 동일하게 실시간 반영됩니다.
            </p>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-[#10151f] border-t border-[#1f2937] flex items-center justify-between shrink-0">
          <div className="text-xs text-stone-400 font-sans">
            {masterConfig.enabled ? (
              <span className="text-emerald-400 flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm" />
                마스터 템플릿이 전체 슬라이드에 동기화 중입니다.
              </span>
            ) : (
              <span className="text-stone-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-stone-500" />
                마스터 템플릿이 현재 비활성화되어 있습니다.
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:opacity-95 text-stone-950 font-semibold text-xs transition-all cursor-pointer shadow-md"
          >
            적용 및 완료
          </button>
        </div>
      </div>
    </div>
  );
}
