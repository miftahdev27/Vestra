/** Default values + types for DB-backed settings (site, theme, nav, home). Safe for client import. */
/** A payment option managed from Admin → Settings. `cod` needs no details; `manual` shows the number + instructions. */
export type PayMethod = {
  id: string; labelEn: string; labelBn: string; kind: "cod" | "manual"; enabled: boolean;
  number: string; instructionsEn: string; instructionsBn: string;
};
export const DEFAULT_PAYMENTS: PayMethod[] = [
  { id: "cod", labelEn: "Cash on Delivery", labelBn: "ক্যাশ অন ডেলিভারি", kind: "cod", enabled: true, number: "", instructionsEn: "", instructionsBn: "" },
  { id: "bkash", labelEn: "bKash", labelBn: "বিকাশ", kind: "manual", enabled: true, number: "01711-000000", instructionsEn: "Send the order total to this bKash number, then paste the TrxID in the order notes. We confirm within business hours.", instructionsBn: "অর্ডারের মোট টাকা এই বিকাশ নম্বরে পাঠান, তারপর TrxID অর্ডার নোটে লিখুন। ব্যবসার সময়ে আমরা কনফার্ম করব।" },
  { id: "nagad", labelEn: "Nagad", labelBn: "নগদ", kind: "manual", enabled: false, number: "01711-000000", instructionsEn: "Send the order total to this Nagad number and paste the TrxID in the order notes.", instructionsBn: "অর্ডারের মোট টাকা এই নগদ নম্বরে পাঠিয়ে TrxID অর্ডার নোটে লিখুন।" },
  { id: "bank", labelEn: "Bank transfer", labelBn: "ব্যাংক ট্রান্সফার", kind: "manual", enabled: false, number: "", instructionsEn: "We will send the account details after you place the order.", instructionsBn: "অর্ডার করার পর আমরা অ্যাকাউন্টের বিবরণ পাঠাব।" },
];

export type SiteSettings = {
  payments: PayMethod[];
  siteNameEn: string; siteNameBn: string; taglineEn: string; taglineBn: string;
  defaultLocale: "en" | "bn"; currencySymbol: string; currencyPosition: "before" | "after"; bnDigits: boolean;
  deliveryInside: number; deliveryOutside: number; freeThreshold: number;
  email: string; phone: string; addressEn: string; addressBn: string; hoursEn: string; hoursBn: string;
  social: { instagram: string; facebook: string; tiktok: string; youtube: string };
  orderPrefix: string; lowStock: number; maintenance: boolean;
};
export const DEFAULT_SITE: SiteSettings = {
  payments: DEFAULT_PAYMENTS,
  siteNameEn: "VESTRA", siteNameBn: "ভেস্ট্রা", taglineEn: "Wear the quiet loud.", taglineBn: "নীরবতাকে পরো উচ্চস্বরে।",
  defaultLocale: "en", currencySymbol: "৳", currencyPosition: "before", bnDigits: false,
  deliveryInside: 70, deliveryOutside: 130, freeThreshold: 3000,
  email: "hello@vestra.studio", phone: "+880 1711-000000",
  addressEn: "House 12, Road 7, Gulshan 1, Dhaka 1212", addressBn: "বাড়ি ১২, রোড ৭, গুলশান ১, ঢাকা ১২১২",
  hoursEn: "Sat–Thu · 11am – 9pm", hoursBn: "শনি–বৃহস্পতি · সকাল ১১টা – রাত ৯টা",
  social: { instagram: "https://instagram.com", facebook: "https://facebook.com", tiktok: "https://tiktok.com", youtube: "https://youtube.com" },
  orderPrefix: "VS", lowStock: 5, maintenance: false,
};

