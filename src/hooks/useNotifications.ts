import { useEffect } from 'react';
import toast from 'react-hot-toast';

import { notifyApi } from '../services/api';

export function useAppNotifications() {
  useEffect(() => {
    const onAppNotify = (_e: unknown, p: { type: string; title: string; body: string }) => {
      const icon = p.type === 'debt-created' ? '🧾' : '🥤';
      toast(`${p.title}: ${p.body}`, { icon });
    };

    const onSessionEnded = (
      _: unknown,
      p: { PlayStationID: number; PlayStationName: string }
    ) => {
      toast.success(`انتهت جلسة الجهاز ${p.PlayStationName}`);
    };

    window.ipcRenderer.on('app-notification', onAppNotify);
    window.ipcRenderer.on('session-ended', onSessionEnded);

    const interval = setInterval(async () => {
      try {
        const alerts = await notifyApi.tick();
        for (const a of alerts) {
          if (a.type === 'session-hour') {
            toast(`تذكير: الجلسة وصلت ساعة — ${a.PlayStationName}`, { icon: '⏱️' });
          }
        }
      } catch {
        /* ignore */
      }
    }, 45_000);

    return () => {
      clearInterval(interval);
      window.ipcRenderer.removeListener('app-notification', onAppNotify);
      window.ipcRenderer.removeListener('session-ended', onSessionEnded);
    };
  }, []);
}
