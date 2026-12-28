/**
 * SITE CONFIG — navigation, mega menu, and footer. None of this is catalog
 * data and none of it will ever come from the Catalog API; it stays a
 * frontend-owned concern even after full backend integration.
 */

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

/**
 * Slim top bar rendered above the main header on every public page
 * (components/layout/AnnouncementBar.jsx). Phone/WhatsApp comes from
 * `businessConfig` below, not duplicated here. One stable message —
 * no rotation/carousel — per the current design brief.
 */
export const announcementBar = {
  bulkLabel: "Bulk & Custom Orders",
  sampleCta: {
    label: "Get Your Sample Today",
    labelShort: "Get Sample",
    to: "/contact",
  },
};

export const primaryNav = [
  { id: "products", label: "Products", href: "/products", hasMegaMenu: true },
  { id: "solutions", label: "Solutions", href: "/solutions" },
  { id: "gifting", label: "Corporate Gifting", href: "/corporate-gifting" },
  { id: "about", label: "About", href: "/about" },
];

/** `category` is a real backend category slug; `href` is any other page. */
export const productsMegaMenu = [
  {
    id: "apparel",
    title: "Apparel",
    items: [
      { label: "T-Shirts", category: "tshirts" },
      { label: "Polo T-Shirts", category: "polo" },
      { label: "Hoodies & Sweatshirts", category: "hoodies" },
      { label: "Uniforms", category: "uniforms" },
      { label: "Caps", category: "caps" },
      { label: "All Apparel", category: "apparel" },
    ],
  },
  {
    id: "drinkware-bags",
    title: "Drinkware & Bags",
    items: [
      { label: "Bottles", category: "bottles" },
      { label: "Tumblers & Sippers", category: "tumblers" },
      { label: "Mugs", category: "mugs" },
      { label: "Bags & Backpacks", category: "bags" },
      { label: "Tote Bags", category: "tote-bags" },
    ],
  },
  {
    id: "stationery",
    title: "Stationery & Print",
    items: [
      { label: "Notebooks & Diaries", category: "notebooks" },
      { label: "Pens", category: "pens" },
      { label: "Calendars", category: "calendars" },
      { label: "Visiting Cards", category: "visiting-cards" },
    ],
  },
  {
    id: "gifting",
    title: "Gifting & Kits",
    items: [
      { label: "Gift & Welcome Kits", category: "kits" },
      { label: "Promotional Products", category: "promotional" },
      { label: "Corporate Gifting", href: "/corporate-gifting" },
      { label: "Build Your Kit", href: "/corporate-gifting#build-kit" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

/** Every footer link must have a real destination: `category` (backend slug) or `href`. */
export const footerColumns = [
  {
    id: "products",
    title: "Products",
    links: [
      { label: "Custom T-Shirts", category: "tshirts" },
      { label: "Polo T-Shirts", category: "polo" },
      { label: "Hoodies & Sweatshirts", category: "hoodies" },
      { label: "Uniforms", category: "uniforms" },
      { label: "Bags & Backpacks", category: "bags" },
      { label: "Water Bottles", category: "bottles" },
      { label: "Notebooks & Diaries", category: "notebooks" },
      { label: "Promotional Products", category: "promotional" },
    ],
  },
  {
    id: "solutions",
    title: "Solutions",
    links: [
      { label: "Corporate Teams", href: "/solutions/corporate-teams" },
      { label: "Startups", href: "/solutions/startups" },
      { label: "Events", href: "/solutions/events-conferences" },
      { label: "Schools & Colleges", href: "/solutions/schools-colleges" },
      { label: "Marketing Campaigns", href: "/solutions/marketing-campaigns" },
      { label: "Employee Gifting", href: "/solutions/employee-gifting" },
    ],
  },
  {
    id: "gifting",
    title: "Corporate Gifting",
    links: [
      { label: "Gift & Welcome Kits", category: "kits" },
      { label: "Corporate Gifting", href: "/corporate-gifting" },
      { label: "Build Your Kit", href: "/corporate-gifting#build-kit" },
    ],
  },
  {
    id: "resources",
    title: "Resources",
    links: [
      { label: "Printing Methods", href: "/printing-methods" },
      { label: "Artwork Guidelines", href: "/artwork-guidelines" },
      { label: "How It Works", href: "/about#how-it-works" },
      { label: "Delivery Timelines", href: "/shipping-policy" },
    ],
  },
  {
    id: "company",
    title: "Company",
    links: [
      { label: "About PrimeLinor", href: "/about" },
      { label: "T-Shirt Printing in Noida", href: "/t-shirt-printing-noida" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export const footerPolicies = [
  { label: "Privacy Policy", to: "/privacy-policy" },
  { label: "Terms & Conditions", to: "/terms" },
  { label: "Shipping & Delivery", to: "/shipping-policy" },
  { label: "Return & Replacement", to: "/return-replacement-policy" },
];

/**
 * Real, official PrimeLinor social profiles. Only a network with a real
 * URL belongs here — Footer renders exactly this list, so an unconfigured
 * network (e.g. Facebook, LinkedIn) simply isn't shown rather than
 * linking nowhere.
 */
export const socialLinks = [
  {
    name: "Instagram",
    url: "https://www.instagram.com/primelinor.bulk?igsi=a2ppbDMzMGx0cGsw",
    icon: "instagram",
    ariaLabel: "PrimeLinor on Instagram",
  },
  {
    name: "YouTube",
    url: "https://youtube.com/@primelinor-bulk?si=645NgDThlRiNOr0t",
    icon: "youtube",
    ariaLabel: "PrimeLinor on YouTube",
  },
];

/**
 * BUSINESS CONFIG — the single canonical source for PrimeLinor Bulk's real
 * business identity (confirmed owner input, Phase 6B closure). Every
 * customer-facing surface that needs a phone number, address, support
 * email or website URL reads from here rather than a local literal, so a
 * future detail change touches exactly one file. `whatsappNumber` here is
 * a display-purposes fallback matching the confirmed real number — the
 * WhatsApp CTA components still ask the backend's live
 * GET /config/public for the actual click-to-chat destination, since that
 * stays the authoritative, env-driven source of truth and can honestly
 * report "not configured" per deployment.
 */
export const businessConfig = {
  businessName: "PrimeLinor Bulk",
  supportEmail: "primelinor@gmail.com",
  phoneDisplay: "+91 9599122214",
  phoneE164: "+919599122214",
  whatsappNumber: "919599122214",
  addressLines: ["D-128, 2nd Floor, Sector 10", "Noida, Uttar Pradesh 201301, India"],
  websiteUrl: "https://primelinorbulk.com",
  // Kept as its own literal (matching homeData.js's `trust.rating.url`)
  // rather than importing homeData here — that cross-module import pulled
  // the whole homeData module into the eagerly-loaded SiteLayout chain and
  // broke Seo.jsx's route-level code-splitting (main bundle +91KB,
  // measured and reverted during Phase 6B owner-input closure).
  googleMapsUrl:
    "https://www.google.com/maps/place/PrimeLinor/@28.5891563,77.3319841,17z/data=!3m1!4b1!4m6!3m5!1s0x390ce5dc2bce1395:0xeb94b99601375e18!8m2!3d28.5891563!4d77.3319841!16s%2Fg%2F11nbn1qdkb?hl=en-IN&entry=ttu&g_ep=EgoyMDI2MDgyNS4wIKXMDSoASAFQAw%3D%3D",
  instagramUrl: socialLinks.find((s) => s.name === "Instagram")?.url || null,
  youtubeUrl: socialLinks.find((s) => s.name === "YouTube")?.url || null,
};
