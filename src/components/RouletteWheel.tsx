import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { WHEEL_PALETTE, type Restaurant } from '../types/restaurant';
import { soundController } from '../utils/sound';

const TWO_PI = Math.PI * 2;
const POINTER_ANGLE = -Math.PI / 2; // 12 o'clock

function normalizeAngle(rad: number): number {
  const mod = rad % TWO_PI;
  return mod < 0 ? mod + TWO_PI : mod;
}

/**
 * Returns the candidate index sitting under the 12 o'clock pointer (-π/2)
 * for a given clockwise wheel rotation angle.
 */
function getPointerIndex(rotation: number, count: number): number {
  if (count <= 0) return -1;
  const arc = TWO_PI / count;
  const localAngle = normalizeAngle(POINTER_ANGLE - rotation);
  return Math.floor(localAngle / arc) % count;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
  let len = text.length;
  while (len > 1 && ctx.measureText(text.slice(0, len) + ellipsis).width > maxWidth) {
    len -= 1;
  }
  return text.slice(0, len) + ellipsis;
}

function pickSectorPalette(index: number, count: number) {
  if (count <= 1) {
    return WHEEL_PALETTE[0];
  }
  const paletteLen = WHEEL_PALETTE.length;
  const rawIndex = index % paletteLen;
  // Prevent the very last slice from sharing the same color as slice 0
  if (index === count - 1 && rawIndex === 0) {
    return WHEEL_PALETTE[3];
  }
  return WHEEL_PALETTE[rawIndex];
}

export interface RouletteWheelHandle {
  spin: (excludeRestaurantId?: string) => void;
}

interface RouletteWheelProps {
  candidates: Restaurant[];
  isSpinning: boolean;
  onSpinStart: () => void;
  onSpinComplete: (restaurant: Restaurant, isOnlyOption: boolean) => void;
  onResetFilters: () => void;
}

