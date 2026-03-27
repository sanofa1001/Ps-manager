import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Header from '../components/Header';
import { sessionsApi } from '../services/api';
import type { SessionHistoryRow } from '../types';

function SessionsHistoryPage() {
  const [rows, setRows] = useState<SessionHistoryRow[]>([]);

  const load = useCallback(async () => {
    try {
      const r = await sessionsApi.history();
      setRows(r);
    } catch {
      toast.error('تعذر تحميل الجلسات');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg">
        <div className="mb-2 text-center">
          <h1 className="text-3xl font-semibold text-white">سجل الجلسات</h1>
          <p className="text-neutral-600 text-lg m-2">المدة والتكلفة المحفوظة</p>
        </div>
      </Header>
      <div className="flex-grow overflow-y-auto bg-gradient-to-t to-black from-neutral-900 rounded-t-none rounded-b-lg p-2">
        <div className="overflow-x-auto">
          <table className="table table-zebra w-full text-right text-white text-sm">
            <thead>
              <tr className="text-neutral-400">
                <th>الجهاز</th>
                <th>النوع</th>
                <th>اللاعبون</th>
                <th>البداية</th>
                <th>النهاية</th>
                <th>الدقائق</th>
                <th>التكلفة</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.SessionID}>
                  <td>{s.PlayStationName ?? s.PlayStationID}</td>
                  <td>{s.PlayStationType ?? '—'}</td>
                  <td>{s.PlayersNumber}</td>
                  <td className="whitespace-nowrap">{s.StartTime}</td>
                  <td className="whitespace-nowrap">{s.EndTime}</td>
                  <td>{s.DurationMinutes != null ? Number(s.DurationMinutes).toFixed(1) : '—'}</td>
                  <td>{s.SessionCost != null ? Number(s.SessionCost).toFixed(2) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default SessionsHistoryPage;
