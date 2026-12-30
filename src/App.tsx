import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  detectCurrentMealTime,
  DISTANCE_RANK_MAP,
  generateId,
  getDefaultFilters,
  validateBackupImport,
  type BackupPayload,
  type FilterState,
  type HistoryRecord,
  type MealTimeCode,
  type Restaurant,
  type RestaurantFormValues,
} from './types/restaurant';
import {
  loadHistory,
  loadRestaurants,
  loadSoundMuted,
  saveHistory,
  saveRestaurants,
  saveSoundMuted,
} from './utils/storage';
import { soundController } from './utils/sound';
import { FilterPanel } from './components/FilterPanel';
import { RouletteWheel, type RouletteWheelHandle } from './components/RouletteWheel';
import { RestaurantPanel } from './components/RestaurantPanel';
import { RestaurantFormModal } from './components/RestaurantFormModal';
import { ResultModal } from './components/ResultModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, type ToastMessage, type ToastTone } from './components/Toast';

type PendingConfirm =
  | { type: 'delete-restaurant'; restaurant: Restaurant }
  | { type: 'clear-history' }
  | { type: 'import-backup'; restaurants: Restaurant[]; history: HistoryRecord[] }
  | null;

export default function App() {
  const wheelRef = useRef<RouletteWheelHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef<number>(0);

  const [autoDetectedMeal] = useState<MealTimeCode>(() => detectCurrentMealTime());

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const [filters, setFilters] = useState<FilterState>(() => getDefaultFilters(autoDetectedMeal));
  const [isSpinning, setIsSpinning] = useState<boolean>(false);

  // Modal states
  const [formModalOpen, setFormModalOpen] = useState<boolean>(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [resultState, setResultState] = useState<{
    restaurant: Restaurant;
    isOnlyOption: boolean;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  // FR-01: Load from localStorage on initial boot
  useEffect(() => {
    const restResult = loadRestaurants();
    const histResult = loadHistory();
    const muted = loadSoundMuted();

    setRestaurants(restResult.data);
    setHistory(histResult.data);
    setSoundMuted(muted);
    soundController.setMuted(muted);
    setHydrated(true);

    if (restResult.corrupted || histResult.corrupted) {
      showToast('資料讀取異常，已重設為預設清單', 'warning');
    }

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [showToast]);

  const toggleSound = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    soundController.setMuted(next);
    saveSoundMuted(next);
    showToast(next ? '已切換為靜音' : '已開啟轉盤音效', 'info');
  };

  // FR-03: Multi-condition intersection filter + recent exclusion
  const { candidates, excludedRecentCount, matchedIds } = useMemo(() => {
    const cutoffMs = Date.now() - filters.recentDays * 24 * 60 * 60 * 1000;
    const recentIds = new Set<string>();

    if (filters.excludeRecent) {
      for (const record of history) {
        const ts = new Date(record.selectedAt).getTime();
        if (!Number.isNaN(ts) && ts >= cutoffMs) {
          recentIds.add(record.restaurantId);
        }
      }
    }

    const categorySet = filters.categories.length > 0 ? new Set(filters.categories) : null;
    const maxDistRank =
      filters.maxDistance === 'all' ? Infinity : DISTANCE_RANK_MAP[filters.maxDistance];

    let excludedCount = 0;
    const matched: Restaurant[] = [];

    for (const item of restaurants) {
      // Cross-dimension AND
      if (filters.maxBudget !== 0 && item.priceLevel > filters.maxBudget) {
        continue;
      }
      // Within-dimension OR for categories
      if (categorySet && !categorySet.has(item.category)) {
        continue;
      }
      if (DISTANCE_RANK_MAP[item.distance] > maxDistRank) {
        continue;
      }
      if (filters.mealTime !== 'all' && !item.mealTimes.includes(filters.mealTime)) {
        continue;
      }
      if (filters.excludeRecent && recentIds.has(item.id)) {
        excludedCount += 1;
        continue;
      }
      matched.push(item);
    }

    return {
      candidates: matched,
      excludedRecentCount: excludedCount,
      matchedIds: new Set(matched.map((r) => r.id)),
    };
  }, [restaurants, history, filters]);

  const handleResetFilters = useCallback(() => {
    setFilters({
      maxBudget: 0,
      categories: [],
      maxDistance: 'all',
      mealTime: 'all',
      excludeRecent: false,
      recentDays: 3,
    });
    showToast('已重設所有篩選條件', 'info');
  }, [showToast]);

  // FR-02: CRUD Handlers
  const handleOpenAddModal = () => {
    setEditingRestaurant(null);
    setFormModalOpen(true);
  };

  const handleOpenEditModal = (restaurant: Restaurant) => {
    setEditingRestaurant(restaurant);
    setFormModalOpen(true);
  };

  const handleSubmitForm = (values: RestaurantFormValues) => {
    if (editingRestaurant) {
      const updated = restaurants.map((item) =>
        item.id === editingRestaurant.id
          ? {
              ...item,
              ...values,
            }
          : item
      );
      setRestaurants(updated);
      saveRestaurants(updated);
      setFormModalOpen(false);
      setEditingRestaurant(null);
      showToast(`已更新「${values.name}」`, 'success');
    } else {
      const newRestaurant: Restaurant = {
        id: generateId('rest'),
        ...values,
        createdAt: new Date().toISOString(),
      };
      const updated = [newRestaurant, ...restaurants];
      setRestaurants(updated);
      saveRestaurants(updated);
      setFormModalOpen(false);
      showToast(`已新增「${values.name}」`, 'success');
    }
  };

  const handleConfirmAction = () => {
    if (!pendingConfirm) return;

    if (pendingConfirm.type === 'delete-restaurant') {
      const target = pendingConfirm.restaurant;
      const updated = restaurants.filter((item) => item.id !== target.id);
      setRestaurants(updated);
      saveRestaurants(updated);
      setPendingConfirm(null);
      showToast(`已移除「${target.name}」`, 'success');
      return;
    }

    if (pendingConfirm.type === 'clear-history') {
      setHistory([]);
      saveHistory([]);
      setPendingConfirm(null);
      showToast('已清空全部歷史紀錄', 'success');
      return;
    }

    if (pendingConfirm.type === 'import-backup') {
      setRestaurants(pendingConfirm.restaurants);
      setHistory(pendingConfirm.history);
      saveRestaurants(pendingConfirm.restaurants);
      saveHistory(pendingConfirm.history);
      setPendingConfirm(null);
      showToast(
        `已匯入 ${pendingConfirm.restaurants.length} 間餐廳與 ${pendingConfirm.history.length} 筆紀錄`,
        'success'
      );
    }
  };

  // FR-04 & FR-05: Spin result handlers
  const handleSpinStart = useCallback(() => {
    setIsSpinning(true);
  }, []);

  const handleSpinComplete = useCallback((restaurant: Restaurant, isOnlyOption: boolean) => {
    setIsSpinning(false);
    setResultState({ restaurant, isOnlyOption });
  }, []);

  const handleAcceptResult = (restaurant: Restaurant) => {
    const record: HistoryRecord = {
      historyId: generateId('hist'),
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      selectedAt: new Date().toISOString(),
    };
    const nextHistory = [record, ...history];
    setHistory(nextHistory);
    saveHistory(nextHistory);
    setResultState(null);
    showToast(`已記錄「${restaurant.name}」，祝用餐愉快！`, 'success');
  };

  const handleSpinAgain = (previousRestaurant: Restaurant) => {
    setResultState(null);
    if (candidates.length <= 1) {
      showToast('目前僅剩 1 間符合條件，無其他店家可替換', 'info');
      return;
    }
    requestAnimationFrame(() => {
      wheelRef.current?.spin(previousRestaurant.id);
    });
  };

  const handleDeleteHistoryRecord = (record: HistoryRecord) => {
    const nextHistory = history.filter((item) => item.historyId !== record.historyId);
    setHistory(nextHistory);
    saveHistory(nextHistory);
    showToast('已刪除該筆用餐紀錄', 'success');
  };

  // JSON Export / Import backup
  const handleExportBackup = () => {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      restaurants,
      history,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const link = document.createElement('a');
    link.href = url;
    link.download = `what_to_eat_backup_${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('已下載 JSON 備份檔案', 'success');
  };

  const handleImportFileSelected = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = validateBackupImport(content);
      if (!result.ok) {
        showToast(result.error, 'warning');
        return;
      }
      setPendingConfirm({
        type: 'import-backup',
        restaurants: result.restaurants,
        history: result.history,
      });
    };
    reader.onerror = () => {
      showToast('讀取檔案失敗，請重新選擇 JSON 檔案', 'warning');
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Clean single-row top header */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--foreground)] whitespace-nowrap shrink-0">
            今天吃什麼？
          </h1>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundMuted ? '開啟轉盤音效' : '靜音轉盤音效'}
              aria-pressed={!soundMuted}
              className="inline-flex min-h-[44px] md:min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
            >
              {soundMuted ? (
                <>
                  <VolumeX className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
                  <span>音效關閉</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                  <span>音效開啟</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace: Desktop 2-col, Mobile 1-col */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {hydrated ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(340px,0.88fr)] lg:items-start">
            {/* Left column: Filter + Roulette Wheel */}
            <div className="flex flex-col gap-6">
              <FilterPanel
                filters={filters}
                autoDetectedMeal={autoDetectedMeal}
                candidates={candidates}
                totalCount={restaurants.length}
                excludedRecentCount={excludedRecentCount}
                disabled={isSpinning}
                onChangeFilters={setFilters}
                onResetFilters={handleResetFilters}
              />

              <RouletteWheel
                ref={wheelRef}
                candidates={candidates}
                isSpinning={isSpinning}
                onSpinStart={handleSpinStart}
                onSpinComplete={handleSpinComplete}
                onResetFilters={handleResetFilters}
              />
            </div>

            {/* Right column: Tabbed Pocket List / History */}
            <RestaurantPanel
              restaurants={restaurants}
              history={history}
              matchedIds={matchedIds}
              disabled={isSpinning}
              onAddClick={handleOpenAddModal}
              onEditClick={handleOpenEditModal}
              onDeleteRestaurantClick={(restaurant) =>
                setPendingConfirm({ type: 'delete-restaurant', restaurant })
              }
              onDeleteHistoryClick={handleDeleteHistoryRecord}
              onClearHistoryClick={() => setPendingConfirm({ type: 'clear-history' })}
              onExportBackup={handleExportBackup}
              onImportFileSelected={handleImportFileSelected}
            />
          </div>
        ) : (
          <div className="py-20 text-center text-sm text-[var(--muted)]">正在載入口袋名單…</div>
        )}
      </main>

      {/* Modals & Toast */}
      <RestaurantFormModal
        open={formModalOpen}
        editingRestaurant={editingRestaurant}
        existingRestaurants={restaurants}
        onClose={() => {
          setFormModalOpen(false);
          setEditingRestaurant(null);
        }}
        onSubmit={handleSubmitForm}
      />

      <ResultModal
        restaurant={resultState?.restaurant ?? null}
        isOnlyOption={resultState?.isOnlyOption ?? false}
        onAccept={handleAcceptResult}
        onSpinAgain={handleSpinAgain}
        onClose={() => setResultState(null)}
      />

      <ConfirmModal
        open={pendingConfirm !== null}
        title={
          pendingConfirm?.type === 'delete-restaurant'
            ? '確定刪除此餐廳？'
            : pendingConfirm?.type === 'clear-history'
            ? '確定清空全部歷史紀錄？'
            : '確定覆蓋現有資料？'
        }
        description={
          pendingConfirm?.type === 'delete-restaurant'
            ? `即將從口袋名單移除「${pendingConfirm.restaurant.name}」。過去的歷史紀錄仍會保留店家名稱快照。`
            : pendingConfirm?.type === 'clear-history'
            ? `將移除全部 ${history.length} 筆用餐紀錄，此操作無法復原。`
            : pendingConfirm?.type === 'import-backup'
            ? `備份檔案包含 ${pendingConfirm.restaurants.length} 間餐廳與 ${pendingConfirm.history.length} 筆歷史紀錄。確認匯入後將取代目前清單。`
            : ''
        }
        confirmLabel={
          pendingConfirm?.type === 'delete-restaurant'
            ? '確認刪除'
            : pendingConfirm?.type === 'clear-history'
            ? '確認清空'
            : '確認匯入'
        }
        tone={pendingConfirm?.type === 'import-backup' ? 'primary' : 'danger'}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingConfirm(null)}
      />

      <Toast toast={toast} />
    </div>
  );
}
