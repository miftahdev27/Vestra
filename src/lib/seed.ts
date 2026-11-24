/**
 * Seed data. Runs automatically once per process if the DB has no categories
 * (also runnable manually: `npx tsx scripts/seed.ts`).
 */
import { db } from "@/db";
import { sql } from "drizzle-orm";
import * as s from "@/db/schema";
import { DEFAULT_SITE, DEFAULT_THEME, DEFAULT_NAV, DEFAULT_HOME } from "./settings-defaults";
import { EXTRA_PRODUCTS, slugify } from "./catalog";

const g = globalThis as typeof globalThis & { __vestraSeed?: Promise<void> };
export function ensureSeeded() {
  if (!g.__vestraSeed) g.__vestraSeed = seedIfEmpty().catch((e) => { g.__vestraSeed = undefined; throw e; });
  return g.__vestraSeed;
}

// Deterministic PRNG so stock is reproducible
let seedN = 7;
const rnd = () => ((seedN = (seedN * 16807) % 2147483647) / 2147483647);

type P = [string, string, string, number, number | null, [string, string, string][], string, string, string, string, string, string, string, string];
// name, nameBn, category, price, oldPrice, colors[name,nameBn,hex], garmentType, collection, shortEn, shortBn, descEn, descBn, careEn, careBn
const PRODUCTS: P[] = [
  ["Void Oversized Tee", "ভয়েড ওভারসাইজড টি", "t-shirts", 1290, 1690, [["Black", "কালো", "141414"], ["Off-white", "অফ-হোয়াইট", "ECE8DF"]], "tee", "everyday-essentials",
    "Heavyweight 240 GSM cotton tee with a dropped shoulder and boxy drape.", "ড্রপ শোল্ডার ও বক্সি ড্রেপসহ ২৪০ জিএসএম হেভিওয়েট কটন টি।",
    "The Void is the tee we wear the most. Knitted from 240 GSM combed cotton, it holds its shape wash after wash. Dropped shoulders, a slightly cropped body and a thick ribbed collar that never bacon-necks.", "ভয়েড আমাদের সবচেয়ে বেশি পরা টি-শার্ট। ২৪০ জিএসএম কম্বড কটনে বোনা, বারবার ধোয়ার পরেও আকৃতি ঠিক থাকে। ড্রপ শোল্ডার, সামান্য ক্রপড বডি আর মোটা রিবড কলার।",
    "100% combed cotton, 240 GSM. Machine wash cold, inside out. Do not tumble dry.", "১০০% কম্বড কটন, ২৪০ জিএসএম। উল্টো করে ঠান্ডা পানিতে মেশিন ওয়াশ। ড্রায়ারে দেবেন না।"],
  ["Lime Pulse Graphic Tee", "লাইম পালস গ্রাফিক টি", "t-shirts", 1390, null, [["White", "সাদা", "F2F0EA"], ["Lime", "লাইম", "C6FF3D"]], "graphic", "street-archive",
    "Screen-printed chest graphic with an oversized back print.", "বুকে স্ক্রিন-প্রিন্ট গ্রাফিক ও পিঠে বড় প্রিন্ট।",
    "A loud little badge on the chest, a manifesto on the back. Hand screen-printed in Dhaka with water-based inks that soften with every wear.", "বুকে ছোট্ট উচ্চকিত ব্যাজ, পিঠে একটি ঘোষণা। ঢাকায় হাতে স্ক্রিন-প্রিন্ট করা, ওয়াটার-বেসড কালিতে যা প্রতিবার পরার সাথে নরম হয়।",
    "100% cotton, 220 GSM. Wash cold inside out. Do not iron on print.", "১০০% কটন, ২২০ জিএসএম। উল্টো করে ঠান্ডা পানিতে ধুন। প্রিন্টের ওপর ইস্ত্রি করবেন না।"],
  ["Shadow Heavy Hoodie", "শ্যাডো হেভি হুডি", "hoodies", 3490, 4290, [["Black", "কালো", "1A1A1A"], ["Charcoal", "চারকোল", "3B3D40"]], "hoodie", "midnight-drop",
    "380 GSM brushed fleece in a boxy, cropped fit.", "বক্সি, ক্রপড ফিটে ৩৮০ জিএসএম ব্রাশড ফ্লিস।",
    "Our heaviest hoodie. 380 GSM loopback fleece brushed on the inside, a double-layer hood that stands on its own and a kangaroo pocket deep enough for a paperback.", "আমাদের সবচেয়ে ভারী হুডি। ভেতরে ব্রাশ করা ৩৮০ জিএসএম লুপব্যাক ফ্লিস, নিজে দাঁড়িয়ে থাকা ডাবল-লেয়ার হুড আর গভীর ক্যাঙ্গারু পকেট।",
    "80% cotton, 20% polyester, 380 GSM. Wash cold, dry flat.", "৮০% কটন, ২০% পলিয়েস্টার, ৩৮০ জিএসএম। ঠান্ডা পানিতে ধুন, বিছিয়ে শুকান।"],
  ["Ash Zip Hoodie", "অ্যাশ জিপ হুডি", "hoodies", 3290, null, [["Ash Grey", "অ্যাশ গ্রে", "A7A8A4"], ["Sand", "স্যান্ড", "CDBB9C"]], "zip", "everyday-essentials",
    "Full-zip hoodie with a brushed interior and metal hardware.", "ব্রাশড ইন্টেরিয়র ও মেটাল জিপসহ ফুল-জিপ হুডি।",
    "The layer that goes over everything. Two-way metal zip, split kangaroo pockets and a softly brushed interior for Dhaka's short winters and long air-conditioned offices.", "সবকিছুর ওপর পরার লেয়ার। টু-ওয়ে মেটাল জিপ, দুই ভাগের পকেট আর নরম ব্রাশড ভেতর — ঢাকার ছোট শীত আর লম্বা এসি অফিসের জন্য।",
    "80% cotton, 20% polyester, 330 GSM. Zip up before washing.", "৮০% কটন, ২০% পলিয়েস্টার, ৩৩০ জিএসএম। ধোয়ার আগে জিপ লাগান।"],
  ["Strike Plaid Shirt", "স্ট্রাইক প্লেইড শার্ট", "shirts", 2590, 2990, [["Navy Plaid", "নেভি প্লেইড", "1D2A4A"]], "plaid", "summer-utility",
    "Short-sleeve boxy shirt in navy plaid with green panels.", "সবুজ প্যানেলসহ নেভি প্লেইড শর্ট-স্লিভ বক্সি শার্ট।",
    "Our hero piece for the season. Yarn-dyed navy plaid, contrast green sleeve panels and a camp collar. Cut wide and short to wear open over a tee or buttoned all the way up.", "এই সিজনের প্রধান পোশাক। ইয়ার্ন-ডাইড নেভি প্লেইড, কনট্রাস্ট সবুজ স্লিভ প্যানেল আর ক্যাম্প কলার। টি-শার্টের ওপর খোলা বা পুরো বোতাম লাগিয়ে পরুন।",
    "100% yarn-dyed cotton. Wash cold with similar colors. Warm iron.", "১০০% ইয়ার্ন-ডাইড কটন। একই রঙের সাথে ঠান্ডা পানিতে ধুন। হালকা গরম ইস্ত্রি।"],
  ["Stripe Poplin Shirt", "স্ট্রাইপ পপলিন শার্ট", "shirts", 2390, null, [["Sky Blue Stripe", "আকাশি স্ট্রাইপ", "7FA8D6"]], "stripe", "summer-utility",
    "Lightweight, breathable poplin with a crisp vertical stripe.", "হালকা, আরামদায়ক পপলিনে ঝকঝকে লম্বা স্ট্রাইপ।",
    "Crisp cotton poplin that breathes through a Baishakh afternoon. Relaxed short sleeves, a clean point collar and mother-of-pearl effect buttons.", "বৈশাখের দুপুরেও আরাম দেয় এমন কটন পপলিন। রিল্যাক্সড শর্ট স্লিভ, পরিষ্কার পয়েন্ট কলার।",
    "100% cotton poplin, 110 GSM. Wash cold, hang dry, iron while damp.", "১০০% কটন পপলিন। ঠান্ডা পানিতে ধুন, ঝুলিয়ে শুকান, ভেজা অবস্থায় ইস্ত্রি করুন।"],
  ["Noir Bomber Jacket", "নোয়ার বোম্বার জ্যাকেট", "jackets", 5990, 7490, [["Black", "কালো", "121212"]], "bomber", "midnight-drop",
    "Satin-finish bomber with ribbed trims and a lime utility tab.", "রিবড ট্রিম ও লাইম ইউটিলিটি ট্যাবসহ সাটিন-ফিনিশ বোম্বার।",
    "A satin shell that catches streetlight, quilted lining for warmth without weight, chunky ribbed trims and a hidden inner pocket sized for a phone and a metro card.", "স্ট্রিটলাইটে ঝলমলে সাটিন শেল, হালকা কিন্তু উষ্ণ কুইল্টেড লাইনিং, মোটা রিবড ট্রিম আর ফোন রাখার গোপন পকেট।",
    "Shell 100% polyester satin. Lining 100% polyester. Dry clean recommended.", "শেল ১০০% পলিয়েস্টার সাটিন। লাইনিং ১০০% পলিয়েস্টার। ড্রাই ক্লিন বাঞ্ছনীয়।"],
  ["Raw Denim Trucker", "র ডেনিম ট্রাকার", "jackets", 5490, null, [["Indigo", "ইন্ডিগো", "27375E"]], "trucker", "street-archive",
    "Structured 13.5 oz denim jacket that fades with you.", "১৩.৫ আউন্সের স্ট্রাকচার্ড ডেনিম জ্যাকেট, যা সময়ের সাথে রং বদলায়।",
    "Unwashed 13.5 oz indigo denim with brass shank buttons and twin chest pockets. Stiff on day one, uniquely yours by month three.", "আনওয়াশড ১৩.৫ আউন্স ইন্ডিগো ডেনিম, ব্রাস বোতাম ও দুটি বুক পকেট। প্রথম দিন শক্ত, তৃতীয় মাসে একান্তই আপনার।",
    "100% cotton denim. Wash rarely, inside out, cold. Colour will transfer at first.", "১০০% কটন ডেনিম। কম ধুন, উল্টো করে ঠান্ডা পানিতে। শুরুতে রং ছাড়তে পারে।"],
  ["Cargo Utility Pants", "কার্গো ইউটিলিটি প্যান্ট", "pants", 3190, 3790, [["Olive", "অলিভ", "5A5E3C"], ["Black", "কালো", "1A1A1A"]], "cargo", "summer-utility",
    "Six-pocket relaxed fit cargo in garment-washed ripstop.", "গার্মেন্ট-ওয়াশড রিপস্টপে ছয় পকেটের রিল্যাক্সড কার্গো।",
    "Six pockets, all of them useful. Garment-washed cotton ripstop with a relaxed straight leg, adjustable hem toggles and a gusseted crotch that moves when you do.", "ছয়টি পকেট, সবগুলোই কাজের। রিল্যাক্সড স্ট্রেইট লেগ, অ্যাডজাস্টেবল হেম টগল আর চলাফেরায় আরামদায়ক কাট।",
    "100% cotton ripstop. Wash cold, tumble dry low.", "১০০% কটন রিপস্টপ। ঠান্ডা পানিতে ধুন, কম তাপে ড্রায়ার।"],
  ["Wide Leg Sweatpants", "ওয়াইড লেগ সোয়েটপ্যান্ট", "pants", 2790, null, [["Heather Grey", "হেদার গ্রে", "9A9C9E"]], "sweat", "everyday-essentials",
    "Wide-cut fleece sweatpants with elastic cuffs.", "ইলাস্টিক কাফসহ ওয়াইড-কাট ফ্লিস সোয়েটপ্যান্ট।",
    "Wide through the leg, gathered at the cuff, heavy enough to look intentional. The pair you'll change into the second you get home — and then wear back out.", "পায়ে চওড়া, কাফে কুঁচি, যথেষ্ট ভারী। বাড়ি ফিরেই যেটা পরবেন — আবার সেটা পরেই বের হবেন।",
    "80% cotton, 20% polyester, 340 GSM. Wash cold, dry flat.", "৮০% কটন, ২০% পলিয়েস্টার, ৩৪০ জিএসএম। ঠান্ডা পানিতে ধুন।"],
  ["Signal Cap", "সিগন্যাল ক্যাপ", "accessories", 990, 1290, [["Black", "কালো", "151515"], ["Lime", "লাইম", "C6FF3D"]], "cap", "street-archive",
    "6-panel cotton twill cap with embroidered front logo.", "এমব্রয়ডারি লোগোসহ ৬-প্যানেল কটন টুইল ক্যাপ.",
    "A structured six-panel in brushed cotton twill, raised embroidery up front and a brass slide closure at the back. One size, adjustable.", "ব্রাশড কটন টুইলের স্ট্রাকচার্ড সিক্স-প্যানেল, সামনে উঁচু এমব্রয়ডারি আর পেছনে ব্রাস স্লাইড ক্লোজার।",
    "100% cotton twill. Spot clean only.", "১০০% কটন টুইল। শুধু দাগ পরিষ্কার করুন।"],
  ["Everyday Tote", "এভরিডে টোট", "accessories", 1190, null, [["Natural", "ন্যাচারাল", "E6DCC6"], ["Black", "কালো", "1A1A1A"]], "tote", "everyday-essentials",
    "Heavy 16 oz canvas tote with an inner zip pocket.", "ভেতরে জিপ পকেটসহ ১৬ আউন্স ভারী ক্যানভাস টোট।",
    "Fits a 15\" laptop, a hoodie and lunch. 16 oz canvas, reinforced handles long enough for the shoulder and an inner zip pocket for keys.", "১৫ ইঞ্চি ল্যাপটপ, একটি হুডি আর দুপুরের খাবার ধরে যায়। ১৬ আউন্স ক্যানভাস, মজবুত হাতল ও ভেতরে চাবির জন্য জিপ পকেট।",
    "100% cotton canvas. Spot clean or hand wash cold.", "১০০% কটন ক্যানভাস। হাতে ঠান্ডা পানিতে ধুন।"],
];

