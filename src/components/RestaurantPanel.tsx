import { useRef, useState } from 'react';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import {
  DISTANCE_LABEL_MAP,
  formatDateTime,
  MEAL_TIME_LABEL_MAP,
  PRICE_LABEL_MAP,
  type HistoryRecord,
  type Restaurant,
} from '../types/restaurant';

type PanelTab = 'list' | 'history';

interface RestaurantPanelProps {
  restaurants: Restaurant[];
  history: HistoryRecord[];
  matchedIds: Set<string>;
  disabled: boolean;
  onAddClick: () => void;
  onEditClick: (restaurant: Restaurant) => void;
  onDeleteRestaurantClick: (restaurant: Restaurant) => void;
  onDeleteHistoryClick: (record: HistoryRecord) => void;
  onClearHistoryClick: () => void;
  onExportBackup: () => void;
  onImportFileSelected: (file: File) => void;
}

export function RestaurantPanel({
  restaurants,
  history,
  matchedIds,
  disabled,
  onAddClick,
  onEditClick,
  onDeleteRestaurantClick,
  onDeleteHistoryClick,
  onClearHistoryClick,
  onExportBackup,
  onImportFileSelected,
}: RestaurantPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('list');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const existingIds = new Set(restaurants.map((r) => r.id));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFileSelected(file);
    }
    // Reset so selecting the same file again still triggers onChange
    e.target.value = '';
  };

  return (
    <aside
      className={`flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] transition-opacity duration-150 ${
        disabled ? 'opacity-70' : 'opacity-100'
      }`}
      aria-label="口袋名單與歷史紀錄"
    >
      {/* Tab Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 pt-3 pb-0 sm:px-5">
        <div className="flex items-center gap-1" role="tablist" aria-label="清單分頁">
          <button
            type="button"
            role="tab"
            disabled={disabled}
            aria-selected={activeTab === 'list'}
            onClick={() => setActiveTab('list')}
            className={`relative min-h-[44px] cursor-pointer px-3.5 text-sm font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
              activeTab === 'list'
                ? 'text-[var(--primary)]'
                : 'text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            <span>口袋名單</span>
            <span className="ml-1.5 text-xs font-medium tabular-nums opacity-80">
              {restaurants.length}
            </span>
            {activeTab === 'list' ? (
              <span
                className="absolute right-2 bottom-0 left-2 h-[2.5px] rounded-t bg-[var(--primary)]"
                aria-hidden="true"
              />
            ) : null}
          </button>

          <button
            type="button"
            role="tab"
            disabled={disabled}
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`relative min-h-[44px] cursor-pointer px-3.5 text-sm font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
              activeTab === 'history'
                ? 'text-[var(--primary)]'
                : 'text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            <span>歷史紀錄</span>
            <span className="ml-1.5 text-xs font-medium tabular-nums opacity-80">
              {history.length}
            </span>
            {activeTab === 'history' ? (
              <span
                className="absolute right-2 bottom-0 left-2 h-[2.5px] rounded-t bg-[var(--primary)]"
                aria-hidden="true"
              />
            ) : null}
          </button>
        </div>
      </div>

      {/* Tab Body */}
      {activeTab === 'list' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3 sm:px-5">
            <button
              type="button"
              disabled={disabled}
              onClick={onAddClick}
              className="inline-flex min-h-[44px] md:min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--primary-hover)] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>新增餐廳</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={onExportBackup}
                className="inline-flex min-h-[44px] md:min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>匯出</span>
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] md:min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>匯入</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="選擇 JSON 備份檔案"
              />
            </div>
          </div>

          <div className="warm-scroll flex-1 overflow-y-auto px-4 py-2 sm:px-5">
            {restaurants.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-[var(--foreground)]">口袋名單目前是空的</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  點擊上方「新增餐廳」開始建立您的專屬清單。
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {restaurants.map((item) => {
                  const isMatched = matchedIds.has(item.id);
                  const mealText = item.mealTimes
                    .map((m) => MEAL_TIME_LABEL_MAP[m])
                    .join('／');

                  return (
                    <li
                      key={item.id}
                      className={`py-3.5 transition-opacity ${isMatched ? 'opacity-100' : 'opacity-55'}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <h3 className="truncate text-sm font-semibold text-[var(--foreground)]">
                              {item.name}
                            </h3>
                            {!isMatched ? (
                              <span className="shrink-0 text-xs text-[var(--muted)]">
                                未符合篩選
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)] tabular-nums">
                            {item.category}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {PRICE_LABEL_MAP[item.priceLevel]}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {DISTANCE_LABEL_MAP[item.distance]}
                          </p>

                          <p className="mt-0.5 text-xs text-[var(--muted)]">
                            時段：{mealText}
                          </p>

                          {item.note ? (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#57493E]">
                              {item.note}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onEditClick(item)}
                            aria-label={`編輯 ${item.name}`}
                            className="inline-flex min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-[34px] cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onDeleteRestaurantClick(item)}
                            aria-label={`刪除 ${item.name}`}
                            className="inline-flex min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-[34px] cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3 sm:px-5">
            <p className="text-xs font-medium text-[var(--muted)] tabular-nums">
              總累積次數：<span className="font-bold text-[var(--foreground)]">{history.length}</span> 次
            </p>

            <button
              type="button"
              disabled={disabled || history.length === 0}
              onClick={onClearHistoryClick}
              className="inline-flex min-h-[44px] md:min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>清空紀錄</span>
            </button>
          </div>

          <div className="warm-scroll flex-1 overflow-y-auto px-4 py-2 sm:px-5">
            {history.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-[var(--foreground)]">尚無用餐紀錄</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  轉盤開獎後點擊「接受，就吃這間！」就會自動記在這裡。
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {history.map((record) => {
                  const isRemoved = !existingIds.has(record.restaurantId);
                  return (
                    <li
                      key={record.historyId}
                      className="flex items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[var(--foreground)] break-words">
                          <span>{record.restaurantName}</span>
                          {isRemoved ? (
                            <span className="ml-1 text-xs font-normal text-[var(--muted)]">
                              （已從名單移除）
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 text-xs text-[var(--muted)] tabular-nums">
                          {formatDateTime(record.selectedAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onDeleteHistoryClick(record)}
                        aria-label={`刪除 ${record.restaurantName} 紀錄`}
                        className="inline-flex min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
