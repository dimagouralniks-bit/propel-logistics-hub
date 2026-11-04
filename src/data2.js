// ALL DATA IN THIS FILE IS FICTIONAL EXAMPLE DATA for the Propel Logistics Hub preview.
// Integrations are SIMULATED: nothing in this file or app contacts any real provider.
const dt = (offsetDays, h = 9, m = 0) => { const t = new Date(); t.setDate(t.getDate() + offsetDays); t.setHours(h, m, 0, 0); return t.toISOString(); };

export const INTEGRATIONS = [
  { id: 'xero', group: 'accounting', name: 'Xero', colour: '#1ab4d7', blurb: 'Send client invoices and pull payment status.', field: 'Xero organisation', ph: 'e.g. Propel Logistics Pty Ltd (demo)', syncs: ['Invoices (storage, pick/pack, freight)', 'Clients as Xero contacts', 'Payment status back to the hub'] },
  { id: 'netsuite', group: 'accounting', name: 'NetSuite', colour: '#3b5b7a', blurb: 'Post invoices and journals to your NetSuite subsidiary.', field: 'NetSuite account ID', ph: 'e.g. TSTDRV0000000', syncs: ['Invoices and credit notes', 'Customers (clients)', 'Stock value journals'] },
  { id: 'quickbooks', group: 'accounting', name: 'QuickBooks Online', colour: '#2ca01c', blurb: 'Create invoices and customers in QuickBooks.', field: 'QuickBooks company', ph: 'e.g. Propel Logistics (demo)', syncs: ['Invoices (storage, pick/pack, freight)', 'Customers (clients)', 'Payment status back to the hub'] },
  { id: 'myob', group: 'accounting', name: 'MYOB', colour: '#6b21a8', blurb: 'Push sales invoices to your MYOB company file.', field: 'MYOB company file', ph: 'e.g. Propel Logistics Pty Ltd', syncs: ['Sales invoices', 'Customers (clients)', 'Payment status back to the hub'] },
  { id: 'shipstation', group: 'shipping', carrier: 'ShipStation', prefix: 'SS', name: 'ShipStation', colour: '#6aa84f', blurb: 'Send orders to ShipStation to print labels and compare rates.', field: 'ShipStation account', ph: 'e.g. propel-warehouse-demo', syncs: ['Packed orders sent for labelling', 'Tracking numbers back to the hub', 'Rate shopping at dispatch'] },
  { id: 'shippit', group: 'shipping', carrier: 'Shippit', prefix: 'SH', name: 'Shippit', colour: '#e5542c', blurb: 'Book multiple Australian carriers from one place.', field: 'Shippit account', ph: 'e.g. propel-logistics-demo', syncs: ['Orders booked with the best-value carrier', 'Tracking events back to the hub', 'Delivery estimates for clients'] },
  { id: 'starshipit', group: 'shipping', carrier: 'StarShipIT', prefix: 'SI', name: 'StarShipIT', colour: '#f59e0b', blurb: 'Automate courier rules and labels.', field: 'StarShipIT account', ph: 'e.g. propel-demo', syncs: ['Orders sent for labelling', 'Tracking numbers back to the hub', 'Courier rules by client'] },
  { id: 'auspost', group: 'shipping', carrier: 'Australia Post', prefix: 'AP', name: 'Australia Post / MyPost Business', colour: '#dc1928', blurb: 'Parcel labels and consignments from your MyPost Business account.', field: 'MyPost Business account', ph: 'e.g. Propel Logistics (demo)', syncs: ['Parcel labels and consignments', 'Tracking events back to the hub', 'Address checking'] },
  { id: 'sendle', group: 'shipping', carrier: 'Sendle', prefix: 'SD', name: 'Sendle', colour: '#00a0a0', blurb: 'Book pickups and labels with Sendle.', field: 'Sendle account', ph: 'e.g. propel-demo', syncs: ['Pickups booked', 'Labels printed', 'Tracking events back to the hub'] },
];
export const CHANNELS = [
  { id: 'shopify', name: 'Shopify', colour: '#5a863e', field: 'Shopify store', ph: 'e.g. your-store.myshopify.com', syncs: ['Orders into the warehouse', 'Stock levels back to the store', 'Tracking numbers back to the customer'] },
  { id: 'woocommerce', name: 'WooCommerce', colour: '#7f54b3', field: 'Store address', ph: 'e.g. shop.example.com.au', syncs: ['Orders into the warehouse', 'Stock levels back to the store', 'Tracking numbers back to the customer'] },
  { id: 'amazon', name: 'Amazon AU', colour: '#ff9900', field: 'Seller account', ph: 'e.g. Seller name', syncs: ['Orders into the warehouse', 'Stock levels back to Amazon', 'Shipment confirmations'] },
  { id: 'ebay', name: 'eBay AU', colour: '#e53238', field: 'eBay seller ID', ph: 'e.g. seller_id', syncs: ['Orders into the warehouse', 'Stock levels back to eBay', 'Tracking numbers back to the buyer'] },
  { id: 'neto', name: 'Neto (Maropost)', colour: '#0d6efd', field: 'Neto store', ph: 'e.g. yourstore.neto.com.au', syncs: ['Orders into the warehouse', 'Stock levels back to the store', 'Tracking numbers back to the customer'] },
  { id: 'bigcommerce', name: 'BigCommerce', colour: '#34313f', field: 'Store hash / name', ph: 'e.g. abc123xyz', syncs: ['Orders into the warehouse', 'Stock levels back to the store', 'Tracking numbers back to the customer'] },
  { id: 'csv', name: 'CSV / manual', colour: '#64748b', manual: true, blurb: 'Upload orders by spreadsheet or key them in. No connection needed.' },
  { id: 'api', name: 'API / EDI', colour: '#0f172a', field: 'Key name', ph: 'e.g. my-system-key', syncs: ['Orders posted to the warehouse', 'Stock levels read by their system', 'Status webhooks sent to their system'] },
];
export const DEFAULT_PREFS = { autoInvoice: true, notifyShip: true, notifyReceive: true, lowStockTo: 'ops@propel-logistics.example', dailySummary: false, cutoff: '14:00', syncEvery: 'Every 15 minutes' };

