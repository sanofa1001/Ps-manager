const storage = require('electron-json-storage');

export type LegacyOrMatrixPrice =
  | { price: number }
  | { single: number; dual: number };

/** Hourly rate for session billing (فردي = 1 لاعب، ثنائي = 2) */
export function calculateHourlyPrice(PlayStationType: string, playersNumber: number): number {
  const data = storage.getSync('myData');
  const p = data?.prices?.[PlayStationType] as LegacyOrMatrixPrice | undefined;
  if (!p) return 0;

  if ('price' in p && typeof p.price === 'number') {
    if (playersNumber <= 1) return p.price;
    if (playersNumber === 2) return p.price;
    return p.price + (playersNumber >= 3 ? 5 : 0) + (playersNumber >= 4 ? 5 : 0);
  }

  const dual = playersNumber >= 2;
  return dual ? p.dual : p.single;
}

/** Default سعر/ساعة للعرض في الجدول عند إنشاء جهاز (يستخدم فردي) */
export function handleHourlyPriceChange(PlayStationType: string): number {
  try {
    const data = storage.getSync('myData');
    const p = data?.prices?.[PlayStationType] as LegacyOrMatrixPrice | undefined;
    if (!p) return 0;
    if ('price' in p && typeof p.price === 'number') return p.price;
    return p.single ?? 0;
  } catch {
    return 0;
  }
}
