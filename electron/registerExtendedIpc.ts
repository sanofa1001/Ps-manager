import moment from 'moment';
import { BrowserWindow, ipcMain } from 'electron';

import { Sql, LOW_STOCK_THRESHOLD } from './sqlite3';
import { IPC } from '../common/constants';

type DeviceStatus = 'available' | 'busy' | 'maintenance';

/** تذكير كل ساعة — يتتبع آخر ساعة أُرسل لها تنبيهاً لكل جلسة */
const sessionHourNotifyCount = new Map<number, number>();

async function getElapsedSeconds(sql: Sql, psId: number): Promise<number> {
  const row = await sql.getAsync<{
    TimerStartedAt: string | null;
    TimerPausedAt: string | null;
    TimerAccumulatedSec: number | null;
    IsTimerPaused: number | null;
  }>('SELECT TimerStartedAt, TimerPausedAt, TimerAccumulatedSec, IsTimerPaused FROM PlayStations WHERE PlayStationID = ?', [psId]);
  if (!row) return 0;
  let acc = Number(row.TimerAccumulatedSec) || 0;
  if (row.IsTimerPaused) return acc;
  if (row.TimerStartedAt) {
    acc += moment().diff(moment(row.TimerStartedAt), 'seconds');
  }
  return Math.max(0, acc);
}

