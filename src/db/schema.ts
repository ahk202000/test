import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  varchar,
  numeric,
  jsonb,
} from "drizzle-orm/pg-core";

/* ── Users & Departments ── */
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  permissions: jsonb("permissions"), // default permissions for this department
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 100 }),
  departmentId: integer("department_id").references(() => departments.id),
  role: varchar("role", { length: 50 }).notNull().default("user"), // admin, commercial, manager, user
  permissions: jsonb("permissions"), // { canManageLetters, canCreateProforma, canApprove, canManageSettings, canManageUsers, canManageCompanies, canManageEquipment }
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── System Settings ── */
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  settingKey: varchar("setting_key", { length: 100 }).notNull().unique(),
  settingValue: text("setting_value").notNull(),
  year: integer("year"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/* ── Companies / Customers ── */
export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 500 }).notNull(),
  phone: varchar("phone", { length: 100 }),
  fax: varchar("fax", { length: 100 }),
  email: varchar("email", { length: 255 }),
  address: text("address"),
  contactPerson: varchar("contact_person", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Equipment Categories & Equipment ── */
export const equipmentCategories = pgTable("equipment_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  parentId: integer("parent_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const equipmentParams = pgTable("equipment_params", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => equipmentCategories.id),
  paramName: varchar("param_name", { length: 255 }).notNull(),
  paramUnit: varchar("param_unit", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const equipment = pgTable("equipment", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 500 }).notNull(),
  categoryId: integer("category_id").references(() => equipmentCategories.id),
  parentEquipmentId: integer("parent_equipment_id"),
  description: text("description"),
  unitPrice: numeric("unit_price", { precision: 18, scale: 2 }).default("0"),
  pricePerPoint: boolean("price_per_point").default(false),
  imagePath: varchar("image_path", { length: 1000 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Letters (نامه‌ها) ── */
export const letters = pgTable("letters", {
  id: serial("id").primaryKey(),
  letterNumber: varchar("letter_number", { length: 100 }).notNull(),
  companyId: integer("company_id").references(() => companies.id),
  registrationDate: varchar("registration_date", { length: 20 }).default("1404/01/01").notNull(),
  letterDate: varchar("letter_date", { length: 20 }).notNull(),
  customerLetterDate: varchar("customer_letter_date", { length: 20 }),
  customerLetterNumber: varchar("customer_letter_number", { length: 100 }),
  requestType: varchar("request_type", { length: 100 }).notNull(),
  communicationMethod: varchar("communication_method", { length: 100 }),
  communicationId: varchar("communication_id", { length: 255 }),
  description: text("description"),
  phone: varchar("phone", { length: 100 }),
  fax: varchar("fax", { length: 100 }),
  contactPerson: varchar("contact_person", { length: 255 }),
  referralDepartment: varchar("referral_department", { length: 255 }),
  savePath: varchar("save_path", { length: 1000 }),
  status: varchar("status", { length: 50 }).default("received").notNull(),
  // Final confirmation fields for "تاییدیه استعلام" - represents actual sale
  isFinalConfirmed: boolean("is_final_confirmed").default(false).notNull(),
  finalConfirmedAt: timestamp("final_confirmed_at"),
  finalConfirmedBy: integer("final_confirmed_by").references(() => users.id),
  confirmedProformaId: integer("confirmed_proforma_id"), // Which proforma this confirmation is for
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/* ── Letter Attachments ── */
export const letterAttachments = pgTable("letter_attachments", {
  id: serial("id").primaryKey(),
  letterId: integer("letter_id").references(() => letters.id).notNull(),
  attachmentType: varchar("attachment_type", { length: 100 }).notNull(),
  fileName: varchar("file_name", { length: 500 }).notNull(),
  filePath: varchar("file_path", { length: 1000 }).notNull(),
  fileSize: integer("file_size"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Proforma Invoice Types ── */
export const proformaTypes = pgTable("proforma_types", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  defaultTextBefore: text("default_text_before"),
  defaultTextAfter: text("default_text_after"),
  defaultTextLastPage: text("default_text_last_page"),
  signatureText: text("signature_text"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Proforma Invoices ── */
export const proformaInvoices = pgTable("proforma_invoices", {
  id: serial("id").primaryKey(),
  proformaNumber: varchar("proforma_number", { length: 100 }).notNull(),
  proformaTypeId: integer("proforma_type_id").references(() => proformaTypes.id),
  letterId: integer("letter_id").references(() => letters.id),
  companyId: integer("company_id").references(() => companies.id),
  issueDate: varchar("issue_date", { length: 20 }).notNull(),
  validityDays: integer("validity_days").default(30),
  showTotal: boolean("show_total").default(true).notNull(),
  subtotal: numeric("subtotal", { precision: 18, scale: 2 }).default("0"),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }).default("0"),
  discountAmount: numeric("discount_amount", { precision: 18, scale: 2 }).default("0"),
  taxPercent: numeric("tax_percent", { precision: 5, scale: 2 }).default("10"),
  taxAmount: numeric("tax_amount", { precision: 18, scale: 2 }).default("0"),
  insurancePercent: numeric("insurance_percent", { precision: 5, scale: 2 }).default("0"),
  insuranceAmount: numeric("insurance_amount", { precision: 18, scale: 2 }).default("0"),
  travelCost: numeric("travel_cost", { precision: 18, scale: 2 }).default("0"),
  transportCost: numeric("transport_cost", { precision: 18, scale: 2 }).default("0"),
  totalAmount: numeric("total_amount", { precision: 18, scale: 2 }).default("0"),
  textBefore: text("text_before"),
  textAfter: text("text_after"),
  textLastPage: text("text_last_page"),
  signatureText: text("signature_text"),
  status: varchar("status", { length: 50 }).default("draft").notNull(),
  proformaDescription: text("proforma_description"),
  managerComment: text("manager_comment"),
  createdBy: integer("created_by").references(() => users.id),
  approvedBy: integer("approved_by").references(() => users.id),
  globalMultiplierPercent: numeric("global_multiplier_percent", { precision: 5, scale: 2 }),
  targetAmount: numeric("target_amount", { precision: 18, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/* ── Proforma Invoice Items ── */
export const proformaItems = pgTable("proforma_items", {
  id: serial("id").primaryKey(),
  proformaId: integer("proforma_id").references(() => proformaInvoices.id).notNull(),
  equipmentId: integer("equipment_id").references(() => equipment.id),
  description: text("description").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).default("1"),
  unitPrice: numeric("unit_price", { precision: 18, scale: 2 }).default("0"),
  pointCount: integer("point_count"),
  totalPrice: numeric("total_price", { precision: 18, scale: 2 }).default("0"),
  rowOrder: integer("row_order").default(0),
  isSelected: boolean("is_selected").default(true),
  multiplierPercent: numeric("multiplier_percent", { precision: 5, scale: 2 }),
  paramValues: jsonb("param_values"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Price History ── */
export const priceHistory = pgTable("price_history", {
  id: serial("id").primaryKey(),
  equipmentId: integer("equipment_id").references(() => equipment.id).notNull(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  proformaId: integer("proforma_id").references(() => proformaInvoices.id),
  unitPrice: numeric("unit_price", { precision: 18, scale: 2 }).notNull(),
  pointCount: integer("point_count"),
  quantity: numeric("quantity", { precision: 10, scale: 2 }),
  priceDate: varchar("price_date", { length: 20 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Contracts / قراردادها ── */
export const contracts = pgTable("contracts", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  contractNumber: varchar("contract_number", { length: 255 }).notNull(),
  title: varchar("title", { length: 500 }),
  startDate: varchar("start_date", { length: 20 }).notNull(),
  endDate: varchar("end_date", { length: 20 }).notNull(),
  description: text("description"),
  filePath: varchar("file_path", { length: 1000 }),
  fileName: varchar("file_name", { length: 500 }),
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ── Workflow / Kartabl ── */
export const workflowItems = pgTable("workflow_items", {
  id: serial("id").primaryKey(),
  letterId: integer("letter_id").references(() => letters.id),
  proformaId: integer("proforma_id").references(() => proformaInvoices.id),
  fromUserId: integer("from_user_id").references(() => users.id),
  toUserId: integer("to_user_id").references(() => users.id),
  toDepartment: varchar("to_department", { length: 255 }),
  action: varchar("action", { length: 100 }).notNull(),
  comment: text("comment"),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