async function seedIfEmpty() {
  const [{ n }] = (await db.execute(sql`select count(*)::int as n from categories`)).rows as { n: number }[];
  if (n > 0) return;
  console.log("[seed] seeding VESTRA demo data…");
  const cats = await db.insert(s.categories).values([
    ["t-shirts", "T-Shirts", "টি-শার্ট", "tee-141414"], ["hoodies", "Hoodies", "হুডি", "hoodie-1a1a1a"], ["shirts", "Shirts", "শার্ট", "plaid-1d2a4a"],
    ["jackets", "Jackets", "জ্যাকেট", "bomber-121212"], ["pants", "Pants", "প্যান্ট", "cargo-5a5e3c"], ["accessories", "Accessories", "অ্যাক্সেসরিজ", "cap-c6ff3d"],
  ].map(([slug, en, bn, img], i) => ({ slug, nameEn: en, nameBn: bn, image: `/garment/${img}-front.svg`, position: i }))).returning();
  const cols = await db.insert(s.collections).values([
    { slug: "midnight-drop", titleEn: "Midnight Drop", titleBn: "মিডনাইট ড্রপ", descEn: "Heavy blacks and satin sheen for the after-hours city.", descBn: "রাতের শহরের জন্য গাঢ় কালো ও সাটিনের দীপ্তি।", banner: "/images/editorial.jpg" },
    { slug: "everyday-essentials", titleEn: "Everyday Essentials", titleBn: "এভরিডে এসেনশিয়ালস", descEn: "The pieces you reach for without thinking. Built to be worn to death.", descBn: "না ভেবেই যে পোশাকগুলো হাতে নেন। বারবার পরার জন্য তৈরি।", banner: "/images/look-2.jpg" },
    { slug: "street-archive", titleEn: "Street Archive", titleBn: "স্ট্রিট আর্কাইভ", descEn: "Graphics, denim and signals from five years of Dhaka streets.", descBn: "ঢাকার রাস্তার পাঁচ বছরের গ্রাফিক, ডেনিম ও সংকেত।", banner: "/images/look-3.jpg" },
    { slug: "summer-utility", titleEn: "Summer Utility", titleBn: "সামার ইউটিলিটি", descEn: "Breathable shirts and ripstop cargos for forty-degree days.", descBn: "চল্লিশ ডিগ্রির দিনের জন্য আরামদায়ক শার্ট ও রিপস্টপ কার্গো।", banner: "/images/look-1.jpg" },
  ].map((c, i) => ({ ...c, position: i }))).returning();
  const catId = (slug: string) => cats.find((c) => c.slug === slug)!.id;
  const colId = (slug: string) => cols.find((c) => c.slug === slug)!.id;
  const featured = [0, 2, 4, 6, 8, 3, 1, 10], news = [1, 3, 5, 7, 9, 11], best = [0, 2, 4, 8];
  for (let i = 0; i < PRODUCTS.length; i++) {
    const [name, nameBn, cat, price, old, colors, type, col, se, sb, de, dbn, ce, cb] = PRODUCTS[i];
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const [p] = await db.insert(s.products).values({
      slug, nameEn: name, nameBn, shortEn: se, shortBn: sb, descEn: de, descBn: dbn, careEn: ce, careBn: cb,
      categoryId: catId(cat), collectionId: colId(col), price, oldPrice: old, sku: `VS-${String(i + 1).padStart(3, "0")}`,
      tags: [cat, type, col].join(","), status: "active", featured: featured.includes(i), isNew: news.includes(i), bestseller: best.includes(i),
      colors: colors.map(([n, nb, hex]) => ({ name: n, nameBn: nb, hex: `#${hex}` })),
      createdAt: new Date(Date.now() - (PRODUCTS.length - i) * 86400000),
    }).returning();
    const hex = colors[0][2].toLowerCase();
    await db.insert(s.productImages).values([
      { productId: p.id, url: `/garment/${type}-${hex}-front.svg`, type: "front", position: 0 },
      { productId: p.id, url: `/garment/${type}-${hex}-back.svg`, type: "back", position: 1 },
      { productId: p.id, url: `/garment/${type}-${hex}-front.svg`, type: "hanger", position: 2 },
      ...(colors[1] ? [{ productId: p.id, url: `/garment/${type}-${colors[1][2].toLowerCase()}-front.svg`, type: "gallery", position: 3 }] : []),
    ]);
    const sizes = cat === "accessories" ? ["One Size"] : ["S", "M", "L", "XL", "2XL"];
    await db.insert(s.productVariants).values(sizes.map((size, k) => ({ productId: p.id, size, stock: (i + k) % 7 === 3 ? 0 : Math.floor(rnd() * 25) + 1 })));
  }
  // Extra catalogue added after the original launch line (see src/lib/catalog.ts)
  for (let i = 0; i < EXTRA_PRODUCTS.length; i++) {
    const e = EXTRA_PRODUCTS[i];
    const [p] = await db.insert(s.products).values({
      slug: slugify(e.name), nameEn: e.name, nameBn: e.nameBn, shortEn: e.shortEn, shortBn: e.shortBn,
      descEn: e.descEn, descBn: e.descBn, careEn: e.careEn, careBn: e.careBn,
      categoryId: catId(e.category), collectionId: colId(e.collection), price: e.price, oldPrice: e.oldPrice,
      sku: `VS-${String(PRODUCTS.length + i + 1).padStart(3, "0")}`,
      tags: [e.category, e.garment, e.collection].join(","), status: "active",
      featured: !!e.featured, isNew: !!e.isNew, bestseller: !!e.bestseller,
      colors: e.colors.map(([n, nb, hex]) => ({ name: n, nameBn: nb, hex: `#${hex}` })),
      createdAt: new Date(Date.now() - (EXTRA_PRODUCTS.length - i) * 3600000),
    }).returning();
    const hex = e.colors[0][2].toLowerCase();
    await db.insert(s.productImages).values([
      { productId: p.id, url: `/garment/${e.garment}-${hex}-front.svg`, type: "front", position: 0 },
      { productId: p.id, url: `/garment/${e.garment}-${hex}-back.svg`, type: "back", position: 1 },
      { productId: p.id, url: `/garment/${e.garment}-${hex}-front.svg`, type: "hanger", position: 2 },
      ...(e.colors[1] ? [{ productId: p.id, url: `/garment/${e.garment}-${e.colors[1][2].toLowerCase()}-front.svg`, type: "gallery", position: 3 }] : []),
    ]);
    const sizes = e.category === "accessories" ? ["One Size"] : ["S", "M", "L", "XL", "2XL"];
    await db.insert(s.productVariants).values(sizes.map((size, k) => ({ productId: p.id, size, stock: (i + k) % 7 === 3 ? 0 : ((i * 3 + k * 5) % 24) + 1 })));
  }
  await db.insert(s.coupons).values([
    { code: "WELCOME10", type: "percent", value: 10, minOrder: 0 },
    { code: "VESTRA20", type: "percent", value: 20, minOrder: 4000 },
  ]);
  await db.insert(s.testimonials).values([
    { nameEn: "Ayesha R.", nameBn: "আয়েশা র.", location: "Dhanmondi", quoteEn: "The Void tee is genuinely heavy — survived thirty washes and still looks new. I own it in both colours now.", quoteBn: "ভয়েড টি সত্যিই ভারী — ত্রিশবার ধোয়ার পরেও নতুনের মতো। এখন দুই রঙেই আছে।" },
    { nameEn: "Siam K.", nameBn: "সিয়াম ক.", location: "Chattogram", quoteEn: "Ordered on Sunday, got it Tuesday in Chattogram. The plaid shirt fits exactly like the size guide said.", quoteBn: "রবিবার অর্ডার, মঙ্গলবার চট্টগ্রামে পেয়েছি। প্লেইড শার্টটা সাইজ গাইড অনুযায়ী একদম ঠিক।" },
    { nameEn: "Mehjabin T.", nameBn: "মেহজাবিন ত.", location: "Uttara", quoteEn: "Finally a local brand that doesn't feel local-brand. The hoodie hood actually stands up.", quoteBn: "অবশেষে এমন একটা দেশি ব্র্যান্ড যেটা মান নিয়ে আপস করে না। হুডির হুড সত্যিই দাঁড়িয়ে থাকে।" },
    { nameEn: "Arif H.", nameBn: "আরিফ হ.", location: "Sylhet", quoteEn: "Exchanged a size with zero hassle. The cargo pants are now my everyday uniform.", quoteBn: "কোনো ঝামেলা ছাড়াই সাইজ বদলেছি। কার্গো প্যান্ট এখন আমার প্রতিদিনের ইউনিফর্ম।" },
  ]);
  await db.insert(s.journalPosts).values([
    { slug: "how-to-wear-oversized", cover: "/images/look-2.jpg", publishedAt: new Date(Date.now() - 20 * 86400000),
      titleEn: "How to wear oversized without drowning in it", titleBn: "ওভারসাইজড পোশাক পরার সঠিক উপায়",
      excerptEn: "Proportion is everything. Three rules we use in the studio when styling boxy fits.", excerptBn: "অনুপাতই সব। বক্সি ফিট স্টাইল করার তিনটি নিয়ম।",
      bodyEn: "<p>Oversized is a silhouette, not a size. The trick is balancing volume with something deliberate.</p><h2>1. Anchor the shoulder</h2><p>A dropped shoulder should land just past your own — never at the elbow.</p><h2>2. Crop or tuck</h2><p>A boxy tee looks best ending at the hip. Half-tuck longer pieces into wide trousers.</p><h2>3. One loud thing</h2><p>If the top is big, keep the trouser clean. If the cargo is loud, wear the Void tee.</p>",
      bodyBn: "<p>ওভারসাইজড একটি সিলুয়েট, সাইজ নয়। আসল কৌশল হলো ভলিউমের সাথে ভারসাম্য রাখা।</p><h2>১. কাঁধ ঠিক রাখুন</h2><p>ড্রপ শোল্ডার আপনার কাঁধের একটু পরে পড়বে — কনুইতে নয়।</p><h2>২. ক্রপ বা টাক</h2><p>বক্সি টি কোমর পর্যন্ত সবচেয়ে ভালো দেখায়।</p><h2>৩. একটাই উচ্চকিত জিনিস</h2><p>টপ বড় হলে প্যান্ট সাধারণ রাখুন।</p>" },
    { slug: "behind-the-midnight-drop", cover: "/images/editorial.jpg", publishedAt: new Date(Date.now() - 9 * 86400000),
      titleEn: "Behind the Midnight Drop", titleBn: "মিডনাইট ড্রপের পেছনের গল্প",
      excerptEn: "Satin samples, three failed hoods and one very long night in Old Dhaka.", excerptBn: "সাটিনের স্যাম্পল, তিনটি ব্যর্থ হুড আর পুরান ঢাকায় এক দীর্ঘ রাত।",
      bodyEn: "<p>The Midnight Drop started with a single swatch of black satin that looked grey under fluorescent light and electric under sodium lamps.</p><p>We went through three hood patterns before the Shadow Hoodie's double-layer hood stood up on its own. The bomber took eleven samples.</p><p>The lookbook was shot in one night between Shankhari Bazar and Sadarghat, with a single light and a very patient crew.</p>",
      bodyBn: "<p>মিডনাইট ড্রপের শুরু একটি কালো সাটিনের টুকরো থেকে, যা টিউবলাইটে ধূসর আর সোডিয়াম বাতিতে ঝলমলে দেখাত।</p><p>শ্যাডো হুডির হুড নিজে দাঁড়ানোর আগে তিনটি প্যাটার্ন বদলাতে হয়েছে। বোম্বারে লেগেছে এগারোটি স্যাম্পল।</p><p>লুকবুক শুট হয়েছে শাঁখারী বাজার থেকে সদরঘাট পর্যন্ত এক রাতে।</p>" },
    { slug: "caring-for-heavyweight-cotton", cover: "/images/look-1.jpg", publishedAt: new Date(Date.now() - 3 * 86400000),
      titleEn: "Caring for heavyweight cotton", titleBn: "হেভিওয়েট কটনের যত্ন",
      excerptEn: "Cold water, inside out, never the dryer. Make a 240 GSM tee last a decade.", excerptBn: "ঠান্ডা পানি, উল্টো করে, ড্রায়ার নয়। ২৪০ জিএসএম টি টিকিয়ে রাখুন এক দশক।",
      bodyEn: "<p>Heavy cotton rewards patience. Wash cold and inside out to protect the surface and any print.</p><p>Skip the dryer: heat is what shrinks and twists cotton. Dry flat in shade — Dhaka sun bleaches black faster than you think.</p><p>Fold knits, hang wovens. Hangers stretch the shoulders of heavy tees over time.</p>",
      bodyBn: "<p>ভারী কটন ধৈর্যের প্রতিদান দেয়। ঠান্ডা পানিতে উল্টো করে ধুন।</p><p>ড্রায়ার এড়িয়ে চলুন: তাপেই কটন ছোট হয়। ছায়ায় বিছিয়ে শুকান — ঢাকার রোদ কালো রং দ্রুত ফিকে করে।</p><p>নিট ভাঁজ করে রাখুন, ওভেন ঝুলিয়ে রাখুন।</p>" },
  ]);
  await db.insert(s.settings).values([
    { key: "site", value: DEFAULT_SITE }, { key: "theme", value: DEFAULT_THEME }, { key: "nav", value: DEFAULT_NAV }, { key: "home", value: DEFAULT_HOME },
  ]).onConflictDoNothing();
  // Demo orders for the dashboard
  const prods = await db.select().from(s.products);
  const names = ["Tahmid Islam", "Sadia Afrin", "Rakib Hossain", "Farzana Akter", "Imran Chowdhury", "Nabila Karim", "Shuvo Das", "Lamia Sultana", "Ovi Rahman", "Tasnim Noor", "Jubayer Alam", "Priyanka Roy"];
  const statuses = ["delivered", "delivered", "delivered", "shipped", "confirmed", "pending", "delivered", "cancelled", "delivered", "pending", "delivered", "shipped"];
  for (let i = 0; i < names.length; i++) {
    const p1 = prods[(i * 5) % prods.length], p2 = prods[(i * 3 + 1) % prods.length];
    const items = [{ p: p1, qty: 1 }, ...(i % 2 ? [{ p: p2, qty: 2 }] : [])];
    const subtotal = items.reduce((a, b) => a + b.p.price * b.qty, 0);
    const delivery = subtotal >= 3000 ? 0 : i % 3 ? 70 : 130;
    const [o] = await db.insert(s.orders).values({
      orderNumber: `VS-${(240100 + i * 37).toString()}`, name: names[i], phone: `0171${String(1000000 + i * 7919).slice(0, 7)}`, division: i % 3 ? "Dhaka" : "Chattogram",
      district: i % 3 ? "Dhaka" : "Chattogram", area: ["Gulshan", "Mirpur", "Dhanmondi", "Uttara"][i % 4], address: `House ${i + 4}, Road ${i + 2}`,
      deliveryMethod: i % 3 ? "inside" : "outside", deliveryCharge: delivery, paymentMethod: ["cod", "bkash", "nagad"][i % 3],
      subtotal, total: subtotal + delivery, status: statuses[i], createdAt: new Date(Date.now() - (28 - i * 2.3) * 86400000),
    }).returning();
    await db.insert(s.orderItems).values(items.map(({ p, qty }) => ({ orderId: o.id, productId: p.id, name: p.nameEn, image: "", size: "M", color: (p.colors as s.ColorOpt[])[0]?.name || "", price: p.price, qty })));
  }
  const imgs = await db.select().from(s.productImages);
  for (const it of await db.select().from(s.orderItems)) {
    const im = imgs.find((x) => x.productId === it.productId && x.type === "front");
    if (im) await db.execute(sql`update order_items set image = ${im.url} where id = ${it.id}`);
  }
  await db.insert(s.activityLog).values({ action: "seed", entity: "system", details: "Demo data created" });
  console.log("[seed] done");
}