export const RouletteWheel = forwardRef<RouletteWheelHandle, RouletteWheelProps>(
  function RouletteWheel(
    { candidates, isSpinning, onSpinStart, onSpinComplete, onResetFilters },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const rotationRef = useRef<number>(0);
    const rafRef = useRef<number | null>(null);
    const lastSectorRef = useRef<number>(-1);
    const tickTimeoutRef = useRef<number | null>(null);
    const [canvasSize, setCanvasSize] = useState<number>(380);
    const [pointerTicking, setPointerTicking] = useState<boolean>(false);

    const drawWheel = useCallback(
      (rotation: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const size = canvasSize;
        if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
          canvas.width = Math.round(size * dpr);
          canvas.height = Math.round(size * dpr);
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, size, size);

        const cx = size / 2;
        const cy = size / 2;
        const outerRadius = size / 2 - 10;
        const rimRadius = outerRadius - 6;

        // Subtle warm drop ring behind wheel
        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius + 3, 0, TWO_PI);
        ctx.fillStyle = '#E8DCCB';
        ctx.fill();

        // Outer rim ring
        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius, 0, TWO_PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        const count = candidates.length;

        if (count === 0) {
          ctx.beginPath();
          ctx.arc(cx, cy, rimRadius, 0, TWO_PI);
          ctx.fillStyle = '#F3EBE0';
          ctx.fill();

          ctx.fillStyle = '#6E5F53';
          ctx.font = '600 15px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('尚無符合條件的餐廳', cx, cy - 10);

          ctx.font = '400 13px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
          ctx.fillStyle = '#8C7A6B';
          ctx.fillText('請放寬上方篩選條件', cx, cy + 16);
          ctx.restore();
          return;
        }

        const arc = TWO_PI / count;

        // Draw sectors
        for (let i = 0; i < count; i += 1) {
          const item = candidates[i];
          const startAngle = rotation + i * arc;
          const endAngle = startAngle + arc;
          const midAngle = startAngle + arc / 2;
          const palette = pickSectorPalette(i, count);

          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, rimRadius, startAngle, endAngle);
          ctx.closePath();
          ctx.fillStyle = palette.fill;
          ctx.fill();

          if (count > 1) {
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();
          }

          // Sector label
          ctx.save();
          ctx.translate(cx, cy);

          if (count === 1) {
            ctx.fillStyle = palette.text;
            ctx.font = '700 20px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const label = truncateTextToWidth(ctx, item.name, rimRadius * 1.45);
            ctx.fillText(label, 0, -rimRadius * 0.42);
            ctx.font = '500 13px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
            ctx.globalAlpha = 0.9;
            ctx.fillText('唯一符合選項', 0, rimRadius * 0.42);
          } else {
            ctx.rotate(midAngle);
            const hubClearance = 38;
            const edgePadding = 16;
            const maxTextWidth = Math.max(48, rimRadius - hubClearance - edgePadding);

            const fontSize =
              count <= 6 ? 15 : count <= 10 ? 14 : count <= 16 ? 12.5 : count <= 24 ? 11 : 10;
            ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
            ctx.fillStyle = palette.text;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';

            const label = truncateTextToWidth(ctx, item.name, maxTextWidth);
            ctx.fillText(label, rimRadius - edgePadding, 0);
          }

          ctx.restore();
        }

        // Small brass/cream rim pegs at sector dividers
        if (count > 1 && count <= 36) {
          for (let i = 0; i < count; i += 1) {
            const pegAngle = rotation + i * arc;
            const px = cx + Math.cos(pegAngle) * (outerRadius - 3);
            const py = cy + Math.sin(pegAngle) * (outerRadius - 3);
            ctx.beginPath();
            ctx.arc(px, py, 2.6, 0, TWO_PI);
            ctx.fillStyle = '#E85D2A';
            ctx.fill();
          }
        }

        // Center hub
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, TWO_PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#E8DCCB';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, TWO_PI);
        ctx.fillStyle = '#FAF5EE';
        ctx.fill();

        ctx.fillStyle = '#E85D2A';
        ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('吃', cx, cy + 0.5);

        ctx.restore();
      },
      [candidates, canvasSize]
    );

    // Responsive canvas sizing based on container width
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const updateSize = () => {
        const available = container.clientWidth;
        const clamped = Math.max(264, Math.min(400, Math.floor(available - 8)));
        setCanvasSize(clamped);
      };

      updateSize();

      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(updateSize);
        observer.observe(container);
        return () => observer.disconnect();
      }
      window.addEventListener('resize', updateSize);
      return () => window.removeEventListener('resize', updateSize);
    }, []);

    // Redraw when candidates or size change (when not spinning)
    useEffect(() => {
      if (!isSpinning) {
        drawWheel(rotationRef.current);
      }
    }, [drawWheel, isSpinning]);

    // Cleanup RAF and tick timer on unmount
    useEffect(() => {
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        if (tickTimeoutRef.current !== null) window.clearTimeout(tickTimeoutRef.current);
      };
    }, []);

    const triggerPointerTick = useCallback((progress: number) => {
      soundController.playTick(progress);
      setPointerTicking(false);
      // Force re-trigger on next animation frame
      requestAnimationFrame(() => setPointerTicking(true));
      if (tickTimeoutRef.current !== null) {
        window.clearTimeout(tickTimeoutRef.current);
      }
      tickTimeoutRef.current = window.setTimeout(() => {
        setPointerTicking(false);
      }, 115);
    }, []);

    const startSpin = useCallback(
      (excludeRestaurantId?: string) => {
        if (isSpinning || candidates.length === 0) return;

        soundController.unlock();

        // Single candidate -> immediately open result modal indicating sole option
        if (candidates.length === 1) {
          soundController.playResultChime();
          onSpinComplete(candidates[0], true);
          return;
        }

        const count = candidates.length;
        const arc = TWO_PI / count;

        // Pick target sector avoiding the previous winner when possible
        let eligibleIndices = candidates.map((_, idx) => idx);
        if (excludeRestaurantId && count >= 2) {
          const filtered = eligibleIndices.filter(
            (idx) => candidates[idx].id !== excludeRestaurantId
          );
          if (filtered.length > 0) {
            eligibleIndices = filtered;
          }
        }

        const targetIndex = eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)];
        // Safe interior point within target sector so pointer never lands on a hairline
        const sectorFraction = 0.18 + Math.random() * 0.64;
        const targetLocalAngle = (targetIndex + sectorFraction) * arc;
        const desiredModRotation = normalizeAngle(POINTER_ANGLE - targetLocalAngle);

        const startRotation = rotationRef.current;
        const currentMod = normalizeAngle(startRotation);
        const alignmentDelta = normalizeAngle(desiredModRotation - currentMod);

        // At least 5 full turns (5 or 6 turns)
        const extraTurns = 5 + Math.floor(Math.random() * 2);
        const totalDelta = extraTurns * TWO_PI + alignmentDelta;
        const targetRotation = startRotation + totalDelta;

        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (prefersReducedMotion) {
          rotationRef.current = targetRotation;
          drawWheel(targetRotation);
          const winningIndex = getPointerIndex(targetRotation, count);
          soundController.playResultChime();
          onSpinComplete(candidates[winningIndex], false);
          return;
        }

        // Duration strictly between 3.6s and 4.3s
        const duration = 3600 + Math.random() * 700;
        const startTime = performance.now();
        lastSectorRef.current = getPointerIndex(startRotation, count);

        onSpinStart();

        const step = (now: number) => {
          const elapsed = now - startTime;
          const t = Math.min(elapsed / duration, 1);
          const eased = easeOutQuart(t);
          const currentRotation = startRotation + totalDelta * eased;

          rotationRef.current = currentRotation;
          drawWheel(currentRotation);

          const sectorIdx = getPointerIndex(currentRotation, count);
          if (sectorIdx !== lastSectorRef.current && t < 1) {
            lastSectorRef.current = sectorIdx;
            triggerPointerTick(t);
          }

          if (t < 1) {
            rafRef.current = requestAnimationFrame(step);
          } else {
            rafRef.current = null;
            rotationRef.current = targetRotation;
            drawWheel(targetRotation);

            // Recompute winning index strictly from final wheel angle & 12 o'clock pointer
            const winningIndex = getPointerIndex(rotationRef.current, count);
            soundController.playResultChime();
            onSpinComplete(candidates[winningIndex], false);
          }
        };

        rafRef.current = requestAnimationFrame(step);
      },
      [candidates, drawWheel, isSpinning, onSpinComplete, onSpinStart, triggerPointerTick]
    );

    useImperativeHandle(
      ref,
      () => ({
        spin: startSpin,
      }),
      [startSpin]
    );

    const isEmpty = candidates.length === 0;

    return (
      <section className="flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
        <div
          ref={containerRef}
          className="relative flex w-full max-w-[420px] flex-col items-center justify-center pt-4"
        >
          {/* 12 o'clock pointer */}
          <div
            className={`pointer-events-none absolute top-0 left-1/2 z-10 origin-top -translate-x-1/2 ${
              pointerTicking ? 'animate-pointer-tick' : ''
            }`}
            aria-hidden="true"
          >
            <svg width="34" height="38" viewBox="0 0 34 38" fill="none">
              <path
                d="M17 36L4 12C2.2 8.7 4.6 4.5 8.4 4.5H25.6C29.4 4.5 31.8 8.7 30 12L17 36Z"
                fill="#2A211B"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="12" r="4" fill="#F2A93B" />
            </svg>
          </div>

          <canvas
            ref={canvasRef}
            style={{ width: `${canvasSize}px`, height: `${canvasSize}px` }}
            className="block select-none"
            aria-label={`餐廳抽選轉盤，目前共 ${candidates.length} 間候選餐廳`}
          />
        </div>

        {/* Empty state or primary Spin action */}
        <div className="mt-6 flex w-full max-w-sm flex-col items-center gap-3">
          {isEmpty ? (
            <div className="w-full rounded-xl bg-[var(--surface-subtle)] px-4 py-4 text-center">
              <p className="text-sm font-medium text-[var(--foreground)]">
                沒有符合條件的餐廳，請放寬篩選條件
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
              >
                一鍵重設篩選條件
              </button>
            </div>
          ) : null}

          <button
            type="button"
            disabled={isSpinning || isEmpty}
            onClick={() => startSpin()}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-6 py-3 text-base font-bold text-white transition-all duration-150 hover:bg-[var(--primary-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#DFD4C6] disabled:text-[#8E7F71] disabled:active:scale-100"
          >
            <RotateCw
              className={`h-5 w-5 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">
              {isSpinning
                ? '轉盤旋轉中…'
                : candidates.length === 1
                ? '查看唯一推薦'
                : '開始旋轉！'}
            </span>
          </button>

          {!isEmpty && !isSpinning ? (
            <p className="text-xs text-[var(--muted)] tabular-nums">
              {candidates.length === 1
                ? '目前僅剩 1 間符合條件，點擊後將直接揭曉'
                : `共 ${candidates.length} 間均分轉盤機率，點擊後立即抽選`}
            </p>
          ) : null}
        </div>
      </section>
    );
  }
);
