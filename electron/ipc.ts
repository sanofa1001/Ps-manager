import moment from "moment";

import { Sql } from "./sqlite3";
import { IPC } from '../common/constants';
import { Playstation } from "../src/types";

import { calculateHourlyPrice, handleHourlyPriceChange } from '../src/functions/price';

import { BrowserWindow, ipcMain } from "electron";

const storage = require('electron-json-storage');

function ensurePricingMatrix(data: Record<string, unknown>) {
  if (!data?.prices || typeof data.prices !== 'object') {
    data.prices = {
      PS3: { single: 15, dual: 15 },
      PS4: { single: 20, dual: 25 },
      PS5: { single: 25, dual: 30 },
    };
    return data;
  }
  const prices = data.prices as Record<string, Record<string, number>>;
  for (const t of ['PS3', 'PS4', 'PS5']) {
    const p = prices[t];
    if (!p) continue;
    if (typeof (p as { price?: number }).price === 'number') {
      const v = (p as { price: number }).price;
      prices[t] = { single: v, dual: v };
    } else if (p.single != null && p.dual == null) {
      prices[t] = { single: p.single, dual: p.single };
    } else if (p.dual != null && p.single == null) {
      prices[t] = { single: p.dual, dual: p.dual };
    }
  }
  return data;
}

