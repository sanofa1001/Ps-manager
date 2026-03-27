import { useEffect, useState } from 'react';

import { devicesApi } from '../services/api';

function formatElapsed(totalSec: number) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function useDeviceTimer(playStationId: number, isBusy: boolean) {
  const [label, setLabel] = useState('0:00:00');
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!isBusy) {
      setLabel('0:00:00');
      setIsPaused(false);
      return;
    }
    let cancelled = false;
    const tick = async () => {
      try {
        const r = await devicesApi.getTimer(playStationId);
        if (!cancelled) {
          setLabel(formatElapsed(r.elapsedSeconds));
          setIsPaused(r.isPaused);
        }
      } catch {
        /* ignore */
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [playStationId, isBusy]);

  return { label, isPaused };
}
