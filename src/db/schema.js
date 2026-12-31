import {
  pgTable,
  uuid,
  text,
  numeric,
  boolean,
  integer,
  jsonb,
  timestamp,
  index
} from 'drizzle-orm/pg-core';

/**
 * 1. Customers (CRM, POS credit/advance tracking, PC Repairs)
 */
export const customers = pgTable('customers', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').default(''),
  phone2: text('phone_2').default(''),
  area: text('area').default(''),
  mostVisited: boolean('most_visited').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

/**
 * 2. Daily Sales (POS bills, Utility fee records, Repair paid bills)
 */
export const dailySales = pgTable(
  'daily_sales',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    discount: numeric('discount', { precision: 12, scale: 2 }).default('0'),
    description: text('description'),
    cartItems: jsonb('cart_items').default([]),
    isCredit: boolean('is_credit').default(false),
    isAccountSettlement: boolean('is_account_settlement').default(false),
    userId: text('user_id').default('system'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
  },
  (table) => [
    index('idx_daily_sales_created_at').on(table.createdAt),
    index('idx_daily_sales_customer_id').on(table.customerId),
    index('idx_daily_sales_is_credit').on(table.isCredit)
  ]
);

/**
 * 3. Customer Dues (Arrears, advance payments, and settlements)
 */
export const customerDues = pgTable(
  'customer_dues',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    status: text('status').default('Pending'),
    type: text('type'),
    description: text('description'),
    isPosArrears: boolean('is_pos_arrears').default(true),
    linkedSaleId: uuid('linked_sale_id').references(() => dailySales.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
  },
  (table) => [
    index('idx_customer_dues_created_at').on(table.createdAt),
    index('idx_customer_dues_customer_id').on(table.customerId),
    index('idx_customer_dues_status').on(table.status)
  ]
);

/**
 * 4. Shop Expenses
 */
export const expenses = pgTable(
  'expenses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    category: text('category').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
  },
  (table) => [
    index('idx_expenses_category').on(table.category),
    index('idx_expenses_created_at').on(table.createdAt)
  ]
);

/**
 * 5. Pending POS Orders (Hold / Resume Cart)
 */
export const pendingOrders = pgTable('pending_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
  note: text('note'),
  items: jsonb('items').default([]),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  discount: numeric('discount', { precision: 12, scale: 2 }).default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

/**
 * 6. POS Categories & Service / Product Catalog
 */
export const posCategories = pgTable('pos_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  category: text('category').notNull(),
  icon: text('icon'),
  items: jsonb('items').default([]),
  order: integer('order').default(999).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

/**
 * 7. PC Repairs (Intake, estimation, final billing, and completion)
 */
export const repairs = pgTable(
  'repairs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    customerEmail: text('customer_email'),
    enableWhatsappUpdates: boolean('enable_whatsapp_updates').default(true).notNull(),
    deviceModel: text('device_model').default('PC').notNull(),
    deviceCategory: text('device_category').default('Laptop').notNull(),
    brandModel: text('brand_model'),
    serialNumber: text('serial_number'),
    securityPasscode: text('security_passcode'),
    physicalCondition: text('physical_condition'),
    assignedTechnician: text('assigned_technician').default('DESH Digital Hub').notNull(),
    priority: text('priority').default('Standard').notNull(),
    issue: text('issue').default('').notNull(),
    repairEstimation: text('repair_estimation'),
    repairPerformed: text('repair_performed'),
    estimatedCost: numeric('estimated_cost', { precision: 12, scale: 2 }).default('0').notNull(),
    cost: numeric('cost', { precision: 12, scale: 2 }).default('0').notNull(),
    advancePayment: numeric('advance_payment', { precision: 12, scale: 2 }).default('0').notNull(),
    finalPayment: numeric('final_payment', { precision: 12, scale: 2 }).default('0').notNull(),
    discount: numeric('discount', { precision: 12, scale: 2 }).default('0').notNull(),
    finalTotal: numeric('final_total', { precision: 12, scale: 2 }).default('0').notNull(),
    profit: numeric('profit', { precision: 12, scale: 2 }).default('0').notNull(),
    warrantyDays: integer('warranty_days').default(0).notNull(),
    estimatedCompletion: text('estimated_completion'),
    status: text('status').default('Pending').notNull(),
    isPaid: boolean('is_paid').default(false).notNull(),
    accessories: jsonb('accessories').default([]).notNull(),
    commonFaults: jsonb('common_faults').default([]).notNull(),
    calcItems: jsonb('calc_items').default([]).notNull(),
    partsUsed: jsonb('parts_used').default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_repairs_customer_id').on(table.customerId),
    index('idx_repairs_status_created_at').on(table.status, table.createdAt),
    index('idx_repairs_assigned_technician').on(table.assignedTechnician)
  ]
);

/**
 * 8. Key-Value JSONB Settings (Ad posts, services, portfolio, inquiries, app store, etc.)
 */
export const settings = pgTable('settings', {
  id: text('id').primaryKey(),
  data: jsonb('data').default({})
});

/**
 * 9. Customer Inquiries (Moved out of monolithic settings JSONB for fast indexed reads & counts)
 */
export const inquiries = pgTable(
  'inquiries',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    service: text('service').default('General Inquiry').notNull(),
    message: text('message').default('').notNull(),
    source: text('source').default('System Web').notNull(),
    status: text('status').default('new').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index('idx_inquiries_status').on(table.status),
    index('idx_inquiries_created_at').on(table.createdAt)
  ]
);