export type Palette = {
  bg: string; surface: string; text: string; muted: string; border: string; accent: string;
  accentText: string; sale: string; success: string; header: string; footer: string;
};
export type ThemeSettings = {
  preset: string; light: Palette; dark: Palette; radiusButton: number; radiusCard: number;
  headingFont: string; bodyFont: string; bnFont: string; fontScale: number;
  grain: boolean; cursor: boolean; sway: boolean; loader: boolean; motion: "full" | "reduced" | "off";
  defaultMode: "light" | "dark" | "system"; logoLight: string; logoDark: string; favicon: string;
};
const L = (p: Partial<Palette>): Palette => ({
  bg: "#F4F2EE", surface: "#FFFFFF", text: "#0E0E0E", muted: "#6B6B66", border: "#DAD7D0", accent: "#C6FF3D",
  accentText: "#0E0E0E", sale: "#FF3B1D", success: "#1F9D55", header: "#F4F2EE", footer: "#0E0E0E", ...p,
});
const D = (p: Partial<Palette>): Palette => ({
  bg: "#0B0B0A", surface: "#151514", text: "#F4F2EE", muted: "#9A9A93", border: "#2A2A28", accent: "#C6FF3D",
  accentText: "#0E0E0E", sale: "#FF5A3D", success: "#2FBF6B", header: "#0B0B0A", footer: "#151514", ...p,
});
export const THEME_PRESETS: Record<string, { label: string; light: Palette; dark: Palette }> = {
  "acid-lime": { label: "Acid Lime (default)", light: L({}), dark: D({}) },
  monochrome: { label: "Monochrome", light: L({ accent: "#0E0E0E", accentText: "#FFFFFF", bg: "#F5F5F5", header: "#F5F5F5" }), dark: D({ accent: "#F4F2EE", accentText: "#0B0B0A" }) },
  "sand-terracotta": { label: "Sand & Terracotta", light: L({ bg: "#EFE6DA", header: "#EFE6DA", surface: "#FBF7F1", border: "#D9CBB8", accent: "#C4552D", accentText: "#FFFFFF", text: "#2A1E16", muted: "#7A6656", footer: "#2A1E16" }), dark: D({ bg: "#1A1410", header: "#1A1410", surface: "#241C16", border: "#3A2E25", accent: "#E07A4F", text: "#F3E9DC" }) },
  "midnight-blue": { label: "Midnight Blue", light: L({ bg: "#EEF1F6", header: "#EEF1F6", border: "#D3D9E4", accent: "#2747FF", accentText: "#FFFFFF", text: "#0B1430", muted: "#5B6684", footer: "#0B1430" }), dark: D({ bg: "#070B1A", header: "#070B1A", surface: "#0F1630", border: "#1F2A4D", accent: "#6F86FF", accentText: "#070B1A", text: "#E8ECF8" }) },
  forest: { label: "Forest", light: L({ bg: "#EEF0E8", header: "#EEF0E8", border: "#D2D7C6", accent: "#2F5D3A", accentText: "#FFFFFF", text: "#16201A", muted: "#5F6B60", footer: "#16201A" }), dark: D({ bg: "#0C120E", header: "#0C120E", surface: "#141C16", border: "#25302A", accent: "#8BC79A", accentText: "#0C120E" }) },
  "rose-studio": { label: "Rose Studio", light: L({ bg: "#F7EEEE", header: "#F7EEEE", border: "#E6D3D3", accent: "#FF7AA8", accentText: "#1A0E12", text: "#1A0E12", muted: "#7D6168", footer: "#1A0E12" }), dark: D({ bg: "#140B0E", header: "#140B0E", surface: "#1E1216", border: "#3A2329", accent: "#FF8FB6", accentText: "#140B0E" }) },
};
export const DEFAULT_THEME: ThemeSettings = {
  preset: "acid-lime", light: L({}), dark: D({}), radiusButton: 2, radiusCard: 2,
  headingFont: "syne", bodyFont: "inter", bnFont: "hind", fontScale: 1,
  grain: true, cursor: true, sway: true, loader: true, motion: "full", defaultMode: "light",
  logoLight: "", logoDark: "", favicon: "",
};
/** Curated fonts — keys map to next/font CSS variables declared in src/lib/fonts.ts */
export const FONT_OPTIONS: { key: string; label: string; bn?: boolean }[] = [
  { key: "syne", label: "Syne" }, { key: "space", label: "Space Grotesk" }, { key: "playfair", label: "Playfair Display" },
  { key: "inter", label: "Inter" }, { key: "dmsans", label: "DM Sans" }, { key: "poppins", label: "Poppins" },
  { key: "hind", label: "Hind Siliguri", bn: true }, { key: "notobn", label: "Noto Sans Bengali", bn: true },
];

export type NavLink = { labelEn: string; labelBn: string; href: string };
export type NavSettings = { header: NavLink[]; footerShop: NavLink[]; footerHelp: NavLink[] };
export const DEFAULT_NAV: NavSettings = {
  header: [
    { labelEn: "Shop", labelBn: "শপ", href: "/shop" },
    { labelEn: "Collections", labelBn: "কালেকশন", href: "/collections" },
    { labelEn: "Lookbook", labelBn: "লুকবুক", href: "/lookbook" },
    { labelEn: "About", labelBn: "আমাদের কথা", href: "/about" },
    { labelEn: "Journal", labelBn: "জার্নাল", href: "/journal" },
    { labelEn: "Contact", labelBn: "যোগাযোগ", href: "/contact" },
  ],
  footerShop: [
    { labelEn: "All products", labelBn: "সব পণ্য", href: "/shop" },
    { labelEn: "New arrivals", labelBn: "নতুন এসেছে", href: "/shop?sort=newest" },
    { labelEn: "On sale", labelBn: "সেল", href: "/shop?sale=1" },
    { labelEn: "Collections", labelBn: "কালেকশন", href: "/collections" },
  ],
  footerHelp: [
    { labelEn: "Shipping & Returns", labelBn: "ডেলিভারি ও রিটার্ন", href: "/pages/shipping" },
    { labelEn: "Size Guide", labelBn: "সাইজ গাইড", href: "/pages/size-guide" },
    { labelEn: "FAQ", labelBn: "প্রশ্নোত্তর", href: "/pages/faq" },
    { labelEn: "Privacy Policy", labelBn: "গোপনীয়তা নীতি", href: "/pages/privacy" },
    { labelEn: "Terms", labelBn: "শর্তাবলি", href: "/pages/terms" },
  ],
};

export const HOME_SECTIONS = ["rail", "marquee", "newArrivals", "editorial", "categories", "bestsellers", "lookbook", "values", "gallery", "testimonials", "newsletter"] as const;
export type HomeSettings = { sections: { id: string; visible: boolean }[]; railProductIds: number[] };
export const DEFAULT_HOME: HomeSettings = { sections: HOME_SECTIONS.map((id) => ({ id, visible: true })), railProductIds: [] };

/** WCAG contrast ratio between two hex colors. */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const h = hex.replace("#", "");
    if (h.length !== 6) return 0;
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
