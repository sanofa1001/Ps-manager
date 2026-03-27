import { IPC } from '../../common/constants';
import type { DebtRow, ProductRow, ReportsSummary, SessionHistoryRow } from '../types';

async function invoke<T>(channel: string, args?: unknown): Promise<T> {
  const res = (await window.ipcRenderer.invoke(channel, args)) as {
    code?: number;
    msg?: T;
  };
  if (res && typeof res === 'object' && 'code' in res) {
    if (res.code === 0) {
      const m = res.msg;
      throw new Error(
        typeof m === 'string' ? m : m instanceof Error ? m.message : 'خطأ غير معروف'
      );
    }
    if (res.code === 1) {
      return res.msg as T;
    }
  }
  throw new Error('استجابة غير صالحة');
}

export const pricingApi = {
  get: () => invoke<Record<string, { single: number; dual: number }>>(IPC.getPricingSettings),
  set: (prices: Record<string, { single: number; dual: number }>) =>
    invoke<void>(IPC.setPricingSettings, { prices }),
};

export const productsApi = {
  list: () => invoke<ProductRow[]>(IPC.productsList),
  upsert: (p: {
    ProductID?: number;
    name: string;
    price: number;
    quantity: number;
    category?: string | null;
  }) => invoke<void>(IPC.productUpsert, p),
  remove: (ProductID: number) => invoke<void>(IPC.productDelete, { ProductID }),
};

export const debtsApi = {
  list: () => invoke<DebtRow[]>(IPC.debtsList),
  add: (args: { customerName: string; phone?: string; amount: number; reason: string }) =>
    invoke<{ DebtID: number }>(IPC.debtAdd, args),
  markPaid: (DebtID: number) => invoke<void>(IPC.debtMarkPaid, { DebtID }),
  remove: (DebtID: number) => invoke<void>(IPC.debtDelete, { DebtID }),
};

export const posApi = {
  createInvoice: (args: {
    session_cost: number;
    lines: { productId: number; qty: number }[];
    play_station_id: number | null;
    session_id: number | null;
    payment_type: 'cash' | 'debt';
    customer_name?: string;
    phone?: string;
  }) =>
    invoke<{ invoiceId: number; debtId?: number; total: number; lowStock: { name: string; quantity: number }[] }>(
      IPC.posCreateInvoice,
      args
    ),
};

export const sessionsApi = {
  history: () => invoke<SessionHistoryRow[]>(IPC.sessionsHistory),
  getActive: (PlayStationID: number) =>
    invoke<{ SessionID: number } | null>(IPC.getActiveSession, { PlayStationID }),
};

export const reportsApi = {
  summary: (date?: string) => invoke<ReportsSummary>(IPC.reportsSummary, { date }),
};

export const devicesApi = {
  setStatus: (PlayStationID: number, status: 'available' | 'busy' | 'maintenance') =>
    invoke<void>(IPC.setDeviceStatus, { PlayStationID, status }),
  getTimer: (PlayStationID: number) =>
    invoke<{ elapsedSeconds: number; isPaused: boolean; deviceStatus: string }>(IPC.getDeviceTimer, {
      PlayStationID,
    }),
  timerPause: (PlayStationID: number) => invoke<void>(IPC.timerPause, { PlayStationID }),
  timerResume: (PlayStationID: number) => invoke<void>(IPC.timerResume, { PlayStationID }),
  timerStart: (PlayStationID: number) => invoke<void>(IPC.timerStart, { PlayStationID }),
};

export const notifyApi = {
  tick: () =>
    invoke<
      {
        type: string;
        PlayStationID: number;
        PlayStationName?: string;
        minutes: number;
        sessionId?: number;
      }[]
    >(IPC.notifyTick),
};
