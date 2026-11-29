// HomeLedger — seeded household data (round 3).
// One household, three months of real, hand-written transactions. Every figure on
// the site is a sum of this list (or of a local edit of it). Nothing here is a
// placeholder: dates, merchants and amounts are specific and believable, and the
// monthly totals reconcile with the limits, goals and reports shown on screen.

export const HOUSEHOLD = {
  name: 'Nguyen family',
  place: 'Hanoi',
  members: 'Two adults + one child',
  currency: 'VND',
};

// Monthly take-home pay, stated on the dashboard for context.
export const INCOME = { salary: 45000000, side: 3000000, total: 48000000 };

// The nine spending categories. `limit` is the monthly category limit in VND.
// Savings has a monthly allocation (money set aside) rather than a spending cap:
// going above it is good news, never an overspend, and the site says so.
export const CATEGORIES = [
  { id: 'groceries', name: 'Groceries', limit: 7000000, color: '#2e7d46' },
  { id: 'rent', name: 'Rent & utilities', limit: 13000000, color: '#33517a' },
  { id: 'transport', name: 'Transport', limit: 2500000, color: '#6a4c93' },
  { id: 'dining', name: 'Dining out', limit: 2000000, color: '#c07a1a' },
  { id: 'health', name: 'Health', limit: 1500000, color: '#b3372e' },
  { id: 'entertainment', name: 'Entertainment', limit: 1200000, color: '#1f8a70' },
  { id: 'kids', name: 'Kids & school', limit: 3500000, color: '#a34d7e' },
  { id: 'home', name: 'Home', limit: 1500000, color: '#7a6a2f' },
  { id: 'savings', name: 'Savings', limit: 5000000, color: '#3e7ca6' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// Goals with real numbers. `monthly` is the planned monthly contribution.
export const GOALS = [
  { id: 'emergency', name: 'Emergency fund', target: 100000000, saved: 62000000, monthly: 2000000, icon: 'shield' },
  { id: 'dalat', name: 'Family holiday — Da Lat', target: 25000000, saved: 14500000, monthly: 1500000, icon: 'mountains' },
  { id: 'washer', name: 'New washing machine', target: 12000000, saved: 8400000, monthly: 1000000, icon: 'washer' },
];

// 99 transactions, 1 Sep – 26 Nov 2026 (33 per month).
// `k` is 'expense' or 'savings' (a transfer set aside, not spending).
// Monthly totals (verified by tools/check.mjs):
//   Sep  ₫34,580,000   Oct  ₫36,460,000 (Oct 1–26: ₫35,079,000)   Nov 1–26  ₫35,190,000
// November vs limits: Health over by ₫680,000 (the largest adverse variance);
// Rent 98.1%, Kids 90.9%, Home 90.0% near limit; the rest within.
// Dining out was over its limit in October (₫2,240,000 vs ₫2,000,000).
export const TRANSACTIONS = [
  // ---- September 2026 (33) ----
  { id: 't001', d: '2026-09-01', c: 'rent', t: 'Monthly rent — apartment in Cau Giay', a: 10500000, k: 'expense' },
  { id: 't002', d: '2026-09-02', c: 'transport', t: 'Metro card top-up', a: 500000, k: 'expense' },
  { id: 't003', d: '2026-09-03', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1700000, k: 'expense' },
  { id: 't004', d: '2026-09-03', c: 'transport', t: 'Petrol — Shell station', a: 650000, k: 'expense' },
  { id: 't005', d: '2026-09-03', c: 'kids', t: 'School lunch fees — September', a: 1100000, k: 'expense' },
  { id: 't006', d: '2026-09-05', c: 'entertainment', t: 'Netflix monthly plan', a: 199000, k: 'expense' },
  { id: 't007', d: '2026-09-05', c: 'savings', t: 'Transfer to emergency fund', a: 3000000, k: 'savings' },
  { id: 't008', d: '2026-09-06', c: 'dining', t: 'Family phở lunch', a: 520000, k: 'expense' },
  { id: 't009', d: '2026-09-06', c: 'home', t: 'Cleaning supplies', a: 280000, k: 'expense' },
  { id: 't010', d: '2026-09-07', c: 'kids', t: 'Textbooks and workbooks', a: 850000, k: 'expense' },
  { id: 't011', d: '2026-09-08', c: 'groceries', t: 'VinMart top-up — fruit and milk', a: 320000, k: 'expense' },
  { id: 't012', d: '2026-09-09', c: 'health', t: 'Pharmacy — fever medicine', a: 270000, k: 'expense' },
  { id: 't013', d: '2026-09-10', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1550000, k: 'expense' },
  { id: 't014', d: '2026-09-10', c: 'rent', t: 'Electricity bill EVN', a: 1350000, k: 'expense' },
  { id: 't015', d: '2026-09-10', c: 'kids', t: 'After-school art club', a: 700000, k: 'expense' },
  { id: 't016', d: '2026-09-12', c: 'rent', t: 'Water bill + internet', a: 750000, k: 'expense' },
  { id: 't017', d: '2026-09-13', c: 'dining', t: 'Weekend hotpot with friends', a: 480000, k: 'expense' },
  { id: 't018', d: '2026-09-14', c: 'entertainment', t: 'Cinema — family movie night', a: 320000, k: 'expense' },
  { id: 't019', d: '2026-09-14', c: 'home', t: 'Light bulbs and tap repair', a: 420000, k: 'expense' },
  { id: 't020', d: '2026-09-15', c: 'health', t: 'Vitamins and supplements', a: 120000, k: 'expense' },
  { id: 't021', d: '2026-09-15', c: 'kids', t: 'School supplies — stationery', a: 600000, k: 'expense' },
  { id: 't022', d: '2026-09-17', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1300000, k: 'expense' },
  { id: 't023', d: '2026-09-17', c: 'transport', t: 'Petrol — Shell station', a: 580000, k: 'expense' },
  { id: 't024', d: '2026-09-19', c: 'entertainment', t: 'Family karaoke evening', a: 280000, k: 'expense' },
  { id: 't025', d: '2026-09-20', c: 'dining', t: 'Bún chả dinner', a: 430000, k: 'expense' },
  { id: 't026', d: '2026-09-20', c: 'home', t: 'New curtains — living room', a: 480000, k: 'expense' },
  { id: 't027', d: '2026-09-20', c: 'savings', t: 'Transfer to holiday fund', a: 2000000, k: 'savings' },
  { id: 't028', d: '2026-09-21', c: 'transport', t: 'Grab rides this week', a: 420000, k: 'expense' },
  { id: 't029', d: '2026-09-22', c: 'health', t: 'Clinic visit — Minh’s cough', a: 850000, k: 'expense' },
  { id: 't030', d: '2026-09-24', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1050000, k: 'expense' },
  { id: 't031', d: '2026-09-26', c: 'entertainment', t: 'Bookstore — two novels', a: 181000, k: 'expense' },
  { id: 't032', d: '2026-09-27', c: 'dining', t: 'Coffee and bánh mì', a: 350000, k: 'expense' },
  { id: 't033', d: '2026-09-29', c: 'groceries', t: 'VinMart top-up — breakfast items', a: 480000, k: 'expense' },
  // ---- October 2026 (33) ----
  { id: 't034', d: '2026-10-01', c: 'rent', t: 'Monthly rent — apartment in Cau Giay', a: 10500000, k: 'expense' },
  { id: 't035', d: '2026-10-02', c: 'transport', t: 'Metro card top-up', a: 500000, k: 'expense' },
  { id: 't036', d: '2026-10-02', c: 'kids', t: 'School lunch fees — October', a: 1100000, k: 'expense' },
  { id: 't037', d: '2026-10-03', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1780000, k: 'expense' },
  { id: 't038', d: '2026-10-03', c: 'dining', t: 'Birthday dinner — Linh’s 34th', a: 560000, k: 'expense' },
  { id: 't039', d: '2026-10-04', c: 'transport', t: 'Petrol — Shell station', a: 680000, k: 'expense' },
  { id: 't040', d: '2026-10-05', c: 'entertainment', t: 'Netflix monthly plan', a: 199000, k: 'expense' },
  { id: 't041', d: '2026-10-05', c: 'savings', t: 'Transfer to emergency fund', a: 3000000, k: 'savings' },
  { id: 't042', d: '2026-10-06', c: 'kids', t: 'English tutoring', a: 900000, k: 'expense' },
  { id: 't043', d: '2026-10-07', c: 'home', t: 'Plumber — leaking kitchen tap', a: 620000, k: 'expense' },
  { id: 't044', d: '2026-10-08', c: 'health', t: 'Pharmacy — allergy medicine', a: 320000, k: 'expense' },
  { id: 't045', d: '2026-10-09', c: 'entertainment', t: 'Cinema — animated film', a: 350000, k: 'expense' },
  { id: 't046', d: '2026-10-10', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1590000, k: 'expense' },
  { id: 't047', d: '2026-10-10', c: 'dining', t: 'Weekend barbecue with family', a: 520000, k: 'expense' },
  { id: 't048', d: '2026-10-11', c: 'rent', t: 'Electricity bill EVN', a: 1500000, k: 'expense' },
  { id: 't049', d: '2026-10-12', c: 'kids', t: 'School uniform — winter set', a: 800000, k: 'expense' },
  { id: 't050', d: '2026-10-13', c: 'rent', t: 'Water bill + internet', a: 800000, k: 'expense' },
  { id: 't051', d: '2026-10-15', c: 'health', t: 'Dental check-up', a: 300000, k: 'expense' },
  { id: 't052', d: '2026-10-15', c: 'home', t: 'Cleaning supplies', a: 300000, k: 'expense' },
  { id: 't053', d: '2026-10-16', c: 'dining', t: 'Hotpot dinner', a: 480000, k: 'expense' },
  { id: 't054', d: '2026-10-17', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1420000, k: 'expense' },
  { id: 't055', d: '2026-10-18', c: 'transport', t: 'Petrol — Shell station', a: 620000, k: 'expense' },
  { id: 't056', d: '2026-10-19', c: 'kids', t: 'Workbooks and reading books', a: 600000, k: 'expense' },
  { id: 't057', d: '2026-10-20', c: 'savings', t: 'Transfer to holiday fund', a: 2000000, k: 'savings' },
  { id: 't058', d: '2026-10-21', c: 'health', t: 'Clinic visit — flu', a: 760000, k: 'expense' },
  { id: 't059', d: '2026-10-22', c: 'transport', t: 'Grab rides this week', a: 520000, k: 'expense' },
  { id: 't060', d: '2026-10-23', c: 'dining', t: 'Bún bò Huế lunch', a: 380000, k: 'expense' },
  { id: 't061', d: '2026-10-24', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1180000, k: 'expense' },
  { id: 't062', d: '2026-10-25', c: 'dining', t: 'Coffee, cakes and bubble tea', a: 300000, k: 'expense' },
  { id: 't063', d: '2026-10-26', c: 'home', t: 'Storage boxes and shelves', a: 500000, k: 'expense' },
  { id: 't064', d: '2026-10-28', c: 'groceries', t: 'VinMart top-up — weekend guests', a: 460000, k: 'expense' },
  { id: 't065', d: '2026-10-30', c: 'entertainment', t: 'Concert tickets — acoustic night', a: 601000, k: 'expense' },
  { id: 't066', d: '2026-10-31', c: 'groceries', t: 'VinMart top-up — milk and eggs', a: 320000, k: 'expense' },
  // ---- November 2026, 1–26 Nov (33) ----
  { id: 't067', d: '2026-11-01', c: 'rent', t: 'Monthly rent — apartment in Cau Giay', a: 10500000, k: 'expense' },
  { id: 't068', d: '2026-11-02', c: 'transport', t: 'Metro card top-up', a: 500000, k: 'expense' },
  { id: 't069', d: '2026-11-02', c: 'kids', t: 'School lunch fees — November', a: 1100000, k: 'expense' },
  { id: 't070', d: '2026-11-03', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 980000, k: 'expense' },
  { id: 't071', d: '2026-11-05', c: 'entertainment', t: 'Netflix monthly plan', a: 199000, k: 'expense' },
  { id: 't072', d: '2026-11-05', c: 'savings', t: 'Transfer to emergency fund', a: 3000000, k: 'savings' },
  { id: 't073', d: '2026-11-05', c: 'transport', t: 'Petrol — Shell station', a: 620000, k: 'expense' },
  { id: 't074', d: '2026-11-06', c: 'dining', t: 'Family phở lunch', a: 520000, k: 'expense' },
  { id: 't075', d: '2026-11-07', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1680000, k: 'expense' },
  { id: 't076', d: '2026-11-07', c: 'home', t: 'Plumber — bathroom drain', a: 550000, k: 'expense' },
  { id: 't077', d: '2026-11-08', c: 'health', t: 'Dental treatment — filling and cleaning', a: 1250000, k: 'expense' },
  { id: 't078', d: '2026-11-09', c: 'kids', t: 'School trip — Ba Vi farm', a: 780000, k: 'expense' },
  { id: 't079', d: '2026-11-10', c: 'rent', t: 'Electricity bill EVN', a: 1450000, k: 'expense' },
  { id: 't080', d: '2026-11-11', c: 'health', t: 'Pharmacy — prescription medicine', a: 430000, k: 'expense' },
  { id: 't081', d: '2026-11-12', c: 'rent', t: 'Water bill + internet', a: 800000, k: 'expense' },
  { id: 't082', d: '2026-11-12', c: 'entertainment', t: 'Cinema — family movie night', a: 340000, k: 'expense' },
  { id: 't083', d: '2026-11-13', c: 'dining', t: 'Weekend hotpot', a: 460000, k: 'expense' },
  { id: 't084', d: '2026-11-13', c: 'kids', t: 'English tutoring', a: 700000, k: 'expense' },
  { id: 't085', d: '2026-11-14', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1520000, k: 'expense' },
  { id: 't086', d: '2026-11-15', c: 'home', t: 'Cleaning supplies', a: 300000, k: 'expense' },
  { id: 't087', d: '2026-11-16', c: 'health', t: 'Clinic check-up', a: 300000, k: 'expense' },
  { id: 't088', d: '2026-11-18', c: 'entertainment', t: 'Bookstore — cookbooks', a: 351000, k: 'expense' },
  { id: 't089', d: '2026-11-18', c: 'transport', t: 'Petrol — Shell station', a: 560000, k: 'expense' },
  { id: 't090', d: '2026-11-19', c: 'health', t: 'Eye test and glasses adjustment', a: 120000, k: 'expense' },
  { id: 't091', d: '2026-11-20', c: 'dining', t: 'Bún chả dinner', a: 360000, k: 'expense' },
  { id: 't092', d: '2026-11-20', c: 'savings', t: 'Transfer to holiday fund', a: 2000000, k: 'savings' },
  { id: 't093', d: '2026-11-21', c: 'groceries', t: 'Weekly shop at Co.opmart', a: 1300000, k: 'expense' },
  { id: 't094', d: '2026-11-21', c: 'kids', t: 'Workbooks and reading books', a: 600000, k: 'expense' },
  { id: 't095', d: '2026-11-22', c: 'transport', t: 'Grab rides this week', a: 400000, k: 'expense' },
  { id: 't096', d: '2026-11-22', c: 'home', t: 'New bedding set', a: 500000, k: 'expense' },
  { id: 't097', d: '2026-11-23', c: 'health', t: 'Vitamins and supplements', a: 80000, k: 'expense' },
  { id: 't098', d: '2026-11-24', c: 'dining', t: 'Coffee and bánh mì', a: 300000, k: 'expense' },
  { id: 't099', d: '2026-11-25', c: 'groceries', t: 'VinMart top-up — fruit and milk', a: 640000, k: 'expense' },
];

export const MONTHS = ['2026-09', '2026-10', '2026-11'];
export const MONTH_LABELS = { '2026-09': 'September 2026', '2026-10': 'October 2026', '2026-11': 'November 2026' };
export const CURRENT_MONTH = '2026-11';
export const CURRENT_LABEL = '1–26 Nov recorded';