export const SUGGESTIONS = [
  { id: 'barcode', title: 'Barcode / QR scanning', desc: 'Scan SKUs and bins with a phone camera or handheld scanner when receiving, picking and counting.', tag: 'Coming soon' },
  { id: 'carriers', title: 'Live carrier labels & tracking', desc: 'Make the courier switches real: print labels and pull live tracking from ShipStation, Shippit, StarShipIT, Australia Post or Sendle.', tag: 'Previewed in Settings' },
  { id: 'accounting', title: 'Live invoicing to Xero, NetSuite, QuickBooks or MYOB', desc: 'Make the accounting switches real: charges raised in the hub appear as invoices in your books.', tag: 'Previewed in Settings' },
  { id: 'portal', title: 'Client portal', desc: 'Your clients sign in to see stock, orders and invoices, and message your team. Tell us what to change.', tag: 'Previewed in demo' },
  { id: 'shopify', title: 'Live Shopify and marketplace orders', desc: 'Clients’ web-store and marketplace orders flow straight into your dispatch queue.', tag: 'Previewed in client onboarding' },
  { id: 'billing', title: 'Billing engine for storage, pick/pack and freight', desc: 'Set your rate card once; the hub works out each client’s charges and builds the invoice.' },
  { id: 'returns', title: 'Returns management', desc: 'Clients lodge returns, the warehouse inspects and restocks or quarantines, and the client sees the result.' },
  { id: 'lots', title: 'Batch, lot and expiry tracking', desc: 'Track best-before dates and lots (useful for skincare and food) and pick oldest first.' },
  { id: 'kitting', title: 'Kitting and bundles', desc: 'Build gift sets and bundles from other SKUs, with stock counted correctly.' },
  { id: 'stocktake', title: 'Scheduled cycle counts', desc: 'Plan rolling counts by zone or client and flag variances for approval.' },
  { id: 'reports', title: 'Client monthly reports', desc: 'An automatic monthly pack per client: stock, orders, accuracy, dispatch times, charges.' },
  { id: 'notify', title: 'Customer tracking emails / SMS', desc: 'Branded dispatch and delivery messages to the end customer, per client.' },
  { id: 'wave', title: 'Batch picking and pick routes', desc: 'Group orders into waves and walk the shortest route through the bins.' },
  { id: 'roles', title: 'Staff roles and permissions', desc: 'Warehouse team, supervisors, accounts and clients each see only what they need.' },
  { id: 'space', title: 'Space & pallet utilisation', desc: 'Track pallet spaces and overflow space per site, and charge by space used.' },
  { id: 'ai', title: 'AI assistant for client updates and quotes', desc: 'Drafts client updates and quotes from live data. A person approves before anything is sent.' },
];

