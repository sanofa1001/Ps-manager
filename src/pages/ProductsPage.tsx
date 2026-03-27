import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';

import Header from '../components/Header';
import Button from '../components/Button';
import { productsApi } from '../services/api';
import type { ProductRow } from '../types';
import { LOW_STOCK_THRESHOLD } from '../../common/constants';

type StockLevel = 'good' | 'low' | 'out';

function getStockLevel(q: number): StockLevel {
  if (q === 0) return 'out';
  if (q >= 1 && q <= 10) return 'low';
  return 'good';
}

function StockBadge({ quantity }: { quantity: number }) {
  const level = getStockLevel(quantity);
  const map = {
    good: { label: 'جيد', className: 'bg-green-900/40 text-green-400 border border-green-800/80' },
    low: { label: 'قليل', className: 'bg-amber-900/40 text-amber-400 border border-amber-800/80' },
    out: { label: 'نفد', className: 'bg-red-900/40 text-red-400 border border-red-800/80' },
  } as const;
  const { label, className } = map[level];
  return (
    <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

function ProductsPage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await productsApi.list();
      setRows(r);
    } catch {
      toast.error('تعذر تحميل المنتجات');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const warnedLowStock = useRef<Set<number>>(new Set());
  useEffect(() => {
    for (const p of rows) {
      if (
        p.quantity > 0 &&
        p.quantity < LOW_STOCK_THRESHOLD &&
        !warnedLowStock.current.has(p.ProductID)
      ) {
        warnedLowStock.current.add(p.ProductID);
        toast(`تنبيه مخزون: ${p.name} (${p.quantity})`, { icon: '⚠️' });
      }
    }
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((p) => p.name.toLowerCase().includes(q));
  }, [rows, search]);

  const resetForm = useCallback(() => {
    setEditing(null);
    setName('');
    setPrice('');
    setQuantity('');
    setCategory('');
  }, []);

  const startEdit = useCallback((p: ProductRow) => {
    setEditing(p);
    setName(p.name);
    setPrice(String(p.price));
    setQuantity(String(p.quantity));
    setCategory(p.category ?? '');
  }, []);

  const validateAndParse = (): { name: string; price: number; quantity: number; category: string | null } | null => {
    const n = name.trim();
    if (!n) {
      toast.error('أدخل اسم المنتج');
      return null;
    }
    const p = parseFloat(price);
    if (Number.isNaN(p) || p <= 0) {
      toast.error('السعر يجب أن يكون أكبر من صفر');
      return null;
    }
    const qRaw = quantity.trim();
    if (qRaw === '') {
      toast.error('أدخل الكمية');
      return null;
    }
    const q = parseInt(qRaw, 10);
    if (Number.isNaN(q) || q < 0) {
      toast.error('الكمية يجب أن تكون رقماً صحيحاً ≥ 0');
      return null;
    }
    const cat = category.trim();
    return { name: n, price: p, quantity: q, category: cat ? cat : null };
  };

  const save = async () => {
    const parsed = validateAndParse();
    if (!parsed) return;
    try {
      await productsApi.upsert({
        ProductID: editing?.ProductID,
        name: parsed.name,
        price: parsed.price,
        quantity: parsed.quantity,
        category: parsed.category,
      });
      toast.success(editing ? 'تم التعديل' : 'تم الإضافة');
      resetForm();
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطأ');
    }
  };

  const remove = async (id: number, productName: string) => {
    if (!window.confirm(`هل تريد حذف «${productName}»؟`)) return;
    try {
      await productsApi.remove(id);
      toast.success('تم الحذف');
      if (editing?.ProductID === id) resetForm();
      load();
    } catch {
      toast.error('خطأ في الحذف');
    }
  };

  const inputClass = 'w-full max-w-[280px] p-2.5 bg-neutral-800 rounded-lg text-white border border-neutral-700/80 focus:border-neutral-500 focus:outline-none';
  const labelClass = 'block text-sm text-neutral-400 mb-1.5';

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col bg-black py-2 pe-2 ps-2">
      <Header className="rounded-lg shrink-0">
        <div className="mb-2 text-center">
          <h1 className="text-3xl font-semibold text-white">المنتجات</h1>
          <p className="text-neutral-600 text-lg m-2">إدارة المخزون والتصنيفات</p>
        </div>
      </Header>

      <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-t to-black from-neutral-900 rounded-t-none rounded-b-lg overflow-hidden">
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[7fr_3fr] gap-4 lg:gap-6 p-4 lg:p-5 min-h-0">
          {/* Table column ~70% */}
          <section className="flex min-h-0 min-w-0 flex-col gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن منتج..."
              className="w-full shrink-0 p-3 bg-neutral-800/90 rounded-lg text-white border border-neutral-700/80 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none"
              autoComplete="off"
            />

            <div className="flex-1 min-h-0 overflow-auto rounded-lg border border-neutral-800 bg-neutral-950/40">
              {filteredRows.length === 0 ? (
                <div className="flex h-full min-h-[200px] items-center justify-center px-4 text-neutral-500">
                  {rows.length === 0 ? 'لا توجد منتجات' : 'لا توجد نتائج للبحث'}
                </div>
              ) : (
                <table className="table w-full border-collapse text-right text-white">
                  <thead className="sticky top-0 z-[1] bg-neutral-900/95 backdrop-blur-sm">
                    <tr className="text-neutral-400 text-sm">
                      <th className="px-4 py-3 font-medium whitespace-nowrap">الاسم</th>
                      <th className="px-4 py-3 font-medium whitespace-nowrap">التصنيف</th>
                      <th className="px-4 py-3 font-medium whitespace-nowrap">السعر</th>
                      <th className="px-4 py-3 font-medium whitespace-nowrap">الكمية</th>
                      <th className="px-4 py-3 font-medium whitespace-nowrap">المخزون</th>
                      <th className="px-4 py-3 font-medium whitespace-nowrap w-[1%]">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((p) => (
                      <tr
                        key={p.ProductID}
                        className="border-t border-neutral-800/80 transition-colors hover:bg-neutral-800/35"
                      >
                        <td className="px-4 py-3 align-middle font-medium">{p.name}</td>
                        <td className="px-4 py-3 align-middle text-neutral-400 text-sm">
                          {p.category?.trim() ? p.category : '—'}
                        </td>
                        <td className="px-4 py-3 align-middle tabular-nums">{Number(p.price).toFixed(2)}</td>
                        <td className="px-4 py-3 align-middle tabular-nums">{p.quantity}</td>
                        <td className="px-4 py-3 align-middle">
                          <StockBadge quantity={p.quantity} />
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex flex-wrap gap-2 justify-end">
                            <Button
                              className="!w-auto !max-w-none !inline-flex !rounded-lg !py-2 !px-3 !text-sm bg-blue-700 hover:bg-blue-600 border-0"
                              onClick={() => startEdit(p)}
                            >
                              تعديل
                            </Button>
                            <Button
                              className="!w-auto !max-w-none !inline-flex !rounded-lg !py-2 !px-3 !text-sm bg-red-800 hover:bg-red-700 border-0"
                              onClick={() => remove(p.ProductID, p.name)}
                            >
                              حذف
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Form column ~30% */}
          <aside className="flex h-fit max-h-full min-h-0 w-full flex-col overflow-y-auto border border-neutral-800 rounded-lg bg-neutral-950/30 p-4 lg:p-5 lg:sticky lg:top-0 lg:self-start">
            <h2 className="text-lg font-semibold text-neutral-300 mb-4 border-b border-neutral-800 pb-2">
              {editing ? 'تعديل منتج' : 'منتج جديد'}
            </h2>
            <div className="flex flex-col gap-4">
              <div>
                <label className={labelClass} htmlFor="product-name">
                  الاسم
                </label>
                <input
                  id="product-name"
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="product-category">
                  التصنيف <span className="text-neutral-600">(اختياري)</span>
                </label>
                <input
                  id="product-category"
                  className={inputClass}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="مثال: مشروبات، سناكس"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="product-price">
                  السعر
                </label>
                <input
                  id="product-price"
                  type="number"
                  min={0}
                  step={0.5}
                  className={inputClass}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="product-qty">
                  الكمية
                </label>
                <input
                  id="product-qty"
                  type="number"
                  min={0}
                  step={1}
                  className={inputClass}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Button className="w-full bg-green-700 hover:bg-green-600" onClick={save}>
                  {editing ? 'حفظ التعديلات' : 'إضافة المنتج'}
                </Button>
                {editing && (
                  <Button className="w-full bg-neutral-700 hover:bg-neutral-600" onClick={resetForm}>
                    إلغاء التعديل
                  </Button>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ProductsPage;