export function registerExtendedIpc(sql: Sql, win: BrowserWindow | null) {
  ipcMain.handle(IPC.getActiveSession, async (_, args: { PlayStationID: number }) => {
    try {
      const row = await sql.getAsync<Record<string, unknown>>(
        'SELECT * FROM Sessions WHERE PlayStationID = ? AND EndTime IS NULL',
        [args.PlayStationID]
      );
      return { code: 1, msg: row ?? null };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.setDeviceStatus, async (_, args: { PlayStationID: number; status: DeviceStatus }) => {
    try {
      const { PlayStationID, status } = args;
      if (status === 'maintenance') {
        await sql.update(
          'PlayStations',
          `SET DeviceStatus = 'maintenance', IsAvailable = 0 WHERE PlayStationID = ${PlayStationID}`
        );
      } else if (status === 'available') {
        const active = await sql.selectOne('Sessions', `WHERE PlayStationID = ${PlayStationID} AND EndTime IS NULL`);
        if (active) {
          return { code: 0, msg: 'لا يمكن التحرير أثناء جلسة نشطة' };
        }
        await sql.update(
          'PlayStations',
          `SET DeviceStatus = 'available', IsAvailable = 1, TimerStartedAt = NULL, TimerPausedAt = NULL, TimerAccumulatedSec = 0, IsTimerPaused = 0 WHERE PlayStationID = ${PlayStationID}`
        );
      } else {
        await sql.update('PlayStations', `SET DeviceStatus = 'busy' WHERE PlayStationID = ${PlayStationID}`);
      }
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.timerStart, async (_, args: { PlayStationID: number }) => {
    try {
      const { PlayStationID } = args;
      const now = moment().format('YYYY-MM-DD HH:mm:ss');
      await sql.update(
        'PlayStations',
        `SET TimerStartedAt = '${now}', IsTimerPaused = 0, TimerPausedAt = NULL WHERE PlayStationID = ${PlayStationID}`
      );
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.timerPause, async (_, args: { PlayStationID: number }) => {
    try {
      const { PlayStationID } = args;
      const row = await sql.getAsync<{
        TimerStartedAt: string | null;
        TimerAccumulatedSec: number | null;
        IsTimerPaused: number | null;
      }>('SELECT TimerStartedAt, TimerAccumulatedSec, IsTimerPaused FROM PlayStations WHERE PlayStationID = ?', [PlayStationID]);
      if (!row || row.IsTimerPaused) return { code: 1 };
      let acc = Number(row.TimerAccumulatedSec) || 0;
      if (row.TimerStartedAt) {
        acc += moment().diff(moment(row.TimerStartedAt), 'seconds');
      }
      const pausedAt = moment().format('YYYY-MM-DD HH:mm:ss');
      await sql.runSql(
        'UPDATE PlayStations SET TimerAccumulatedSec = ?, IsTimerPaused = 1, TimerPausedAt = ?, TimerStartedAt = NULL WHERE PlayStationID = ?',
        [acc, pausedAt, PlayStationID]
      );
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.timerResume, async (_, args: { PlayStationID: number }) => {
    try {
      const { PlayStationID } = args;
      const now = moment().format('YYYY-MM-DD HH:mm:ss');
      await sql.runSql(
        'UPDATE PlayStations SET TimerStartedAt = ?, IsTimerPaused = 0, TimerPausedAt = NULL WHERE PlayStationID = ?',
        [now, PlayStationID]
      );
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.getDeviceTimer, async (_, args: { PlayStationID: number }) => {
    try {
      const sec = await getElapsedSeconds(sql, args.PlayStationID);
      const row = await sql.getAsync<{ IsTimerPaused: number | null; DeviceStatus: string | null }>(
        'SELECT IsTimerPaused, DeviceStatus FROM PlayStations WHERE PlayStationID = ?',
        [args.PlayStationID]
      );
      return {
        code: 1,
        msg: {
          elapsedSeconds: sec,
          isPaused: Boolean(row?.IsTimerPaused),
          deviceStatus: row?.DeviceStatus ?? 'available',
        },
      };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.productsList, async () => {
    try {
      const rows = await sql.allAsync<Record<string, unknown>>('SELECT * FROM products ORDER BY name ASC');
      return { code: 1, msg: rows };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(
    IPC.productUpsert,
    async (
      _,
      args: { ProductID?: number; name: string; price: number; quantity: number; category?: string | null }
    ) => {
      try {
        const { ProductID, name, price, quantity } = args;
        const category = args.category?.trim() ? args.category.trim() : null;
        if (ProductID) {
          await sql.runSql('UPDATE products SET name = ?, price = ?, quantity = ?, category = ? WHERE ProductID = ?', [
            name,
            price,
            quantity,
            category,
            ProductID,
          ]);
        } else {
          await sql.insertReturningId('products', { name, price, quantity, category });
        }
        return { code: 1 };
      } catch (e) {
        return { code: 0, msg: e };
      }
    }
  );

  ipcMain.handle(IPC.productDelete, async (_, args: { ProductID: number }) => {
    try {
      await sql.runSql('DELETE FROM products WHERE ProductID = ?', [args.ProductID]);
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(
    IPC.posCreateInvoice,
    async (
      _,
      args: {
        session_cost: number;
        lines: { productId: number; qty: number }[];
        play_station_id: number | null;
        session_id: number | null;
        payment_type: 'cash' | 'debt';
        customer_name?: string;
        phone?: string;
      }
    ) => {
      try {
        const { session_cost, lines, play_station_id, session_id, payment_type, customer_name, phone } = args;
        let products_total = 0;
        const lineDetails: { product_id: number; qty: number; unit_price: number; line_total: number }[] = [];

        for (const line of lines) {
          const p = await sql.getAsync<{ price: number; quantity: number; name: string }>(
            'SELECT price, quantity, name FROM products WHERE ProductID = ?',
            [line.productId]
          );
          if (!p) continue;
          if (p.quantity < line.qty) {
            return { code: 0, msg: `الكمية غير كافية: ${p.name}` };
          }
          const lineTotal = p.price * line.qty;
          products_total += lineTotal;
          lineDetails.push({
            product_id: line.productId,
            qty: line.qty,
            unit_price: p.price,
            line_total: lineTotal,
          });
        }

        const total = session_cost + products_total;
        const created_at = moment().format('YYYY-MM-DD HH:mm:ss');
        const invoiceId = await sql.insertReturningId('invoices', {
          created_at,
          session_cost,
          products_total,
          total,
          play_station_id: play_station_id ?? null,
          session_id: session_id ?? null,
          payment_type,
          customer_name: customer_name ?? null,
          phone: phone ?? null,
        });

        for (const ld of lineDetails) {
          await sql.insertReturningId('invoice_items', {
            invoice_id: invoiceId,
            product_id: ld.product_id,
            qty: ld.qty,
            unit_price: ld.unit_price,
            line_total: ld.line_total,
          });
          await sql.runSql('UPDATE products SET quantity = quantity - ? WHERE ProductID = ?', [ld.qty, ld.product_id]);
        }

        let debtId: number | undefined;
        if (payment_type === 'debt') {
          if (!customer_name?.trim()) {
            return { code: 0, msg: 'اسم العميل مطلوب للدين' };
          }
          let reason = 'mixed';
          if (session_cost > 0 && products_total === 0) reason = 'session';
          else if (session_cost === 0 && products_total > 0) reason = 'products';
          debtId = await sql.insertReturningId('debts', {
            customerName: customer_name.trim(),
            phone: phone?.trim() || null,
            amount: total,
            reason,
            date: created_at,
            status: 'unpaid',
            invoice_id: invoiceId,
          });
          if (win) {
            win.webContents.send('app-notification', {
              type: 'debt-created',
              title: 'دين جديد',
              body: `${customer_name}: ${total.toFixed(2)}`,
            });
          }
        }

        const low: { name: string; quantity: number }[] = [];
        const seen = new Set<number>();
        for (const ld of lineDetails) {
          if (seen.has(ld.product_id)) continue;
          seen.add(ld.product_id);
          const pr = await sql.getAsync<{ name: string; quantity: number }>(
            'SELECT name, quantity FROM products WHERE ProductID = ?',
            [ld.product_id]
          );
          if (!pr) continue;
          if (pr.quantity <= 0) {
            low.push(pr);
            if (win) {
              win.webContents.send('app-notification', {
                type: 'stock-out',
                title: 'نفاد المخزون',
                body: pr.name,
              });
            }
          } else if (pr.quantity <= LOW_STOCK_THRESHOLD) {
            low.push(pr);
            if (win) {
              win.webContents.send('app-notification', {
                type: 'stock-low',
                title: 'مخزون منخفض',
                body: `${pr.name} (${pr.quantity})`,
              });
            }
          }
        }

        return { code: 1, msg: { invoiceId, debtId, total, lowStock: low } };
      } catch (e) {
        return { code: 0, msg: e };
      }
    }
  );

  ipcMain.handle(IPC.debtsList, async () => {
    try {
      const rows = await sql.allAsync<Record<string, unknown>>(
        'SELECT * FROM debts ORDER BY date DESC'
      );
      return { code: 1, msg: rows };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(
    IPC.debtAdd,
    async (
      _,
      args: { customerName: string; phone?: string; amount: number; reason: string }
    ) => {
      try {
        const date = moment().format('YYYY-MM-DD HH:mm:ss');
        const id = await sql.insertReturningId('debts', {
          customerName: args.customerName,
          phone: args.phone ?? null,
          amount: args.amount,
          reason: args.reason,
          date,
          status: 'unpaid',
          invoice_id: null,
        });
        if (win) {
          win.webContents.send('app-notification', {
            type: 'debt-created',
            title: 'دين جديد',
            body: `${args.customerName}: ${args.amount.toFixed(2)}`,
          });
        }
        return { code: 1, msg: { DebtID: id } };
      } catch (e) {
        return { code: 0, msg: e };
      }
    }
  );

  ipcMain.handle(IPC.debtMarkPaid, async (_, args: { DebtID: number }) => {
    try {
      await sql.update('debts', `SET status = 'paid' WHERE DebtID = ${args.DebtID}`);
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.debtDelete, async (_, args: { DebtID: number }) => {
    try {
      await sql.runSql('DELETE FROM debts WHERE DebtID = ?', [args.DebtID]);
      return { code: 1 };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.sessionsHistory, async () => {
    try {
      const rows = await sql.allAsync<Record<string, unknown>>(
        `SELECT s.*, p.PlayStationName, p.PlayStationType
         FROM Sessions s
         LEFT JOIN PlayStations p ON p.PlayStationID = s.PlayStationID
         WHERE s.EndTime IS NOT NULL
         ORDER BY s.EndTime DESC`
      );
      return { code: 1, msg: rows };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.reportsSummary, async (_, args: { date?: string }) => {
    try {
      const day = args?.date || moment().format('YYYY-MM-DD');
      const dayLike = `${day}%`;

      const cashRow = await sql.getAsync<{ s: number }>(
        `SELECT COALESCE(SUM(total), 0) as s FROM invoices WHERE payment_type = 'cash' AND created_at LIKE ?`,
        [dayLike]
      );
      const dailyIncome = cashRow?.s ?? 0;

      const sessionsToday = await sql.getAsync<{ c: number }>(
        `SELECT COUNT(*) as c FROM Sessions WHERE EndTime IS NOT NULL AND EndTime LIKE ?`,
        [dayLike]
      );

      const productSales = await sql.getAsync<{ s: number }>(
        `SELECT COALESCE(SUM(products_total), 0) as s FROM invoices WHERE created_at LIKE ?`,
        [dayLike]
      );

      const unpaid = await sql.getAsync<{ s: number }>(
        `SELECT COALESCE(SUM(amount), 0) as s FROM debts WHERE status = 'unpaid'`
      );

      const totalSessionsAll = await sql.getAsync<{ c: number }>(
        `SELECT COUNT(*) as c FROM Sessions WHERE EndTime IS NOT NULL`
      );

      const topDevice = await sql.getAsync<{ PlayStationName: string; cnt: number }>(
        `SELECT p.PlayStationName as PlayStationName, COUNT(*) as cnt
         FROM Sessions s
         JOIN PlayStations p ON p.PlayStationID = s.PlayStationID
         WHERE s.EndTime IS NOT NULL AND s.EndTime LIKE ?
         GROUP BY s.PlayStationID
         ORDER BY cnt DESC
         LIMIT 1`,
        [dayLike]
      );

      const topProduct = await sql.getAsync<{ name: string; total_qty: number }>(
        `SELECT pr.name as name, SUM(ii.qty) as total_qty
         FROM invoice_items ii
         JOIN products pr ON pr.ProductID = ii.product_id
         JOIN invoices inv ON inv.InvoiceID = ii.invoice_id
         WHERE inv.created_at LIKE ?
         GROUP BY ii.product_id
         ORDER BY SUM(ii.qty) DESC
         LIMIT 1`,
        [dayLike]
      );

      return {
        code: 1,
        msg: {
          dailyIncome,
          sessionsToday: sessionsToday?.c ?? 0,
          productSales: productSales?.s ?? 0,
          unpaidDebtsTotal: unpaid?.s ?? 0,
          totalSessionsAllTime: totalSessionsAll?.c ?? 0,
          topDeviceName: topDevice?.PlayStationName ?? null,
          topDeviceSessions: topDevice?.cnt ?? 0,
          topProductName: topProduct?.name ?? null,
          topProductQty: topProduct?.total_qty ?? 0,
        },
      };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });

  ipcMain.handle(IPC.notifyTick, async () => {
    try {
      const active = await sql.allAsync<{
        SessionID: number;
        PlayStationID: number;
        StartTime: string;
        PlayStationName: string;
      }>(
        `SELECT s.SessionID, s.PlayStationID, s.StartTime, p.PlayStationName
         FROM Sessions s
         JOIN PlayStations p ON p.PlayStationID = s.PlayStationID
         WHERE s.EndTime IS NULL`
      );
      const alerts: {
        type: string;
        PlayStationID: number;
        PlayStationName: string;
        minutes: number;
        sessionId: number;
      }[] = [];
      for (const s of active) {
        const mins = moment().diff(moment(s.StartTime), 'minutes');
        const hours = Math.floor(mins / 60);
        if (hours < 1) continue;
        const prev = sessionHourNotifyCount.get(s.SessionID) ?? 0;
        if (hours > prev) {
          sessionHourNotifyCount.set(s.SessionID, hours);
          alerts.push({
            type: 'session-hour',
            PlayStationID: s.PlayStationID,
            PlayStationName: s.PlayStationName,
            minutes: mins,
            sessionId: s.SessionID,
          });
        }
      }
      return { code: 1, msg: alerts };
    } catch (e) {
      return { code: 0, msg: e };
    }
  });
}