export class Ipc{
	constructor(
		public win: BrowserWindow,
		public sql: Sql,
	){
			async function getNextAutoIncrementedID(tableName: string): Promise<number> {
				return new Promise<number>((resolve, reject) => {
				const query = `SELECT MAX(PlayStationID) as maxID FROM ${tableName}`;
				sql.database.get(query, (err: any, row: { maxID: number }) => {
					if (err) {
					reject(err);
					} else {
					resolve(row ? row.maxID + 1 : 1);
					}
				});
				});
			}		  

			async function checkAndClearTables() {
				let sessionsCount = await sql.getCount('Sessions');
				let billingCount = await sql.getCount('Billing');
		  
				if (sessionsCount >= 50) {
				  await sql.deleteFirst40Rows('Sessions');
				  sessionsCount = 0;
				}
		  
				if (billingCount >= 50) {
				  await sql.deleteFirst40Rows('Billing');
				  billingCount = 0;
				}
			  }

			  ipcMain.handle(IPC.Delete, async (_, args) => {
				try{
					const { PlayStationName } = args;
					const res = await sql.delete('PlayStations', `WHERE PlayStationName = '${PlayStationName}' AND IsAvailable = 1`);
					return {
						code: 1,
						msg: res,
					  }
				  } catch (e) {
					return {
					  code: 0,
					  msg: e,
					}
				}
			  })

			  ipcMain.handle(IPC.Reset, async (_) => {
				try {
					await sql.runQuery('DELETE FROM invoice_items');
					await sql.runQuery('DELETE FROM invoices');
					await sql.runQuery('DELETE FROM debts');
					await sql.runQuery('DELETE FROM products');
					await sql.delete('Billing', '');
					await sql.delete('Sessions', '');
					await sql.delete('PlayStations', '');
					return {
						code: 1,
					};
				} catch (e) {
					return {
					  code: 0,
					  msg: e,
					};
				}
			  })

			  ipcMain.handle(IPC.getPass, async() => {
				try {
					const res = await storage.getSync('myData');
					const password = res.credentials.password;
					return {
						code:1,
						password,
					}
				}
				 catch (e) {
					return {
					  code: 0,
					  msg: e,
					}
				}
			  })

			  ipcMain.handle(IPC.UpdatePrice, async (_, args) => {
				try{
					const { PlayStationType, NewPrice} = args;

					storage.get('myData', function(error: any, data: { prices: Record<string, { price?: number; single?: number; dual?: number }> }) {
						if (error) throw error;

					const cur = data.prices[PlayStationType];
					if (cur && 'single' in cur) {
					  data.prices[PlayStationType] = { single: NewPrice, dual: NewPrice };
					} else {
					  data.prices[PlayStationType] = { price: NewPrice } as { price: number };
					  ensurePricingMatrix(data as Record<string, unknown>);
					}
					storage.set('myData', data, function(error: any) {
						if (error) throw error;
						console.log('Price updated successfully');
					  });
					});

					const res = await sql.update('PlayStations', `SET HourlyPrice = ${NewPrice} WHERE PlayStationType = '${PlayStationType}'`);
					return {
						code: 1,
						msg: res,
					  }
				  } catch (e) {
					console.error('Error updating price:', e);
					return {
					  code: 0,
					  msg: e,
					}
				}
			  })

			  ipcMain.handle(IPC.UpdataPassword, async (_, args) => {
				try{
					const { newPassword } = args;

					storage.get('myData', function(error: any, data: { credentials: { password: any; }; }) {
						if (error) throw error;
					
						data.credentials.password = newPassword;
					
						storage.set('myData', data, function(error: any) {
						if (error) throw error;
						console.log('Password updated successfully');
						});
					});
					
					return {
						code: 1,
					}
			  	} catch (e) {
					console.error('Error updating password:', e);
				  return {
					code: 0,
					msg: e,
				  }
			  	}
			  })


			  ipcMain.handle(IPC.getSession, async (_, args) => {
				try {
				  const { PlayStationID } = args;
				  const session = await sql.selectOne('Sessions', `WHERE PlayStationID = ${PlayStationID} AND EndTime IS NULL`) as {
					StartTime: string;
					PlayersNumber: number;
				  } | null;

				  if (!session) {
					return {
					  code: 0,
					  msg: 'لا توجد جلسة نشطة لهذا الجهاز',
					};
				  }

				  const EstimateEndTime = moment().format('YYYY-MM-DD HH:mm:ss');
				  const psRow = await sql.selectOne('PlayStations', `WHERE PlayStationID = '${PlayStationID}'`) as {
					PlayStationType: string;
				  };
				  const startTime = moment(session.StartTime);
				  const endTimeMoment = moment(EstimateEndTime);
				  const duration = moment.duration(endTimeMoment.diff(startTime));
				  const durationInMinutes = duration.asMinutes();
				  const totalAmount = (
					calculateHourlyPrice(psRow.PlayStationType, session.PlayersNumber) *
					(durationInMinutes / 60)
				  ).toFixed(2);

				  const hours = Math.floor(durationInMinutes / 60);
				  const minutes = Math.floor(durationInMinutes % 60);
				  const formattedDuration = `${hours} ساعة و ${minutes} دقيقة`;

				  return {
					code: 1,
					msg: {
					  totalAmount,
					  formattedDuration,
					},
				  };
				} catch (e) {
				  return {
					code: 0,
					msg: e,
				  };
				}
			  });
			  
			ipcMain.handle(IPC.createPlaystation, async (_, args) => {
				try {
				  const { PlayStationType } = args;
				  const HourlyPrice = handleHourlyPriceChange(PlayStationType);

				  const PlayStationName = `${PlayStationType}-R${await getNextAutoIncrementedID('PlayStations')}`;

				  const id = await sql.insertReturningId('PlayStations', {
					PlayStationType,
					PlayStationName,
					IsAvailable: 1,
					HourlyPrice,
					DeviceStatus: 'available',
				  });
				  const row = await sql.getAsync(`SELECT * FROM PlayStations WHERE PlayStationID = ?`, [id]);
				  return {
					code: 1,
					msg: row,
				  };
				} catch (e) {
				  return {
					code: 0,
					msg: e,
				  };
				}
			  })

			  ipcMain.handle(IPC.getAllPlaystations, async () => {
				try {
					const res = await sql.selectAll('PlayStations', '');
			  		return res as Playstation[];
					} catch (e) {
						return {
							code: 0,
							msg: e,
						};
					}
			  });

			  ipcMain.handle(IPC.Reserve, async (_, args) => {
				try {
				  const { PlayStationID, PlayersNumber } = args;

				  const active = await sql.selectOne(
					'Sessions',
					`WHERE PlayStationID = ${PlayStationID} AND EndTime IS NULL`
				  );
				  if (active) {
					return { code: 0, msg: 'يوجد جلسة نشطة بالفعل على هذا الجهاز' };
				  }

				  const psRow = await sql.selectOne('PlayStations', `WHERE PlayStationID = ${PlayStationID}`) as {
					DeviceStatus?: string;
				  } | null;
				  if (psRow?.DeviceStatus === 'maintenance') {
					return { code: 0, msg: 'الجهاز في الصيانة' };
				  }

				  const mode = PlayersNumber === 2 ? 2 : 1;

				  checkAndClearTables();

				  const startTime = moment().format('YYYY-MM-DD HH:mm:ss');
				  await sql.update(
					'PlayStations',
					`SET IsAvailable = 0, DeviceStatus = 'busy', TimerStartedAt = '${startTime}', TimerAccumulatedSec = 0, IsTimerPaused = 0, TimerPausedAt = NULL WHERE PlayStationID = ${PlayStationID}`
				  );

				  const sessionRes = await sql.insert('Sessions', {
					StartTime: startTime,
					PlayStationID,
					PlayersNumber: mode,
					SessionStatus: 'active',
				  });

				  return {
					code: 1,
					msg: sessionRes,
				  };
				} catch (e) {
				  return {
					code: 0,
					msg: e,
				  };
				}
			  });

			  ipcMain.handle(IPC.End, async (_, args) => {
				try {
				  const { PlayStationID } = args;

				  checkAndClearTables();

				  const session = await sql.selectOne('Sessions', `WHERE PlayStationID = ${PlayStationID} AND EndTime IS NULL`) as {
					SessionID: number;
					StartTime: string;
					PlayersNumber: number;
				  } | null;

				  if (!session) {
					return {
					  code: 0,
					  msg: 'لا توجد جلسة نشطة لهذا الجهاز',
					};
				  }

				  const endTime = moment().format('YYYY-MM-DD HH:mm:ss');
				  const psRow = await sql.selectOne('PlayStations', `WHERE PlayStationID = '${PlayStationID}'`) as {
					PlayStationType: string;
					PlayStationName?: string;
				  };
				  const startTime = moment(session.StartTime);
				  const endTimeMoment = moment(endTime);
				  const duration = moment.duration(endTimeMoment.diff(startTime));
				  const durationInMinutes = duration.asMinutes();
				  const totalAmount = (
					calculateHourlyPrice(psRow.PlayStationType, session.PlayersNumber) *
					(durationInMinutes / 60)
				  ).toFixed(2);

				  await sql.update(
					'Sessions',
					`SET EndTime = '${endTime}', DurationMinutes = ${durationInMinutes}, SessionCost = ${totalAmount}, SessionStatus = 'ended' WHERE SessionID = ${session.SessionID}`
				  );

				  const billingRes = await sql.insert('Billing', { SessionID: session.SessionID, TotalAmount: totalAmount });

				  await sql.update(
					'PlayStations',
					`SET IsAvailable = 1, DeviceStatus = 'available', TimerStartedAt = NULL, TimerPausedAt = NULL, TimerAccumulatedSec = 0, IsTimerPaused = 0 WHERE PlayStationID = ${PlayStationID}`
				  );

				  win.webContents.send('session-ended', {
					PlayStationID,
					PlayStationName: psRow.PlayStationName ?? String(PlayStationID),
				  });

				  return {
					code: 1,
					msg: billingRes,
				  };
				} catch (e) {
				  return {
					code: 0,
					msg: e,
				  };
				}
			  });

			  ipcMain.handle(IPC.getPricingSettings, async () => {
				try {
				  const data = storage.getSync('myData') as Record<string, unknown>;
				  ensurePricingMatrix(data);
				  storage.set('myData', data, () => {});
				  return { code: 1, msg: (data.prices as Record<string, { single: number; dual: number }>) ?? {} };
				} catch (e) {
				  return { code: 0, msg: e };
				}
			  });

			  ipcMain.handle(IPC.setPricingSettings, async (_, args: { prices: Record<string, { single: number; dual: number }> }) => {
				try {
				  const data = storage.getSync('myData') as Record<string, unknown>;
				  data.prices = args.prices;
				  storage.set('myData', data, () => {});
				  for (const t of Object.keys(args.prices)) {
					const p = args.prices[t];
					if (p?.single != null) {
					  await sql.update('PlayStations', `SET HourlyPrice = ${p.single} WHERE PlayStationType = '${t}'`);
					}
				  }
				  return { code: 1 };
				} catch (e) {
				  return { code: 0, msg: e };
				}
			  });
	}
}