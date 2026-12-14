import type { MealTime } from '../types/menu';

interface MealTimeStop {
  value: MealTime;
  label: string;
}

const MEAL_TIME_STOPS: readonly MealTimeStop[] = [
  { value: '', label: '전체' },
  { value: '아침', label: '아침' },
  { value: '점심', label: '점심' },
  { value: '저녁', label: '저녁' },
  { value: '야식', label: '야식' },
] as const;

interface MealTimeSliderProps {
  id: string;
  value: MealTime;
  onChange: (next: MealTime) => void;
}

export function MealTimeSlider({ id, value, onChange }: MealTimeSliderProps) {
  const foundIndex = MEAL_TIME_STOPS.findIndex((stop) => stop.value === value);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const maxIndex = MEAL_TIME_STOPS.length - 1;
  const percent = (activeIndex / maxIndex) * 100;
  const activeStop = MEAL_TIME_STOPS[activeIndex];

  return (
    <div className="flex flex-col gap-1.5 pt-gutter-md border-t border-light-outline-variant/40">
      <div className="flex items-center justify-between gap-gutter-sm">
        <label htmlFor={id} className="font-label text-label-lg text-light-on-surface-variant">
          식사 시간
        </label>
        <span
          className={`font-label text-label-md tabular-nums ${
            activeIndex > 0 ? 'text-light-primary' : 'text-light-on-surface-variant'
          }`}
        >
          {activeIndex > 0 ? `${activeStop.label} 식사` : '시간 무관'}
        </span>
      </div>

      <div className="flex flex-col">
        {/* Slider Track aligned with the 5 equal-width stop labels */}
        <div className="relative mx-[10%] h-8 flex items-center">
          <div className="w-full h-2 rounded-full bg-light-surface-container-low border border-light-outline-variant/60 relative overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                activeIndex > 0 ? 'bg-light-primary' : 'bg-transparent'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>

          {/* Discrete Stop Dots */}
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-none"
            aria-hidden="true"
          >
            {MEAL_TIME_STOPS.map((stop, idx) => {
              const isPassed = activeIndex > 0 && idx <= activeIndex;
              return (
                <span
                  key={stop.label}
                  className={`w-2 h-2 rounded-full transition-colors duration-150 ${
                    isPassed ? 'bg-light-primary' : 'bg-light-outline-variant'
                  }`}
                />
              );
            })}
          </div>

          {/* Visual Thumb */}
          <span
            aria-hidden="true"
            style={{ left: `${percent}%` }}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-light-surface-container-lowest border-[3px] shadow-md pointer-events-none transition-all duration-150 ${
              activeIndex > 0 ? 'border-light-primary' : 'border-light-outline'
            }`}
          />

          {/* Native Range Input for touch/drag/keyboard accessibility */}
          <input
            id={id}
            type="range"
            min={0}
            max={maxIndex}
            step={1}
            value={activeIndex}
            aria-valuetext={activeIndex > 0 ? activeStop.label : '시간 무관'}
            onChange={(e) => {
              const nextStop = MEAL_TIME_STOPS[Number(e.target.value)];
              if (nextStop) {
                onChange(nextStop.value);
              }
            }}
            className="absolute -inset-x-[10px] inset-y-0 w-[calc(100%+20px)] h-full opacity-0 cursor-pointer z-10"
          />
        </div>

        {/* Clickable 5-Stop Labels */}
        <div className="grid grid-cols-5">
          {MEAL_TIME_STOPS.map((stop, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={stop.label}
                type="button"
                onClick={() => onChange(stop.value)}
                aria-pressed={isSelected}
                className={`min-h-[36px] flex items-center justify-center rounded-md transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isSelected
                    ? idx > 0
                      ? 'text-light-primary font-semibold'
                      : 'text-light-on-surface font-semibold'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-[12px] sm:text-[13px] whitespace-nowrap leading-none">
                  {stop.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
