import { RotateCcw } from 'lucide-react';
import {
  CATEGORIES,
  DISTANCE_OPTIONS,
  MEAL_TIME_LABEL_MAP,
  MEAL_TIME_OPTIONS,
  PRICE_OPTIONS,
  RECENT_DAYS_OPTIONS,
  type Category,
  type DistanceCode,
  type FilterState,
  type MealTimeCode,
  type PriceLevel,
  type RecentDays,
  type Restaurant,
} from '../types/restaurant';

interface FilterPanelProps {
  filters: FilterState;
  autoDetectedMeal: MealTimeCode;
  candidates: Restaurant[];
  totalCount: number;
  excludedRecentCount: number;
  disabled: boolean;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
}

export function FilterPanel({
  filters,
  autoDetectedMeal,
  candidates,
  totalCount,
  excludedRecentCount,
  disabled,
  onChangeFilters,
  onResetFilters,
}: FilterPanelProps) {
  const toggleCategory = (cat: Category) => {
    const exists = filters.categories.includes(cat);
    const nextCategories = exists
      ? filters.categories.filter((c) => c !== cat)
      : [...filters.categories, cat];
    onChangeFilters({ ...filters, categories: nextCategories });
  };

  const hasActiveFilter =
    filters.maxBudget !== 0 ||
    filters.categories.length > 0 ||
    filters.maxDistance !== 'all' ||
    filters.mealTime !== 'all' ||
    filters.excludeRecent;

  return (
    <section
      className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 transition-opacity duration-150 ${
        disabled ? 'opacity-70' : 'opacity-100'
      }`}
      aria-label="篩選條件"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3.5">
        <div>
          <h2 className="text-base font-bold text-[var(--foreground)]">篩選條件</h2>
          <p className="mt-0.5 text-xs text-[var(--muted)] tabular-nums">
            符合條件：<span className="font-semibold text-[var(--primary)]">{candidates.length}</span> / {totalCount} 間
            {filters.excludeRecent && excludedRecentCount > 0 ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                已排除近期 {excludedRecentCount} 間
              </>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled || !hasActiveFilter}
          onClick={onResetFilters}
          className="inline-flex min-h-[44px] md:min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>重設條件</span>
        </button>
      </div>

      <div className="mt-4 space-y-4">
        {/* Meal Time */}
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <label className="text-xs font-semibold text-[var(--foreground)]">用餐時段</label>
            <span className="text-xs text-[var(--muted)]">
              目前時段建議：{MEAL_TIME_LABEL_MAP[autoDetectedMeal]}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={filters.mealTime === 'all'}
              onClick={() => onChangeFilters({ ...filters, mealTime: 'all' })}
              className={`min-h-[44px] md:min-h-[38px] cursor-pointer rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                filters.mealTime === 'all'
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              全部
            </button>
            {MEAL_TIME_OPTIONS.map((opt) => {
              const active = filters.mealTime === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onChangeFilters({ ...filters, mealTime: opt.code })}
                  className={`min-h-[44px] md:min-h-[38px] cursor-pointer rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Budget & Distance row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="filter-budget"
              className="mb-2 block text-xs font-semibold text-[var(--foreground)]"
            >
              最高預算
            </label>
            <select
              id="filter-budget"
              disabled={disabled}
              value={filters.maxBudget}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  maxBudget: Number(e.target.value) as 0 | PriceLevel,
                })
              }
              className="min-h-[44px] md:min-h-[40px] w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed"
            >
              <option value={0}>不限預算</option>
              {PRICE_OPTIONS.map((opt) => (
                <option key={opt.level} value={opt.level}>
                  {opt.label}以下（{opt.shortLabel}）
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-distance"
              className="mb-2 block text-xs font-semibold text-[var(--foreground)]"
            >
              距離上限
            </label>
            <select
              id="filter-distance"
              disabled={disabled}
              value={filters.maxDistance}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  maxDistance: e.target.value as 'all' | DistanceCode,
                })
              }
              className="min-h-[44px] md:min-h-[40px] w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed"
            >
              <option value="all">不限距離</option>
              {DISTANCE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Categories (multi-select OR) */}
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--foreground)]">
              料理類型（可多選）
            </span>
            {filters.categories.length > 0 ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeFilters({ ...filters, categories: [] })}
                className="cursor-pointer text-xs text-[var(--primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                清除類型（{filters.categories.length}）
              </button>
            ) : (
              <span className="text-xs text-[var(--muted)]">未選代表不限</span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = filters.categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => toggleCategory(cat)}
                  className={`min-h-[44px] md:min-h-[34px] cursor-pointer rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-hover)] font-semibold'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exclude recent */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
          <label
            htmlFor="exclude-recent-toggle"
            className="flex min-h-[44px] md:min-h-[36px] cursor-pointer items-center gap-2.5 text-sm font-medium text-[var(--foreground)]"
          >
            <input
              id="exclude-recent-toggle"
              type="checkbox"
              disabled={disabled}
              checked={filters.excludeRecent}
              onChange={(e) =>
                onChangeFilters({ ...filters, excludeRecent: e.target.checked })
              }
              className="h-4.5 w-4.5 cursor-pointer rounded accent-[var(--primary)] disabled:cursor-not-allowed"
            />
            <span>排除最近吃過的店家</span>
          </label>

          <div
            className={`inline-flex items-center rounded-lg bg-[var(--surface-subtle)] p-1 transition-opacity ${
              filters.excludeRecent ? 'opacity-100' : 'opacity-50'
            }`}
            role="group"
            aria-label="排除天數"
          >
            {RECENT_DAYS_OPTIONS.map((days) => {
              const active = filters.recentDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  disabled={disabled || !filters.excludeRecent}
                  aria-pressed={active}
                  onClick={() =>
                    onChangeFilters({ ...filters, recentDays: days as RecentDays })
                  }
                  className={`min-h-[38px] md:min-h-[30px] cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors tabular-nums whitespace-nowrap disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--foreground)] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {days} 天
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Candidate preview (plain unboxed text separated by ·) */}
      <div className="mt-4 border-t border-[var(--border)] pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--muted)]">目前候選池預覽</span>
          <span className="text-xs text-[var(--muted)] tabular-nums">{candidates.length} 間</span>
        </div>
        {candidates.length > 0 ? (
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--foreground)]">
            {candidates.map((item, index) => (
              <span key={item.id}>
                {index > 0 ? (
                  <span className="mx-1.5 text-[var(--border-strong)]" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                <span>{item.name}</span>
              </span>
            ))}
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            目前沒有符合條件的餐廳，試著放寬上方篩選或關閉「排除最近吃過」。
          </p>
        )}
      </div>
    </section>
  );
}