const mk = (id, thread, from, text, at, read = true) => ({ id, thread, from, text, at, readAt: read ? at : null });
const inv = (client, no, desc, date, amount, status, via = '') => ({ id: no, client, kind: 'invoice', no, desc, date, amount, status, via });
const conn = (account, syncs, daysAgo = 6, lastMin = 12) => ({ on: true, account, syncs, connectedAt: dt(-daysAgo, 10, 5), lastSync: dt(0, 10, 28 - lastMin) });
const biz = (tradingName, contactName, email, phone, address, abn = 'XX XXX XXX XXX (example)') => ({ tradingName, abn, contactName, email, phone, address, saved: true });
const dlv = (o = {}) => ({ inboundWindow: 'Weekdays 7am–3pm', labelling: 'Client labels their cartons', returns: 'Inspect, then restock', carriers: [], notify: 'ops@example.com', cutoff: '14:00', saved: true, ...o });

export const extras = () => ({
  integrations: {
    xero: conn('Propel Logistics Pty Ltd (demo)', ['Invoices (storage, pick/pack, freight)', 'Payment status back to the hub'], 9, 22),
  },
  integrationLog: [
    { at: dt(0, 10, 6), integ: 'xero', text: 'Synced: 3 invoices checked, payment status updated (example)' },
    { at: dt(-1, 16, 40), integ: 'xero', text: 'Invoice INV-2041 pushed to Xero (example)' },
  ],
  prefs: { ...DEFAULT_PREFS },
  suggestions: { picks: {}, custom: [], note: '', name: '' },
  portal: {
    session: null,
    nextMsg: 100, nextReq: 20, nextDoc: 2100,
    clients: {
      C1: { onboarding: { finished: true, business: biz('Acme Outdoor Co Pty Ltd', 'Sam Taylor', 'demo@acme-outdoor.example', '0400 000 001', 'Unit 12, 40 Example Rd, Smithfield NSW 2164'), channels: ['shopify', 'csv'], conns: { shopify: conn('acme-outdoor-demo.myshopify.com', ['Orders into the warehouse', 'Stock levels back to the store', 'Tracking numbers back to the customer'], 30, 5) }, imported: { done: true, count: 4, source: 'CSV' }, delivery: dlv({ notify: 'demo@acme-outdoor.example', carriers: ['Demo Courier Express'] }) } },
      C2: { onboarding: { finished: true, business: biz('Brightleaf Skincare Pty Ltd', 'Mia Chen', 'demo@brightleaf.example', '0400 000 002', '3/9 Sample St, Alexandria NSW 2015'), channels: ['shopify', 'woocommerce'], conns: { shopify: conn('brightleaf-demo.myshopify.com', ['Orders into the warehouse', 'Stock levels back to the store'], 21, 9), woocommerce: conn('shop.brightleaf.example', ['Orders into the warehouse'], 14, 18) }, imported: { done: true, count: 3, source: 'Shopify' }, delivery: dlv({ labelling: 'Propel labels cartons (fee)', returns: 'Quarantine for client decision', notify: 'demo@brightleaf.example' }) } },
      C3: { onboarding: { finished: true, business: biz('Koala Kitchenware Pty Ltd', 'Jordan Wells', 'demo@koala-kitchen.example', '0400 000 003', '22 Example Ave, Moorebank NSW 2170'), channels: ['amazon', 'ebay'], conns: { amazon: conn('Koala Kitchenware AU', ['Orders into the warehouse', 'Shipment confirmations'], 40, 3), ebay: conn('koala_kitchen_demo', ['Orders into the warehouse'], 40, 4) }, imported: { done: true, count: 3, source: 'CSV' }, delivery: dlv({ cutoff: '13:00' }) } },
      C4: { onboarding: { finished: true, business: biz('Northwind Parts Pty Ltd', 'Pat Rowe', 'demo@northwind.example', '0400 000 004', 'Lot 5, Sample Industrial Rd, Wetherill Park NSW 2164'), channels: ['api', 'csv'], conns: { api: conn('northwind-erp-key', ['Orders posted to the warehouse', 'Status webhooks sent to their system'], 60, 2) }, imported: { done: true, count: 2, source: 'API' }, delivery: dlv({ inboundWindow: 'By appointment (pallets)', labelling: 'Client labels their cartons' }) } },
      C5: { onboarding: { finished: false, business: biz('Outback Pet Supply Pty Ltd', 'Riley Hart', 'demo@outback-pet.example', '0400 000 005', '8 Example Pde, Penrith NSW 2750'), channels: ['shopify', 'csv'], conns: {}, imported: { done: false, count: 0, source: '' }, delivery: { inboundWindow: 'Weekdays 7am–3pm', labelling: 'Client labels their cartons', returns: 'Inspect, then restock', carriers: [], notify: '', cutoff: '14:00', saved: false } } },
      C6: { onboarding: { finished: false, business: { tradingName: '', abn: '', contactName: '', email: '', phone: '', address: '', saved: false }, channels: [], conns: {}, imported: { done: false, count: 0, source: '' }, delivery: { inboundWindow: 'Weekdays 7am–3pm', labelling: 'Client labels their cartons', returns: 'Inspect, then restock', carriers: [], notify: '', cutoff: '14:00', saved: false } } },
    },
    messages: {
      C1: [
        mk('m1', 'general', 'client', 'Hi Kane, we have a promo starting Monday. Can we get the 30L Day Packs onto the shelf as soon as they land today?', dt(-1, 15, 20)),
        mk('m2', 'general', 'kane', 'No problem. Pete on the dock knows. I’ll flag it as priority put-away.', dt(-1, 15, 48)),
        mk('m3', 'ASN-501', 'client', 'Supplier says the truck is running about an hour late. Will that still make today’s put-away?', dt(0, 9, 12), false),
        mk('m4', 'ORD-1001', 'warehouse', 'Order picked from bin A-01-03, packing next. It’ll go out on the afternoon run.', dt(0, 9, 30), false),
      ],
      C2: [
        mk('m5', 'ORD-1002', 'client', 'Can you add the new sample cards into the Glow Store parcel? We left 200 in carton B.', dt(0, 8, 5), false),
        mk('m6', 'general', 'kane', 'Reminder: your 300 moisturisers (ASN-503) arrive tomorrow morning. Let us know if the carton count changes.', dt(-1, 16, 5)),
      ],
      C3: [
        mk('m7', 'ASN-502', 'warehouse', 'The 60 knife sets have arrived. Counting and checking now. One carton has a crushed corner, photos to follow.', dt(0, 8, 40), false),
        mk('m8', 'general', 'client', 'Thanks team, great service this month.', dt(-3, 11, 0)),
      ],
      C4: [
        mk('m9', 'ORD-1004', 'warehouse', 'Pallet shipped, consignment DFL-778201. Pickup was at 7:15am.', dt(0, 7, 20)),
        mk('m10', 'ORD-1004', 'client', 'Perfect, thanks.', dt(0, 7, 40)),
      ],
      C5: [
        mk('m11', 'general', 'kane', 'Welcome to Propel Logistics, Riley! Next step is to connect your Shopify store so we can pull your orders in. Shout if you get stuck.', dt(-2, 14, 0)),
        mk('m12', 'general', 'client', 'Thanks Kane. We also sell wholesale by email. Can we send those orders as a CSV?', dt(-1, 9, 40), false),
      ],
      C6: [],
    },
    requests: {
      C1: [{ id: 'R1', type: 'inbound', title: 'Book an inbound delivery', note: '120× ACM-BAG-30L from Trail Gear Ltd', status: 'done', at: dt(-4, 10, 0), ref: 'ASN-501' }, { id: 'R2', type: 'stocktake', title: 'Stocktake', note: 'Full count of the tent range before the promo', status: 'scheduled', at: dt(-1, 12, 0), when: dt(3, 9, 0) }],
      C2: [{ id: 'R3', type: 'return', title: 'Returns', note: '4 returned gift sets from the Glow Store (ORD-1002), please inspect', status: 'requested', at: dt(0, 8, 30) }],
      C3: [{ id: 'R4', type: 'other', title: 'Other request', note: 'Please send photos of the crushed carton on ASN-502', status: 'approved', at: dt(0, 8, 50) }],
      C4: [], C5: [], C6: [],
    },
    documents: [
      inv('C1', 'INV-2031', 'October storage and handling', dt(-5), 1842.5, 'paid', 'Xero'),
      inv('C1', 'INV-2040', 'Pick & pack, 1–31 Oct', dt(-2), 968, 'due', 'Xero'),
      inv('C2', 'INV-2032', 'October storage and handling', dt(-5), 2210.2, 'paid', 'Xero'),
      inv('C2', 'INV-2041', 'Pick & pack, 1–31 Oct', dt(-2), 1304.75, 'due', 'Xero'),
      inv('C3', 'INV-2033', 'October storage and handling', dt(-5), 1320, 'paid', 'Xero'),
      inv('C3', 'INV-2042', 'Pick & pack, 1–31 Oct', dt(-2), 702.4, 'overdue', 'Xero'),
      inv('C4', 'INV-2034', 'October pallet storage', dt(-5), 3150, 'paid', 'Xero'),
      inv('C4', 'INV-2043', 'Freight, 1–31 Oct', dt(-2), 880, 'due', 'Xero'),
      ...['C1', 'C2', 'C3', 'C4'].map((c) => ({ id: `AGR-${c}`, client: c, kind: 'agreement', no: 'Service agreement', desc: 'Example 3PL service agreement (not a real contract)', date: dt(-120), amount: null, status: 'signed', via: '' })),
    ],
  },
});

export const sampleCsv = (prefix) => `sku,name,unit_value,reorder_point,opening_qty
${prefix}-001,Example Product A,24,20,0
${prefix}-002,Example Product B,39,15,0
${prefix}-003,Example Product C,12,50,0
${prefix}-004,Example Bundle (3 pack),58,10,0
`;
export const channelSampleItems = (prefix, ch) => [
  [`${prefix}-S01`, `${ch} product 1`, 29, 20], [`${prefix}-S02`, `${ch} product 2`, 45, 15], [`${prefix}-S03`, `${ch} product 3`, 18, 40],
].map(([sku, name, unitValue, reorder]) => ({ sku, name, unitValue, reorder }));
