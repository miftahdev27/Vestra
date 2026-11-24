/** Curated font set (next/font). Theme settings pick which CSS variable maps to heading/body. */
import { Syne, Inter, JetBrains_Mono, Hind_Siliguri, Space_Grotesk, Playfair_Display, DM_Sans, Poppins, Noto_Sans_Bengali } from "next/font/google";
const syne = Syne({ subsets: ["latin"], variable: "--f-syne", weight: ["500", "600", "700", "800"] });
const inter = Inter({ subsets: ["latin"], variable: "--f-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono", weight: ["400", "500"] });
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], variable: "--f-hind", weight: ["400", "500", "600", "700"] });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--f-space", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--f-playfair", preload: false });
const dmsans = DM_Sans({ subsets: ["latin"], variable: "--f-dmsans", preload: false });
const poppins = Poppins({ subsets: ["latin"], variable: "--f-poppins", weight: ["400", "500", "600", "700"], preload: false });
const notobn = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--f-notobn", preload: false });
export const fontVars = [syne, inter, mono, hind, space, playfair, dmsans, poppins, notobn].map((f) => f.variable).join(" ");
