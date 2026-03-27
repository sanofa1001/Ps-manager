import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Header from '../components/Header';
import { reportsApi } from '../services/api';

function ReportsPage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dailyIncome, setDailyIncome] = useState(0);
  const [sessionsToday, setSessionsToday] = useState(0);
  const [productSales, setProductSales] = useState(0);
  const [unpaidDebtsTotal, setUnpaidDebtsTotal] = useState(0);
  const [totalSessionsAllTime, setTotalSessionsAllTime] = useState(0);
  const [topDeviceName, setTopDeviceName] = useState<string | null>(null);
  const [topDeviceSessions, setTopDeviceSessions] = useState(0);
  const [topProductName, setTopProductName] = useState<string | null>(null);
  const [topProductQty, setTopProductQty] = useState(0);

  const load = useCallback(async () => {
    try {
      const r = await reportsApi.summary(date);
      setDailyIncome(r.dailyIncome);
      setSessionsToday(r.sessionsToday);
      setProductSales(r.productSales);
      setUnpaidDebtsTotal(r.unpaidDebtsTotal);
      setTotalSessionsAllTime(r.totalSessionsAllTime);
      setTopDeviceName(r.topDeviceName);
      setTopDeviceSessions(r.topDeviceSessions);
      setTopProductName(r.topProductName);
      setTopProductQty(Number(r.topProductQty) || 0);
    } catch {
      toast.error('تعذر تحميل التقرير');
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const box = 'bg-neutral-900/80 border border-neutral-800 rounded-lg p-4 text-white';

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg shrink-0">
        <div className="mb-2 text-center">
          <h1 className="text-3xl font-semibold text-white">التقارير</h1>
          <p className="text-neutral-600 text-lg m-2">ملخص يومي وإحصائيات</p>
        </div>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-t to-black from-neutral-900 rounded-t-none rounded-b-lg p-3 md:p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-neutral-400">التاريخ</label>
          <input
            type="date"
            className="p-2 bg-neutral-800 rounded-lg text-white border border-neutral-700/80"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className={box}>
            <div className="text-neutral-500 text-sm">إجمالي الدخل اليومي (نقدي)</div>
            <div className="text-2xl font-bold tabular-nums">{dailyIncome.toFixed(2)}</div>
          </div>
          <div className={box}>
            <div className="text-neutral-500 text-sm">جلسات اليوم</div>
            <div className="text-2xl font-bold">{sessionsToday}</div>
          </div>
          <div className={box}>
            <div className="text-neutral-500 text-sm">مبيعات المنتجات (اليوم)</div>
            <div className="text-2xl font-bold tabular-nums">{productSales.toFixed(2)}</div>
          </div>
          <div className={box}>
            <div className="text-neutral-500 text-sm">أكثر جهاز استخدامًا (اليوم)</div>
            <div className="text-lg font-semibold">{topDeviceName ?? '—'}</div>
            {topDeviceName && (
              <div className="text-neutral-500 text-sm mt-1">{topDeviceSessions} جلسة</div>
            )}
          </div>
          <div className={box}>
            <div className="text-neutral-500 text-sm">أكثر منتج مبيعًا (اليوم)</div>
            <div className="text-lg font-semibold">{topProductName ?? '—'}</div>
            {topProductName && (
              <div className="text-neutral-500 text-sm mt-1">{topProductQty} قطعة</div>
            )}
          </div>
          <div className={box}>
            <div className="text-neutral-500 text-sm">إجمالي الديون غير المسددة</div>
            <div className="text-2xl font-bold tabular-nums">{unpaidDebtsTotal.toFixed(2)}</div>
          </div>
          <div className={box}>
            <div className="text-neutral-500 text-sm">إجمالي الجلسات (كل الأوقات)</div>
            <div className="text-2xl font-bold">{totalSessionsAllTime}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReportsPage;
