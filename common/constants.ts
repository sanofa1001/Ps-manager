export const IPC = {
  createPlaystation: 'Create Playstation',
  getAllPlaystations: 'Get All Playstations',
  getAvailablePlaystations: 'Get Available Playstations',
  getUnAvailablePlaystations: 'Get Unavailable Playstations',
  createSession: 'Create Session',
  getSession: 'Get Session',
  Reserve: 'Start Session',
  End: 'End Session',
  getPass: 'get password from json',
  UpdatePrice: 'Update To New Price',
  UpdataPassword: 'Update Admin Password',
  Delete: 'Delete By ID',
  Reset: 'Reset DataBase',

  setDeviceStatus: 'Set Device Status',
  timerStart: 'Device Timer Start',
  timerPause: 'Device Timer Pause',
  timerResume: 'Device Timer Resume',
  getDeviceTimer: 'Get Device Timer',

  productsList: 'Products List',
  productUpsert: 'Product Upsert',
  productDelete: 'Product Delete',

  posCreateInvoice: 'POS Create Invoice',

  debtsList: 'Debts List',
  debtAdd: 'Debt Add',
  debtMarkPaid: 'Debt Mark Paid',
  debtDelete: 'Debt Delete',

  getPricingSettings: 'Get Pricing Settings',
  setPricingSettings: 'Set Pricing Settings',

  sessionsHistory: 'Sessions History',
  getActiveSession: 'Get Active Session',

  reportsSummary: 'Reports Summary',

  notifyTick: 'Notify Tick',
} as const;

export const labels = {
  welcome: 'مرحباً',
  availablePlayStations: 'أجهزة متاحة',
  busyPlayStations: 'أجهزة مشغولة',
  home: 'الرئيسية',
  admin: 'الإعدادات',
  pos: 'نقطة البيع',
  debts: 'الديون',
  products: 'المنتجات',
  reports: 'التقارير',
  sessions: 'الجلسات',
} as const;

export const LOW_STOCK_THRESHOLD = 5;
