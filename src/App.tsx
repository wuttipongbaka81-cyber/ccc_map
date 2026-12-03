import { useCallback, useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { CameraFlyTarget, Campus3DViewport } from './components/Campus3DViewport';
import {
  BuildingInfo,
  CAMPUS_BUILDINGS,
  CampusZone,
  OVERVIEW_CAMERA,
  ZONE_FILTERS,
} from './data/campusData';

const TIME_PRESETS = [
  { id: 'morning', label: 'เช้า', hour: 7.5, icon: Sunrise },
  { id: 'noon', label: 'กลางวัน', hour: 11.5, icon: Sun },
  { id: 'sunset', label: 'เย็น', hour: 17.75, icon: Sunset },
  { id: 'night', label: 'กลางคืน', hour: 21.0, icon: Moon },
] as const;

function formatThaiTime(hour: number): { clock: string; period: string } {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.round((normalized - h) * 60) % 60;
  const clock = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;

  let period = 'กลางวัน';
  if (normalized >= 5 && normalized < 8.5) period = 'ยามเช้า';
  else if (normalized >= 8.5 && normalized < 16) period = 'กลางวัน';
  else if (normalized >= 16 && normalized < 19) period = 'พลบค่ำ';
  else period = 'กลางคืน';

  return { clock, period };
}

export default function App() {
  const [timeOfDay, setTimeOfDay] = useState<number>(11.5);
  const [zoneFilter, setZoneFilter] = useState<CampusZone>('all');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingInfo | null>(null);
  const [leftMenuOpen, setLeftMenuOpen] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [flyTarget, setFlyTarget] = useState<CameraFlyTarget>({
    position: OVERVIEW_CAMERA.position,
    target: OVERVIEW_CAMERA.target,
    nonce: 0,
  });

  const isNight = timeOfDay >= 18.25 || timeOfDay < 5.75;
  const { clock, period } = useMemo(() => formatThaiTime(timeOfDay), [timeOfDay]);

  const filteredBuildings = useMemo(() => {
    if (zoneFilter === 'all') return CAMPUS_BUILDINGS;
    return CAMPUS_BUILDINGS.filter((b) => b.zone === zoneFilter);
  }, [zoneFilter]);

  const handleSelectBuilding = useCallback((building: BuildingInfo | null) => {
    setSelectedBuilding(building);
    if (building) {
      setFlyTarget((prev) => ({
        position: building.cameraPosition,
        target: building.cameraTarget,
        nonce: prev.nonce + 1,
      }));
    }
  }, []);

  const handleResetOverview = useCallback(() => {
    setSelectedBuilding(null);
    setFlyTarget((prev) => ({
      position: OVERVIEW_CAMERA.position,
      target: OVERVIEW_CAMERA.target,
      nonce: prev.nonce + 1,
    }));
  }, []);

  // Theme tokens (solid / rgba without backdrop-filter for fast WebGL compositing)
  const panelSurface = isNight
    ? 'bg-slate-900/95 text-slate-100 border-slate-700/90 shadow-xl'
    : 'bg-white/95 text-slate-900 border-slate-200 shadow-lg';
  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const dividerColor = isNight ? 'border-slate-800' : 'border-slate-200/80';

  return (
    <div className={`relative w-screen h-screen overflow-hidden ${isNight ? 'dark' : ''}`}>
      {/* Full-screen Interactive 3D Campus Viewport */}
      <Campus3DViewport
        timeOfDay={timeOfDay}
        selectedBuildingId={selectedBuilding?.id ?? null}
        flyTarget={flyTarget}
        showLabels={showLabels}
        onSelectBuilding={handleSelectBuilding}
      />

      {/* Top-Left Brand Header & Menu Toggle */}
      <header className="pointer-events-none fixed top-4 left-4 right-4 z-20 flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLeftMenuOpen((v) => !v)}
            className={`flex items-center justify-center w-10 h-10 rounded-xl border transition-colors cursor-pointer ${panelSurface} hover:border-amber-400`}
            aria-label={leftMenuOpen ? 'ซ่อนเมนูอาคาร' : 'แสดงเมนูอาคาร'}
            title={leftMenuOpen ? 'ซ่อนเมนูอาคาร' : 'แสดงเมนูอาคาร'}
          >
            {leftMenuOpen ? (
              <PanelLeftClose className="w-5 h-5" />
            ) : (
              <PanelLeftOpen className="w-5 h-5" />
            )}
          </button>

          <div className={`rounded-xl border px-4 py-2 ${panelSurface}`}>
            <h1 className="text-sm sm:text-base font-bold leading-tight tracking-tight whitespace-nowrap">
              วิทยาลัยเทคโนโลยีพณิชยการเชียงใหม่
            </h1>
            <p className={`text-xs mt-0.5 whitespace-nowrap ${mutedText}`}>
              แผนที่ 3 มิติแบบโต้ตอบได้ · ถนนคชสาร จ.เชียงใหม่
            </p>
          </div>
        </div>

        {/* Top-Right Quick Actions: Toggle Labels + Reset Overview */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${panelSurface} hover:border-amber-400`}
          >
            {showLabels ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="hidden sm:inline">{showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetOverview}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${panelSurface} hover:border-amber-400`}
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">ภาพรวมทั้งหมด</span>
          </button>
        </div>
      </header>

      {/* Left Sidebar: Building Navigation Menu */}
      <aside
        className={`fixed top-22 left-4 z-20 w-72 max-w-[calc(100vw-2rem)] transition-all duration-200 ${
          leftMenuOpen
            ? 'translate-x-0 opacity-100 pointer-events-auto'
            : '-translate-x-[115%] opacity-0 pointer-events-none'
        }`}
      >
        <div className={`rounded-2xl border overflow-hidden ${panelSurface}`}>
          {/* Sidebar Header */}
          <div className={`px-4 pt-3.5 pb-2.5 border-b ${dividerColor}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-sm font-bold font-display">เลือกดูอาคารและสถานที่</span>
              </div>
              <span className={`text-xs tabular-nums ${mutedText}`}>
                {filteredBuildings.length} แห่ง
              </span>
            </div>

            {/* Zone Filter Segmented Control */}
            <div
              className={`mt-2.5 grid grid-cols-5 gap-1 p-1 rounded-xl ${
                isNight ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              {ZONE_FILTERS.map((z) => {
                const active = zoneFilter === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setZoneFilter(z.id)}
                    className={`py-1 px-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? isNight
                          ? 'bg-slate-700 text-white shadow-sm'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isNight
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {z.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Building List */}
          <nav
            aria-label="รายชื่ออาคารในวิทยาลัย"
            className="campus-scroll max-h-[calc(100vh-15rem)] overflow-y-auto p-2 space-y-1"
          >
            {filteredBuildings.map((b) => {
              const active = selectedBuilding?.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectBuilding(b)}
                  className={`w-full text-left flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                    active
                      ? isNight
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                        : 'bg-amber-50 text-slate-900 border border-amber-300'
                      : isNight
                      ? 'hover:bg-slate-800/90 border border-transparent'
                      : 'hover:bg-slate-100/90 border border-transparent'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm shrink-0 shadow-xs"
                    style={{ backgroundColor: b.accentColor }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{b.shortName}</div>
                    <div className={`text-[11px] truncate ${mutedText}`}>{b.zoneLabel}</div>
                  </div>
                  <Compass
                    className={`w-3.5 h-3.5 shrink-0 transition-opacity ${
                      active ? 'opacity-100 text-amber-500' : 'opacity-40'
                    }`}
                  />
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Panel: Day / Night Time Control */}
      <aside className="fixed top-22 right-4 z-20 w-56 max-w-[calc(100vw-2rem)]">
        <div className={`rounded-2xl border p-3.5 ${panelSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isNight ? (
                <Moon className="w-4 h-4 text-sky-400 shrink-0" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span className="text-xs font-bold font-display">ปรับช่วงเวลา</span>
            </div>
            <span className="text-xs font-semibold tabular-nums text-amber-500">{clock}</span>
          </div>

          <div className={`mt-1 text-[11px] flex items-center justify-between ${mutedText}`}>
            <span>{period}</span>
            <span>{isNight ? 'เปิดไฟอาคารและไฟถนน' : 'แสงธรรมชาติ'}</span>
          </div>

          {/* Smooth Time-of-Day Slider */}
          <div className="mt-3">
            <div
              className="h-2.5 w-full rounded-full p-0.5 flex items-center"
              style={{
                background:
                  'linear-gradient(90deg, #0f172a 0%, #312e81 20%, #fb923c 30%, #38bdf8 50%, #fb923c 74%, #1e1b4b 84%, #0f172a 100%)',
              }}
            >
              <input
                type="range"
                min={0}
                max={24}
                step={0.1}
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                aria-label="ปรับเวลา กลางวัน และ กลางคืน"
                className="time-slider w-full h-3"
              />
            </div>
            <div className={`mt-1 flex justify-between text-[10px] tabular-nums ${mutedText}`}>
              <span>00:00</span>
              <span>12:00</span>
              <span>24:00</span>
            </div>
          </div>

          {/* Quick Day / Night Presets */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {TIME_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isNear = Math.abs(timeOfDay - preset.hour) < 1.3;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setTimeOfDay(preset.hour)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isNear
                      ? isNight
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-amber-50 border-amber-400 text-amber-800'
                      : isNight
                      ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Bottom Selected Building Detail Card OR Navigation Hint */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(600px,92vw)]">
        {selectedBuilding ? (
          <div className={`pointer-events-auto rounded-2xl border p-4 ${panelSurface}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={`text-xs flex items-center gap-1.5 ${mutedText}`}>
                  <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: selectedBuilding.accentColor }} />
                  <span>{selectedBuilding.zoneLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{selectedBuilding.englishName}</span>
                </div>
                <h2 className="mt-0.5 text-base sm:text-lg font-bold font-display leading-snug">
                  {selectedBuilding.name}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetOverview}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isNight
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  ภาพรวม
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBuilding(null)}
                  aria-label="ปิดรายละเอียดอาคาร"
                  className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                    isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className={`mt-2 text-xs sm:text-sm leading-relaxed ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedBuilding.description}
            </p>

            <div className={`mt-2.5 pt-2 border-t text-xs flex flex-wrap items-center gap-x-2 gap-y-1 ${dividerColor} ${mutedText}`}>
              {selectedBuilding.highlights.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`pointer-events-auto mx-auto w-fit max-w-full rounded-xl border px-4 py-2 text-xs text-center ${panelSurface}`}
          >
            <span className={mutedText}>
              ลากเมาส์เพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อน · คลิกป้ายชื่อหรือตัวอาคารเพื่อซูมเข้า
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
