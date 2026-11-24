/**
 * Extra catalogue entries added after the original 12-product seed.
 * Shared by `src/lib/seed.ts` (fresh installs) and `scripts/add-products.ts`
 * (incremental add to an already seeded database). Each entry maps 1:1 to the
 * columns of the `products` table plus a programmatic garment image type.
 */
export type CatalogColor = [name: string, nameBn: string, hex: string];
export type CatalogProduct = {
  name: string;
  nameBn: string;
  category: string; // category slug
  price: number;
  oldPrice: number | null;
  colors: CatalogColor[];
  garment: string; // garment svg type, see src/lib/garments.ts
  collection: string; // collection slug
  shortEn: string;
  shortBn: string;
  descEn: string;
  descBn: string;
  careEn: string;
  careBn: string;
  featured?: boolean;
  isNew?: boolean;
  bestseller?: boolean;
};

export const EXTRA_PRODUCTS: CatalogProduct[] = [
  {
    name: "Faded Logo Tee", nameBn: "ফেডেড লোগো টি", category: "t-shirts", price: 1190, oldPrice: 1490,
    colors: [["Black", "কালো", "1C1C1C"], ["Sand", "স্যান্ড", "CDBB9C"]], garment: "graphic", collection: "street-archive",
    shortEn: "Washed-out chest logo on a soft, broken-in cotton tee.", shortBn: "নরম, সহজে গায়ে বসা কটন টি-তে ফিকে লোগো।",
    descEn: "Screen-printed then garment-washed so the print looks like it has been in your drawer for years. Boxy body, ribbed collar, slightly dropped shoulder.",
    descBn: "প্রিন্ট করার পর গার্মেন্ট-ওয়াশ করা, তাই দেখে মনে হয় বছরের পর বছর আপনার ড্রয়ারেই ছিল। বক্সি বডি, রিবড কলার, সামান্য ড্রপ শোল্ডার।",
    careEn: "100% cotton, 210 GSM. Wash cold inside out, do not iron the print.", careBn: "১০০% কটন, ২১০ জিএসএম। উল্টো করে ঠান্ডা পানিতে ধুন, প্রিন্টে ইস্ত্রি করবেন না।",
    isNew: true,
  },
  {
    name: "Blank Canvas Long Sleeve", nameBn: "ব্ল্যাংক ক্যানভাস লং স্লিভ", category: "t-shirts", price: 1690, oldPrice: null,
    colors: [["Off-white", "অফ-হোয়াইট", "ECE8DF"], ["Navy", "নেভি", "1D2A4A"]], garment: "tee", collection: "everyday-essentials",
    shortEn: "A clean long sleeve with a wide ribbed cuff and a straight hem.", shortBn: "চওড়া রিবড কাফ ও সোজা হেমের পরিচ্ছন্ন লং স্লিভ।",
    descEn: "The layer under everything else. Mid-weight combed cotton, a neat crew neckline and cuffs that actually stay put under a jacket sleeve.",
    descBn: "সবকিছুর নিচের লেয়ার। মিড-ওয়েট কম্বড কটন, পরিপাটি ক্রু নেকলাইন আর জ্যাকেটের হাতার নিচে ঠিকভাবে বসে থাকা কাফ।",
    careEn: "100% combed cotton, 220 GSM. Machine wash cold, dry flat.", careBn: "১০০% কম্বড কটন, ২২০ জিএসএম। ঠান্ডা পানিতে মেশিন ওয়াশ, বিছিয়ে শুকান।",
    isNew: true, featured: true,
  },
  {
    name: "Dhaka Nights Tee", nameBn: "ঢাকা নাইটস টি", category: "t-shirts", price: 1390, oldPrice: 1590,
    colors: [["Black", "কালো", "141414"], ["Lime", "লাইম", "C6FF3D"]], garment: "graphic", collection: "midnight-drop",
    shortEn: "Back print of the city after midnight, front pocket badge.", shortBn: "মধ্যরাতের শহরের পিঠ-প্রিন্ট, সামনে পকেট ব্যাজ।",
    descEn: "A love letter to the rickshaw lights on Kazi Nazrul Avenue. Water-based ink, a small chest badge and a full back print that gets softer with every wash.",
    descBn: "কাজী নজরুল Avenue-এর রিকশার আলোর জন্য একটি প্রেমপত্র। ওয়াটার-বেসড কালি, বুকে ছোট ব্যাজ আর পিঠে বড় প্রিন্ট — প্রতিবার ধোয়ায় নরম হয়।",
    careEn: "100% cotton, 230 GSM. Wash cold, inside out.", careBn: "১০০% কটন, ২৩০ জিএসএম। ঠান্ডা পানিতে উল্টো করে ধুন।",
    isNew: true, bestseller: true,
  },
  {
    name: "Static Crewneck", nameBn: "স্ট্যাটিক ক্রু নেক", category: "hoodies", price: 2990, oldPrice: null,
    colors: [["Heather Grey", "হেদার গ্রে", "9A9C9E"], ["Black", "কালো", "1A1A1A"]], garment: "hoodie", collection: "everyday-essentials",
    shortEn: "Brushed fleece crewneck with a boxy, cropped body.", shortBn: "বক্সি, ক্রপড বডির ব্রাশড ফ্লিস ক্রু নেক।",
    descEn: "All the warmth of the hoodie without the hood. Heavy loopback fleece, ribbed collar, cuffs and hem, cut wide through the body and short at the waist.",
    descBn: "হুড ছাড়াই হুডির উষ্ণতা। ভারী লুপব্যাক ফ্লিস, রিবড কলার, কাফ ও হেম, বডিতে চওড়া আর কোমরে ছোট কাট।",
    careEn: "80% cotton, 20% polyester, 360 GSM. Wash cold, dry flat.", careBn: "৮০% কটন, ২০% পলিয়েস্টার, ৩৬০ জিএসএম। ঠান্ডা পানিতে ধুন, বিছিয়ে শুকান।",
    isNew: true,
  },
  {
    name: "Sandstorm Hoodie", nameBn: "স্যান্ডস্টর্ম হুডি", category: "hoodies", price: 3690, oldPrice: 4490,
    colors: [["Sand", "স্যান্ড", "CDBB9C"], ["Off-white", "অফ-হোয়াইট", "ECE8DF"]], garment: "hoodie", collection: "summer-utility",
    shortEn: "Dusty neutral hoodie with a double-layer hood.", shortBn: "ডাবল-লেয়ার হুডসহ ধুলো-রঙা নিউট্রাল হুডি।",
    descEn: "A desert palette for a city that never gets cold enough. Heavyweight brushed fleece, deep kangaroo pocket and a hood that stands on its own.",
    descBn: "যে শহরে কখনো যথেষ্ট ঠান্ডা পড়ে না, তার জন্য মরু-রঙের প্যালেট। ভারী ব্রাশড ফ্লিস, গভীর ক্যাঙ্গারু পকেট আর নিজে দাঁড়িয়ে থাকা হুড।",
    careEn: "80% cotton, 20% polyester, 380 GSM. Wash cold, dry flat.", careBn: "৮০% কটন, ২০% পলিয়েস্টার, ৩৮০ জিএসএম। ঠান্ডা পানিতে ধুন, বিছিয়ে শুকান।",
    isNew: true, featured: true,
  },
  {
    name: "Halo Fleece Hoodie", nameBn: "হ্যালো ফ্লিস হুডি", category: "hoodies", price: 3390, oldPrice: null,
    colors: [["Charcoal", "চারকোল", "3B3D40"], ["Lime", "লাইম", "C6FF3D"]], garment: "zip", collection: "midnight-drop",
    shortEn: "Zip-through fleece with reflective drawcords.", shortBn: "রিফ্লেক্টিভ ড্র-কর্ডসহ জিপ-থ্রু ফ্লিস।",
    descEn: "A full-zip layer built for late rides home. Brushed interior, two-way zip, reflective cord tips that catch headlights.",
    descBn: "রাতে বাড়ি ফেরার জন্য তৈরি ফুল-জিপ লেয়ার। ব্রাশড ভেতর, টু-ওয়ে জিপ, হেডলাইটে ঝলকে ওঠা রিফ্লেক্টিভ কর্ড।",
    careEn: "80% cotton, 20% polyester, 340 GSM. Zip up before washing.", careBn: "৮০% কটন, ২০% পলিয়েস্টার, ৩৪০ জিএসএম। ধোয়ার আগে জিপ লাগান।",
    isNew: true,
  },
  {
    name: "Poolside Camp Shirt", nameBn: "পুলসাইড ক্যাম্প শার্ট", category: "shirts", price: 2490, oldPrice: 2990,
    colors: [["Sky", "আকাশি", "7FA8D6"], ["Off-white", "অফ-হোয়াইট", "ECE8DF"]], garment: "shirt", collection: "summer-utility",
    shortEn: "Airy camp-collar shirt in washed cotton voile.", shortBn: "ওয়াশড কটন ভয়েলে হালকা ক্যাম্প-কলার শার্ট।",
    descEn: "Cut wide and short with a camp collar that sits flat when open. Breathes through the hottest afternoon of the year.",
    descBn: "চওড়া ও ছোট কাট, খোলা অবস্থায় সমানভাবে বসে থাকা ক্যাম্প কলার। বছরের সবচেয়ে গরম দুপুরেও আরাম দেয়।",
    careEn: "100% cotton voile. Wash cold, hang dry, warm iron.", careBn: "১০০% কটন ভয়েল। ঠান্ডা পানিতে ধুন, ঝুলিয়ে শুকান, হালকা ইস্ত্রি।",
    isNew: true,
  },
  {
    name: "Blackout Boxy Shirt", nameBn: "ব্ল্যাকআউট বক্সি শার্ট", category: "shirts", price: 2690, oldPrice: null,
    colors: [["Black", "কালো", "141414"], ["Charcoal", "চারকোল", "3B3D40"]], garment: "shirt", collection: "midnight-drop",
    shortEn: "Matte black shirt with tonal buttons and a boxy cut.", shortBn: "টোনাল বোতাম ও বক্সি কাটের ম্যাট কালো শার্ট।",
    descEn: "Tonal from collar to hem. A quiet, all-black shirt in a matte cotton twill that photographs like a shadow and wears like a favourite.",
    descBn: "কলার থেকে হেম পর্যন্ত একই রঙ। ম্যাট কটন টুইলের নিরব, পুরো কালো শার্ট — ছবিতে ছায়ার মতো, পরতে প্রিয়টির মতো।",
    careEn: "100% cotton twill. Wash cold with dark colours.", careBn: "১০০% কটন টুইল। গাঢ় রঙের সাথে ঠান্ডা পানিতে ধুন।",
    isNew: true, featured: true,
  },
  {
    name: "Gingham Picnic Shirt", nameBn: "গিংহাম পিকনিক শার্ট", category: "shirts", price: 2390, oldPrice: null,
    colors: [["Navy Gingham", "নেভি গিংহাম", "1D2A4A"]], garment: "plaid", collection: "everyday-essentials",
    shortEn: "Small-check cotton shirt with a relaxed point collar.", shortBn: "রিল্যাক্সড পয়েন্ট কলারের ছোট চেক কটন শার্ট।",
    descEn: "A check small enough to read as a solid from across the street. Softened cotton, mother-of-pearl buttons and a clean straight hem.",
    descBn: "এত ছোট চেক যে রাস্তার ওপার থেকে এক রঙের মতো দেখায়। নরম কটন, মাদার-অব-পার্ল বোতাম আর পরিষ্কার সোজা হেম।",
    careEn: "100% cotton. Wash cold, iron while damp.", careBn: "১০০% কটন। ঠান্ডা পানিতে ধুন, ভেজা অবস্থায় ইস্ত্রি।",
  },
  {
    name: "Storm Coach Jacket", nameBn: "স্টর্ম কোচ জ্যাকেট", category: "jackets", price: 4590, oldPrice: 5290,
    colors: [["Olive", "অলিভ", "5A5E3C"], ["Black", "কালো", "121212"]], garment: "bomber", collection: "street-archive",
    shortEn: "Lightweight coach jacket with snap front and side pockets.", shortBn: "স্ন্যাপ ফ্রন্ট ও সাইড পকেটের হালকা কোচ জ্যাকেট।",
    descEn: "A packable shell for the monsoon commute. Snap placket, elasticated cuffs, angled welt pockets and a lining that dries in minutes.",
    descBn: "বর্ষার যাতায়াতের জন্য ভাঁজ করে রাখা যায় এমন শেল। স্ন্যাপ প্লাকেট, ইলাস্টিক কাফ, কৌণিক পকেট আর মিনিটে শুকিয়ে যাওয়া লাইনিং।",
    careEn: "100% nylon shell. Wipe clean or hand wash cold.", careBn: "১০০% নাইলন শেল। মুছে পরিষ্কার করুন বা ঠান্ডা পানিতে হাতে ধুন।",
    isNew: true, bestseller: true,
  },
  {
    name: "Washed Denim Overshirt", nameBn: "ওয়াশড ডেনিম ওভারশার্ট", category: "jackets", price: 4990, oldPrice: null,
    colors: [["Indigo", "ইন্ডিগো", "27375E"], ["Black", "কালো", "1A1A1A"]], garment: "trucker", collection: "everyday-essentials",
    shortEn: "Softened 11 oz denim overshirt you can wear open.", shortBn: "খোলা অবস্থায় পরার মতো নরম ১১ আউন্স ডেনিম ওভারশার্ট।",
    descEn: "One wash, so it moves from day one. Wear it buttoned as a shirt or open over a tee; the twin chest pockets are cut big enough for a phone.",
    descBn: "একবার ওয়াশ করা, তাই প্রথম দিন থেকেই নরম। শার্টের মতো বোতাম লাগিয়ে বা টি-শার্টের ওপর খুলে পরুন; বুকের দুই পকেটে ফোন অনায়াসে ধরে।",
    careEn: "100% cotton denim. Wash rarely, inside out, cold.", careBn: "১০০% কটন ডেনিম। কম ধুন, উল্টো করে, ঠান্ডা পানিতে।",
    featured: true,
  },
  {
    name: "Nightfall Varsity", nameBn: "নাইটফল ভার্সিটি", category: "jackets", price: 6490, oldPrice: 7990,
    colors: [["Black", "কালো", "121212"], ["Off-white", "অফ-হোয়াইট", "ECE8DF"]], garment: "bomber", collection: "midnight-drop",
    shortEn: "Heavy varsity jacket with contrast sleeves and ribbed trims.", shortBn: "কনট্রাস্ট হাতা ও রিবড ট্রিমের ভারী ভার্সিটি জ্যাকেট।",
    descEn: "Our most substantial outer layer. Wool-blend body, contrast sleeves, chenille patch on the chest and a quilted lining that shrugs off winter mornings.",
    descBn: "আমাদের সবচেয়ে ভারী আউটার লেয়ার। উল-ব্লেন্ড বডি, কনট্রাস্ট হাতা, বুকে চেনিল প্যাচ আর শীতের সকালকে হেলাফেলা করা কুইল্টেড লাইনিং।",
    careEn: "Shell 60% wool, 40% polyester. Dry clean only.", careBn: "শেল ৬০% উল, ৪০% পলিয়েস্টার। শুধু ড্রাই ক্লিন।",
    isNew: true, featured: true, bestseller: true,
  },
  {
    name: "Pleated Wide Trousers", nameBn: "প্লিটেড ওয়াইড ট্রাউজার", category: "pants", price: 3290, oldPrice: null,
    colors: [["Black", "কালো", "1A1A1A"], ["Sand", "স্যান্ড", "CDBB9C"]], garment: "cargo", collection: "everyday-essentials",
    shortEn: "Double-pleated trousers with a wide, straight leg.", shortBn: "ডাবল-প্লিটেড ও চওড়া সোজা পায়ের ট্রাউজার।",
    descEn: "Dressed up, worn easy. Double front pleats, a high waist and a wide leg that breaks over any shoe. Hidden side pockets keep the line clean.",
    descBn: "সাজানো, তবু সহজ। সামনে ডাবল প্লিট, উঁচু কোমর আর যেকোনো জুতার ওপর পড়ে যাওয়া চওড়া পা। লুকানো পকেট লাইন পরিষ্কার রাখে।",
    careEn: "70% cotton, 30% viscose. Dry clean or hand wash cold.", careBn: "৭০% কটন, ৩০% ভিসকস। ড্রাই ক্লিন বা ঠান্ডা পানিতে হাতে ধুন।",
    featured: true,
  },
  {
    name: "Field Cargo Shorts", nameBn: "ফিল্ড কার্গো শর্টস", category: "pants", price: 2190, oldPrice: 2590,
    colors: [["Olive", "অলিভ", "5A5E3C"], ["Sand", "স্যান্ড", "CDBB9C"]], garment: "cargo", collection: "summer-utility",
    shortEn: "Above-knee ripstop cargo shorts with four pockets.", shortBn: "হাঁটুর ওপরে, চার পকেটের রিপস্টপ কার্গো শর্টস।",
    descEn: "Cut just above the knee, with two deep side pockets and a drawcord waist that adjusts without a belt.",
    descBn: "হাঁটুর ঠিক ওপরে কাটা, দুটি গভীর সাইড পকেট আর বেল্ট ছাড়াই অ্যাডজাস্ট হওয়া ড্র-কর্ড কোমর।",
    careEn: "100% cotton ripstop. Wash cold, tumble dry low.", careBn: "১০০% কটন রিপস্টপ। ঠান্ডা পানিতে ধুন, কম তাপে ড্রায়ার।",
    isNew: true,
  },
  {
    name: "Relaxed Track Pants", nameBn: "রিল্যাক্সড ট্র্যাক প্যান্ট", category: "pants", price: 2490, oldPrice: null,
    colors: [["Black", "কালো", "141414"], ["Heather Grey", "হেদার গ্রে", "9A9C9E"]], garment: "sweat", collection: "street-archive",
    shortEn: "Straight-leg track pants with side taping.", shortBn: "সাইড টেপিংসহ স্ট্রেইট লেগ ট্র্যাক প্যান্ট।",
    descEn: "The sharpest way to be comfortable. Straight legs, side taping, zip back pocket and a flat drawcord waist.",
    descBn: "আরাম পাওয়ার সবচেয়ে স্মার্ট উপায়। সোজা পা, সাইড টেপিং, পেছনে জিপ পকেট আর ফ্ল্যাট ড্র-কর্ড কোমর।",
    careEn: "80% cotton, 20% polyester. Wash cold, dry flat.", careBn: "৮০% কটন, ২০% পলিয়েস্টার। ঠান্ডা পানিতে ধুন, বিছিয়ে শুকান।",
  },
  {
    name: "Archive Bucket Hat", nameBn: "আর্কাইভ বাকেট হ্যাট", category: "accessories", price: 1290, oldPrice: null,
    colors: [["Black", "কালো", "151515"], ["Natural", "ন্যাচারাল", "E6DCC6"]], garment: "cap", collection: "street-archive",
    shortEn: "Washed cotton bucket hat with a soft, packable brim.", shortBn: "নরম, ভাঁজযোগ্য ব্রিমের ওয়াশড কটন বাকেট হ্যাট।",
    descEn: "A soft bucket that folds into a bag and comes out looking the same. Stitched eyelets and an inner band that keeps its shape.",
    descBn: "ব্যাগে ভাঁজ করে রাখা যায় আর বের করলে একই রকম দেখায় এমন নরম বাকেট। সেলাই করা আইলেট ও আকৃতি ধরে রাখা ভেতরের ব্যান্ড।",
    careEn: "100% cotton. Spot clean only.", careBn: "১০০% কটন। শুধু দাগ পরিষ্কার করুন।",
    isNew: true,
  },
  {
    name: "Studio Canvas Tote", nameBn: "স্টুডিও ক্যানভাস টোট", category: "accessories", price: 1390, oldPrice: 1690,
    colors: [["Natural", "ন্যাচারাল", "E6DCC6"], ["Olive", "অলিভ", "5A5E3C"]], garment: "tote", collection: "summer-utility",
    shortEn: "Boxy canvas tote with an internal laptop sleeve.", shortBn: "ভেতরে ল্যাপটপ স্লিভসহ বক্সি ক্যানভাস টোট।",
    descEn: "A wider, shorter tote with a padded laptop sleeve, a magnetic closure and handles long enough to sit on the shoulder.",
    descBn: "আরও চওড়া, কম লম্বা টোট — প্যাডেড ল্যাপটপ স্লিভ, ম্যাগনেটিক ক্লোজার আর কাঁধে বসার মতো লম্বা হাতল।",
    careEn: "100% cotton canvas. Spot clean or hand wash cold.", careBn: "১০০% কটন ক্যানভাস। হাতে ঠান্ডা পানিতে ধুন।",
    isNew: true, bestseller: true,
  },
  {
    name: "Utility Crossbody", nameBn: "ইউটিলিটি ক্রসবডি", category: "accessories", price: 1890, oldPrice: null,
    colors: [["Black", "কালো", "141414"], ["Olive", "অলিভ", "5A5E3C"]], garment: "tote", collection: "midnight-drop",
    shortEn: "Compact crossbody with a webbing strap and zip pocket.", shortBn: "ওয়েবিং স্ট্র্যাপ ও জিপ পকেটের কমপ্যাক্ট ক্রসবডি।",
    descEn: "Phone, keys, cards and nothing else. A compact ripstop body on an adjustable webbing strap that sits flat across the chest.",
    descBn: "ফোন, চাবি, কার্ড — আর কিছু নয়। অ্যাডজাস্টেবল ওয়েবিং স্ট্র্যাপে কমপ্যাক্ট রিপস্টপ বডি, বুকে সমানভাবে বসে।",
    careEn: "100% nylon ripstop. Wipe clean.", careBn: "১০০% নাইলন রিপস্টপ। মুছে পরিষ্কার করুন।",
  },
];

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
