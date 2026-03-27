import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import Header from '../components/Header';
import Button from '../components/Button';
import type { DebtRow } from '../types';
import { debtsApi } from '../services/api';

type DebtFilter = 'all' | 'paid' | 'unpaid';

function StatusBadge({ status }: { status: DebtRow['status'] }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex rounded-md border border-green-800/80 bg-green-900/40 px-2 py-0.5 text-xs text-green-400">
        مدفوع
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-md border border-red-800/80 bg-red-900/40 px-2 py-0.5 text-xs text-red-400">
      غير مدفوع
    </span>
  );
}

function DebtsPage() {
  const [debts, setDebts] = useState<DebtRow[]>([]);
  const [filter, setFilter] = useState<DebtFilter>('all');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('session');

  const load = useCallback(async () => {
    try {
      const rows = await debtsApi.list();
      setDebts(rows);
    } catch {
      toast.error('تعذر تحميل الديون');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    let rows = debts;
    if (filter === 'paid') rows = rows.filter((d) => d.status === 'paid');
    if (filter === 'unpaid') rows = rows.filter((d) => d.status === 'unpaid');
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((d) => d.customerName.toLowerCase().includes(q));
    }
    return rows;
  }, [debts, filter, search]);

  const unpaidTotal = useMemo(
    () => debts.filter((d) => d.status === 'unpaid').reduce((s, d) => s + d.amount, 0),
    [debts]
  );

  const addDebt = async () => {
    const n = name.trim();
    const a = parseFloat(amount);
    if (!n || Number.isNaN(a) || a <= 0) {
      toast.error('أدخل اسماً صالحاً ومبلغاً أكبر من صفر');
      return;
    }
    try {
      await debtsApi.add({
        customerName: n,
        amount: a,
        reason,
      });
      toast.success('تمت إضافة الدين');
      setName('');
      setAmount('');
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطأ');
    }
  };

  const markPaid = async (id: number) => {
    try {
      await debtsApi.markPaid(id);
      toast.success('تم تسديد الدين');
      load();
    } catch {
      toast.error('خطأ');
    }
  };

  const removeDebt = async (d: DebtRow) => {
    if (!window.confirm(`حذف دين «${d.customerName}»؟`)) return;
    try {
      await debtsApi.remove(d.DebtID);
      toast.success('تم حذف الدين');
      load();
    } catch {
      toast.error('تعذر الحذف');
    }
  };

  const input = 'p-2.5 bg-neutral-800 rounded-lg text-white w-full border border-neutral-700/80';

  const filterBtn = (f: DebtFilter, label: string) => (
    <Button
      type="button"
      className={`!w-auto !max-w-none !rounded-lg !px-4 !py-2 !text-sm ${
        filter === f ? 'bg-blue-700 hover:bg-blue-600' : 'bg-neutral-800 hover:bg-neutral-700'
      }`}
      onClick={() => setFilter(f)}
    >
      {label}
    </Button>
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg shrink-0">
        <div className="mb-2 text-center">
          <h1 className="text-3xl font-semibold text-white">الديون</h1>
          <p className="text-neutral-600 text-lg m-2">إجمالي غير المسدد: {unpaidTotal.toFixed(2)}</p>
        </div>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-t to-black from-neutral-900 rounded-t-none rounded-b-lg p-3 md:p-4">
        <div className="mx-auto mb-4 max-w-xl space-y-3 rounded-lg border border-neutral-800 bg-neutral-950/40 p-4">
          <h2 className="text-lg font-semibold text-neutral-400">إضافة دين</h2>
          <label className="block text-sm text-neutral-500">اسم العميل</label>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
          <label className="block text-sm text-neutral-500">المبلغ</label>
          <input
            type="number"
            min={0}
            step={0.5}
            className={input}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <label className="block text-sm text-neutral-500">السبب</label>
          <select className={input} value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="session">جلسة</option>
            <option value="products">منتجات</option>
            <option value="mixed">مختلط</option>
          </select>
          <Button className="bg-green-700" onClick={addDebt}>
            حفظ
          </Button>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <input
            className={`${input} max-w-xs flex-1 min-w-[160px]`}
            placeholder="بحث بالاسم"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {filterBtn('all', 'الكل')}
            {filterBtn('paid', 'مدفوع')}
            {filterBtn('unpaid', 'غير مدفوع')}
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-neutral-800">
          <table className="table w-full border-collapse text-right text-white">
            <thead className="bg-neutral-900/90">
              <tr className="text-neutral-400 text-sm">
                <th className="px-3 py-3">الاسم</th>
                <th className="px-3 py-3">المبلغ</th>
                <th className="px-3 py-3">السبب</th>
                <th className="px-3 py-3">التاريخ</th>
                <th className="px-3 py-3">الحالة</th>
                <th className="px-3 py-3 w-[1%]">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.DebtID} className="border-t border-neutral-800 hover:bg-neutral-800/30">
                  <td className="px-3 py-2">{d.customerName}</td>
                  <td className="px-3 py-2 tabular-nums">{d.amount.toFixed(2)}</td>
                  <td className="px-3 py-2 text-neutral-400 text-sm">{d.reason}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-sm text-neutral-500">{d.date}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-2 justify-end">
                      {d.status === 'unpaid' && (
                        <Button
                          className="!w-auto !py-2 !px-3 !text-sm !rounded-lg bg-green-700"
                          onClick={() => markPaid(d.DebtID)}
                        >
                          تسديد
                        </Button>
                      )}
                      <Button
                        className="!w-auto !py-2 !px-3 !text-sm !rounded-lg bg-red-900/80"
                        onClick={() => removeDebt(d)}
                      >
                        حذف
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="py-12 text-center text-neutral-500">لا توجد ديون مطابقة</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default DebtsPage;
