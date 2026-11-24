/** Static brand config. Most values are overridable from Admin → Settings (stored in DB). */
export const BRAND = {
  name: "VESTRA",
  taglineEn: "Wear the quiet loud.",
  taglineBn: "নীরবতাকে পরো উচ্চস্বরে।",
};
export const LOCALES = ["en", "bn"] as const;
export type Locale = (typeof LOCALES)[number];
export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);
export const SIZES = ["S", "M", "L", "XL", "2XL"];
export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
export const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
