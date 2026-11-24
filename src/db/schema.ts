/**
 * VESTRA database schema (Drizzle ORM / PostgreSQL).
 * Money is always stored as integer whole taka.
 * Customer-facing text is stored bilingually as <field>En / <field>Bn (Bn falls back to En).
 */
import {
  pgTable, serial, text, integer, boolean, timestamp, jsonb, index, uniqueIndex,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  nameEn: text("name_en").notNull(),
  nameBn: text("name_bn").notNull().default(""),
  image: text("image").notNull().default(""),
  position: integer("position").notNull().default(0),
}, (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]);

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  titleEn: text("title_en").notNull(),
  titleBn: text("title_bn").notNull().default(""),
  descEn: text("desc_en").notNull().default(""),
  descBn: text("desc_bn").notNull().default(""),
  banner: text("banner").notNull().default(""),
  position: integer("position").notNull().default(0),
}, (t) => [uniqueIndex("collections_slug_idx").on(t.slug)]);

export type ColorOpt = { name: string; nameBn?: string; hex: string };

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  nameEn: text("name_en").notNull(),
  nameBn: text("name_bn").notNull().default(""),
  shortEn: text("short_en").notNull().default(""),
  shortBn: text("short_bn").notNull().default(""),
  descEn: text("desc_en").notNull().default(""),
  descBn: text("desc_bn").notNull().default(""),
  careEn: text("care_en").notNull().default(""),
  careBn: text("care_bn").notNull().default(""),
  categoryId: integer("category_id"),
  collectionId: integer("collection_id"),
  price: integer("price").notNull(),
  oldPrice: integer("old_price"),
  sku: text("sku").notNull().default(""),
  tags: text("tags").notNull().default(""),
  status: text("status").notNull().default("active"), // active | draft | archived
  featured: boolean("featured").notNull().default(false),
  isNew: boolean("is_new").notNull().default(false),
  bestseller: boolean("bestseller").notNull().default(false),
  colors: jsonb("colors").$type<ColorOpt[]>().notNull().default([]),
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("products_slug_idx").on(t.slug), index("products_cat_idx").on(t.categoryId)]);

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  url: text("url").notNull(),
  type: text("type").notNull().default("gallery"), // front | back | hanger | gallery
  position: integer("position").notNull().default(0),
}, (t) => [index("pimg_product_idx").on(t.productId)]);

export const productVariants = pgTable("product_variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  size: text("size").notNull(),
  color: text("color").notNull().default(""),
  stock: integer("stock").notNull().default(0),
}, (t) => [index("pvar_product_idx").on(t.productId)]);

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().default(""),
  division: text("division").notNull().default(""),
  district: text("district").notNull().default(""),
  area: text("area").notNull().default(""),
  address: text("address").notNull().default(""),
  deliveryMethod: text("delivery_method").notNull().default("inside"),
  deliveryCharge: integer("delivery_charge").notNull().default(0),
  paymentMethod: text("payment_method").notNull().default("cod"),
  notes: text("notes").notNull().default(""),
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull().default(0),
  total: integer("total").notNull(),
  couponCode: text("coupon_code").notNull().default(""),
  status: text("status").notNull().default("pending"), // pending | confirmed | shipped | delivered | cancelled
  locale: text("locale").notNull().default("en"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("orders_number_idx").on(t.orderNumber), index("orders_created_idx").on(t.createdAt)]);

/** Snapshot of product data at purchase time, so deleting products never breaks orders. */
export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id"),
  name: text("name").notNull(),
  image: text("image").notNull().default(""),
  size: text("size").notNull().default(""),
  color: text("color").notNull().default(""),
  price: integer("price").notNull(),
  qty: integer("qty").notNull(),
}, (t) => [index("oitems_order_idx").on(t.orderId)]);

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  type: text("type").notNull().default("percent"), // percent | fixed
  value: integer("value").notNull(),
  minOrder: integer("min_order").notNull().default(0),
  expiresAt: timestamp("expires_at"),
  usageLimit: integer("usage_limit"),
  used: integer("used").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [uniqueIndex("coupons_code_idx").on(t.code)]);

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  subject: text("subject").notNull().default(""),
  body: text("body").notNull(),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subscribers = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("subscribers_email_idx").on(t.email)]);

/** Key/value JSON settings: site, theme, nav, home, adminPassword, themePresets */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

/** Overrides for the content registry (src/lib/content-registry.ts). */
export const content = pgTable("content", {
  key: text("key").primaryKey(),
  en: text("en").notNull().default(""),
  bn: text("bn").notNull().default(""),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const journalPosts = pgTable("journal_posts", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  titleEn: text("title_en").notNull(),
  titleBn: text("title_bn").notNull().default(""),
  excerptEn: text("excerpt_en").notNull().default(""),
  excerptBn: text("excerpt_bn").notNull().default(""),
  bodyEn: text("body_en").notNull().default(""),
  bodyBn: text("body_bn").notNull().default(""),
  cover: text("cover").notNull().default(""),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("journal_slug_idx").on(t.slug)]);

export const testimonials = pgTable("testimonials", {
  id: serial("id").primaryKey(),
  nameEn: text("name_en").notNull(),
  nameBn: text("name_bn").notNull().default(""),
  quoteEn: text("quote_en").notNull(),
  quoteBn: text("quote_bn").notNull().default(""),
  location: text("location").notNull().default(""),
  rating: integer("rating").notNull().default(5),
});

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  thumb: text("thumb").notNull().default(""),
  name: text("name").notNull(),
  size: integer("size").notNull().default(0),
  width: integer("width").notNull().default(0),
  height: integer("height").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activityLog = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull().default(""),
  details: text("details").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Stores data needed to undo the last bulk action. */
export const undoStack = pgTable("undo_stack", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  payload: jsonb("payload").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
