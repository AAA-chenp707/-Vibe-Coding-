import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORIES,
  DISTANCE_OPTIONS,
  MEAL_TIME_OPTIONS,
  NAME_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  PRICE_OPTIONS,
  type Category,
  type DistanceCode,
  type MealTimeCode,
  type PriceLevel,
  type Restaurant,
  type RestaurantFormValues,
} from '../types/restaurant';

interface RestaurantFormModalProps {
  open: boolean;
  editingRestaurant: Restaurant | null;
  existingRestaurants: Restaurant[];
  onClose: () => void;
  onSubmit: (values: RestaurantFormValues) => void;
}

export function RestaurantFormModal({
  open,
  editingRestaurant,
  existingRestaurants,
  onClose,
  onSubmit,
}: RestaurantFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('中式');
  const [priceLevel, setPriceLevel] = useState<PriceLevel>(2);
  const [distance, setDistance] = useState<DistanceCode>('walk5');
  const [mealTimes, setMealTimes] = useState<MealTimeCode[]>(['lunch', 'dinner']);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ name?: string; mealTimes?: string }>({});

  useEffect(() => {
    if (!open) return;
    if (editingRestaurant) {
      setName(editingRestaurant.name);
      setCategory(editingRestaurant.category);
      setPriceLevel(editingRestaurant.priceLevel);
      setDistance(editingRestaurant.distance);
      setMealTimes([...editingRestaurant.mealTimes]);
      setNote(editingRestaurant.note);
    } else {
      setName('');
      setCategory('中式');
      setPriceLevel(2);
      setDistance('walk5');
      setMealTimes(['lunch', 'dinner']);
      setNote('');
    }
    setErrors({});
  }, [open, editingRestaurant]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleMealTime = (code: MealTimeCode) => {
    setMealTimes((prev) => {
      const next = prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code];
      if (next.length > 0 && errors.mealTimes) {
        setErrors((curr) => ({ ...curr, mealTimes: undefined }));
      }
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const nextErrors: { name?: string; mealTimes?: string } = {};

    if (!trimmedName) {
      nextErrors.name = '請輸入餐廳名稱';
    } else if (trimmedName.length > NAME_MAX_LENGTH) {
      nextErrors.name = `名稱不可超過 ${NAME_MAX_LENGTH} 字`;
    } else {
      const lower = trimmedName.toLowerCase();
      const isDuplicate = existingRestaurants.some(
        (r) =>
          r.id !== editingRestaurant?.id && r.name.trim().toLowerCase() === lower
      );
      if (isDuplicate) {
        nextErrors.name = '口袋名單中已有同名餐廳，請更換名稱';
      }
    }

    if (mealTimes.length === 0) {
      nextErrors.mealTimes = '請至少勾選一個營業時段';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      name: trimmedName,
      category,
      priceLevel,
      distance,
      mealTimes,
      note: note.trim().slice(0, NOTE_MAX_LENGTH),
    });
  };

  const isEdit = Boolean(editingRestaurant);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restaurant-form-title"
    >
      <div
        className="animate-backdrop-in fixed inset-0 bg-[#2A211B]/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-modal-in relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2 id="restaurant-form-title" className="text-lg font-bold text-[var(--foreground)]">
            {isEdit ? '編輯餐廳' : '新增餐廳'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉表單"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="warm-scroll overflow-y-auto px-6 py-5" noValidate>
          <div className="space-y-4">
            {/* Name */}
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor="restaurant-name"
                  className="text-sm font-semibold text-[var(--foreground)]"
                >
                  餐廳名稱 <span className="text-[var(--danger)]">*</span>
                </label>
                <span className="text-xs text-[var(--muted)] tabular-nums">
                  {name.length} / {NAME_MAX_LENGTH}
                </span>
              </div>
              <input
                id="restaurant-name"
                type="text"
                maxLength={NAME_MAX_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((curr) => ({ ...curr, name: undefined }));
                }}
                placeholder="例如：老王牛肉麵"
                autoFocus
                className={`min-h-[44px] w-full rounded-lg border px-3.5 text-sm text-[var(--foreground)] placeholder:text-[#A39383] transition-colors ${
                  errors.name
                    ? 'border-[var(--danger)] bg-[var(--danger-soft)]/30'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                }`}
              />
              {errors.name ? (
                <p className="mt-1 text-xs font-medium text-[var(--danger)]" role="alert">
                  {errors.name}
                </p>
              ) : null}
            </div>

            {/* Category & Price */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="restaurant-category"
                  className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]"
                >
                  料理類型 <span className="text-[var(--danger)]">*</span>
                </label>
                <select
                  id="restaurant-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="min-h-[44px] w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] hover:border-[var(--border-strong)]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="restaurant-price"
                  className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]"
                >
                  價位區間 <span className="text-[var(--danger)]">*</span>
                </label>
                <select
                  id="restaurant-price"
                  value={priceLevel}
                  onChange={(e) => setPriceLevel(Number(e.target.value) as PriceLevel)}
                  className="min-h-[44px] w-full cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] hover:border-[var(--border-strong)]"
                >
                  {PRICE_OPTIONS.map((opt) => (
                    <option key={opt.level} value={opt.level}>
                      {opt.label}（{opt.shortLabel}）
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Distance */}
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                距離 <span className="text-[var(--danger)]">*</span>
              </span>
              <div className="grid grid-cols-3 gap-2">
                {DISTANCE_OPTIONS.map((opt) => {
                  const active = distance === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDistance(opt.code)}
                      className={`min-h-[44px] cursor-pointer rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] font-semibold text-[var(--primary-hover)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meal Times */}
            <div>
              <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                營業時段（可複選） <span className="text-[var(--danger)]">*</span>
              </span>
              <div className="grid grid-cols-4 gap-2">
                {MEAL_TIME_OPTIONS.map((opt) => {
                  const active = mealTimes.includes(opt.code);
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMealTime(opt.code)}
                      className={`min-h-[44px] cursor-pointer rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
              {errors.mealTimes ? (
                <p className="mt-1.5 text-xs font-medium text-[var(--danger)]" role="alert">
                  {errors.mealTimes}
                </p>
              ) : null}
            </div>

            {/* Note */}
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor="restaurant-note"
                  className="text-sm font-semibold text-[var(--foreground)]"
                >
                  備註（選填）
                </label>
                <span className="text-xs text-[var(--muted)] tabular-nums">
                  {note.length} / {NOTE_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="restaurant-note"
                rows={2}
                maxLength={NOTE_MAX_LENGTH}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：推薦半筋半肉、週一公休"
                className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[#A39383] transition-colors hover:border-[var(--border-strong)]"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)]"
            >
              取消
            </button>
            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-xl bg-[var(--primary)] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)]"
            >
              {isEdit ? '儲存變更' : '加入名單'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
