import { useEffect } from 'react';
import { Check, RotateCw, X } from 'lucide-react';
import {
  DISTANCE_LABEL_MAP,
  MEAL_TIME_LABEL_MAP,
  PRICE_LABEL_MAP,
  type Restaurant,
} from '../types/restaurant';

interface ResultModalProps {
  restaurant: Restaurant | null;
  isOnlyOption: boolean;
  onAccept: (restaurant: Restaurant) => void;
  onSpinAgain: (restaurant: Restaurant) => void;
  onClose: () => void;
}

export function ResultModal({
  restaurant,
  isOnlyOption,
  onAccept,
  onSpinAgain,
  onClose,
}: ResultModalProps) {
  useEffect(() => {
    if (!restaurant) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [restaurant, onClose]);

  if (!restaurant) return null;

  const mealText = restaurant.mealTimes
    .map((m) => MEAL_TIME_LABEL_MAP[m])
    .join('／');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
    >
      <div
        className="animate-backdrop-in fixed inset-0 bg-[#2A211B]/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-modal-in relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-2">
          <div>
            <p className="text-xs font-semibold text-[var(--primary)]">
              {isOnlyOption ? '目前唯一的符合選項' : '轉盤結果出爐'}
            </p>
            <h2
              id="result-modal-title"
              className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--foreground)] break-words"
              style={{ textWrap: 'balance' }}
            >
              {restaurant.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉結果視窗"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-[var(--background)] p-4 text-sm">
            <div>
              <dt className="text-xs text-[var(--muted)]">料理類型</dt>
              <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                {restaurant.category}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--muted)]">價位區間</dt>
              <dd className="mt-0.5 font-semibold text-[var(--foreground)] tabular-nums">
                {PRICE_LABEL_MAP[restaurant.priceLevel]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--muted)]">距離</dt>
              <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                {DISTANCE_LABEL_MAP[restaurant.distance]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--muted)]">營業時段</dt>
              <dd className="mt-0.5 font-semibold text-[var(--foreground)]">
                {mealText}
              </dd>
            </div>
          </dl>

          {restaurant.note ? (
            <p className="mt-3.5 text-sm leading-relaxed text-[#57493E]">
              <span className="font-semibold text-[var(--foreground)]">備註：</span>
              {restaurant.note}
            </p>
          ) : null}

          {isOnlyOption ? (
            <p className="mt-3 text-xs text-[var(--muted)]">
              篩選條件下僅剩此餐廳，若想重新抽選請放寬篩選條件。
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 px-6 pb-6 sm:flex-row-reverse">
          <button
            type="button"
            onClick={() => onAccept(restaurant)}
            className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] whitespace-nowrap"
          >
            <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            <span>接受，就吃這間！</span>
          </button>

          <button
            type="button"
            onClick={() => onSpinAgain(restaurant)}
            className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap"
          >
            <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>不滿意，再轉一次</span>
          </button>
        </div>
      </div>
    </div>
  );
}
