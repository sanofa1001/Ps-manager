import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import Header from '../components/Header';
import Button from '../components/Button';
import { IPC } from '../../common/constants';
import type { Playstation } from '../types';
import { posApi, productsApi, sessionsApi } from '../services/api';

type CartLine = { productId: number; name: string; price: number; qty: number };

function PosPage() {
  const [playstations, setPlaystations] = useState<Playstation[]>([]);
  const [products, setProducts] = useState<
    { ProductID: number; name: string; price: number; quantity: number }[]
  >([]);
  const [selectedPs, setSelectedPs] = useState<number | ''>('');
  const [sessionCost, setSessionCost] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');

  const loadPs = useCallback(async () => {
    const res = await window.ipcRenderer.invoke(IPC.getAllPlaystations);
    if (Array.isArray(res)) setPlaystations(res as Playstation[]);
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const rows = await productsApi.list();
      setProducts(rows);
    } catch {
      toast.error('تعذر تحميل المنتجات');
    }
  }, []);

  useEffect(() => {
    loadPs();
    loadProducts();
  }, [loadPs, loadProducts]);

  const refreshSessionCost = useCallback(async () => {
    if (selectedPs === '') {
      setSessionCost(0);
      return;
    }
    const res = await window.ipcRenderer.invoke(IPC.getSession, { PlayStationID: selectedPs });
    if (res.code === 1 && res.msg?.totalAmount) {
      setSessionCost(parseFloat(String(res.msg.totalAmount)) || 0);
    } else {
      setSessionCost(0);
    }
  }, [selectedPs]);

  useEffect(() => {
    refreshSessionCost();
    const t = setInterval(refreshSessionCost, 1000);
    return () => clearInterval(t);
  }, [refreshSessionCost]);

  const productsTotal = useMemo(
    () => cart.reduce((s, l) => s + l.price * l.qty, 0),
    [cart]
  );
  const total = sessionCost + productsTotal;

  const stockFor = (productId: number) => products.find((x) => x.ProductID === productId)?.quantity ?? 0;

  const addProduct = (p: (typeof products)[0]) => {
    if (p.quantity <= 0) {
      toast.error('المنتج غير متوفر');
      return;
    }
    setCart((prev) => {
      const i = prev.findIndex((x) => x.productId === p.ProductID);
      if (i >= 0) {
        const next = [...prev];
        if (next[i].qty >= p.quantity) {
          toast.error('الكمية غير كافية في المخزون');
          return prev;
        }
        next[i] = { ...next[i], qty: next[i].qty + 1 };
        return next;
      }
      return [...prev, { productId: p.ProductID, name: p.name, price: p.price, qty: 1 }];
    });
  };

  const inc = (productId: number) => {
    const p = products.find((x) => x.ProductID === productId);
    if (!p) return;
    setCart((prev) => {
      const line = prev.find((l) => l.productId === productId);
      if (!line) return prev;
      if (line.qty >= p.quantity) {
        toast.error('الكمية غير كافية');
        return prev;
      }
      return prev.map((l) => (l.productId === productId ? { ...l, qty: l.qty + 1 } : l));
    });
  };

  const dec = (productId: number) => {
    setCart((prev) => {
      const line = prev.find((l) => l.productId === productId);
      if (!line) return prev;
      if (line.qty <= 1) return prev.filter((l) => l.productId !== productId);
      return prev.map((l) => (l.productId === productId ? { ...l, qty: l.qty - 1 } : l));
    });
  };

  const removeLine = (productId: number) => {
    setCart((c) => c.filter((l) => l.productId !== productId));
  };

  const activeSessionId = async (): Promise<number | null> => {
    if (selectedPs === '') return null;
    try {
      const row = await sessionsApi.getActive(selectedPs);
      return row?.SessionID ?? null;
    } catch {
      return null;
    }
  };

  const checkout = async (payment: 'cash' | 'debt') => {
    if (total <= 0) {
      toast.error('أضف منتجات أو اختر جهازاً بجلسة نشطة');
      return;
    }
    if (payment === 'debt' && !customerName.trim()) {
      toast.error('أدخل اسم العميل للدين');
      return;
    }
    try {
      const session_id = await activeSessionId();
      await posApi.createInvoice({
        session_cost: sessionCost,
        lines: cart.map((l) => ({ productId: l.productId, qty: l.qty })),
        play_station_id: selectedPs === '' ? null : selectedPs,
        session_id,
        payment_type: payment,
        customer_name: customerName.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      toast.success(payment === 'cash' ? 'تم إتمام البيع بنجاح' : 'تم تسجيل البيع كدين');
      setCart([]);
      setCustomerName('');
      setPhone('');
      loadProducts();
      loadPs();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطأ');
    }
  };

  const commonInput = 'p-2.5 bg-neutral-800 rounded-lg text-white w-full border border-neutral-700/80';

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg shrink-0">
        <div className="mb-2 text-center">
          <h1 className="text-3xl font-semibold text-white">نقطة البيع</h1>
          <p className="text-neutral-600 text-lg m-2">منتجات + تكلفة جلسة مرتبطة بالجهاز</p>
        </div>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-t to-black from-neutral-900 rounded-t-none rounded-b-lg p-3 md:p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-neutral-400 text-sm">الجهاز (لتكلفة الجلسة الحية)</label>
            <select
              className={`select select-bordered ${commonInput}`}
              value={selectedPs}
              onChange={(e) => setSelectedPs(e.target.value === '' ? '' : Number(e.target.value))}
            >
              <option value="">— بدون —</option>
              {playstations.map((ps) => (
                <option key={ps.PlayStationID} value={ps.PlayStationID}>
                  {ps.PlayStationName}
                </option>
              ))}
            </select>
            <p className="text-neutral-500 text-xs">تُحدَّث كل ثانية عند وجود جلسة</p>
            <label className="text-neutral-400 text-sm">تكلفة الجلسة (قابلة للتعديل)</label>
            <input
              type="number"
              min={0}
              step={0.5}
              className={commonInput}
              value={sessionCost}
              onChange={(e) => setSessionCost(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-neutral-400 text-sm">اسم العميل (للدين فقط)</label>
            <input
              className={commonInput}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <label className="text-neutral-400 text-sm">الهاتف (اختياري)</label>
            <input className={commonInput} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>

        <h2 className="mt-6 text-xl font-semibold text-neutral-500">المنتجات</h2>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <button
              key={p.ProductID}
              type="button"
              onClick={() => addProduct(p)}
              className="rounded-lg border border-neutral-700 bg-neutral-800 p-3 text-right hover:bg-neutral-700"
            >
              <div className="truncate font-medium text-white">{p.name}</div>
              <div className="text-sm text-neutral-400">
                {p.price.toFixed(2)} — متبقي {p.quantity}
              </div>
            </button>
          ))}
        </div>

        <h2 className="mt-6 text-xl font-semibold text-neutral-500">السلة</h2>
        <div className="mt-2 space-y-2">
          {cart.length === 0 && <p className="text-neutral-600">السلة فارغة</p>}
          {cart.map((l) => (
            <div
              key={l.productId}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900/80 p-3"
            >
              <span className="min-w-0 flex-1 font-medium text-white">{l.name}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded bg-neutral-700 px-3 py-1 text-white hover:bg-neutral-600"
                  onClick={() => dec(l.productId)}
                >
                  −
                </button>
                <span className="w-8 text-center tabular-nums">{l.qty}</span>
                <button
                  type="button"
                  className="rounded bg-neutral-700 px-3 py-1 text-white hover:bg-neutral-600"
                  onClick={() => inc(l.productId)}
                >
                  +
                </button>
              </div>
              <span className="tabular-nums text-neutral-300">{(l.price * l.qty).toFixed(2)}</span>
              <button
                type="button"
                className="text-sm text-red-400 hover:underline"
                onClick={() => removeLine(l.productId)}
              >
                إزالة
              </button>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-2 rounded-lg border border-neutral-800 p-4 text-white">
          <div className="flex justify-between">
            <span className="text-neutral-500">جلسة</span>
            <span className="tabular-nums">{sessionCost.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">منتجات</span>
            <span className="tabular-nums">{productsTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t border-neutral-800 pt-2 text-xl font-bold">
            <span>الإجمالي</span>
            <span className="tabular-nums">{total.toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3 justify-end">
          <Button className="!w-auto min-w-[160px] bg-green-700" onClick={() => checkout('cash')}>
            إتمام البيع
          </Button>
          <Button className="!w-auto min-w-[160px] bg-amber-800/90" onClick={() => checkout('debt')}>
            تحويل إلى دين
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PosPage;
