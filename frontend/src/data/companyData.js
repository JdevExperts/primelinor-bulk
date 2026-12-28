/**
 * COMPANY — data for /about and /contact.
 *
 * Everything here is restricted to facts already established elsewhere in
 * the project (design brief, mockData.js). No years-in-business, order
 * counts, client counts, certifications or infrastructure claims are
 * invented — see the About page brief's explicit list of things not to
 * fabricate.
 */

export const aboutHero = {
  eyebrow: "About PrimeLinor",
  title: "Custom Printing for Businesses, Based in Noida",
  copy: "PrimeLinor supplies custom T-shirts, uniforms, corporate gifts and promotional products to businesses across India. You get clear minimums and one point of contact.",
  primaryCtaLabel: "Explore Products",
  primaryCtaTo: "/products",
  secondaryCtaLabel: "Request a Quote",
};

export const whatWeCreate = [
  {
    id: "apparel",
    title: "Custom Apparel",
    description: "T-shirts, polos, hoodies, uniforms and caps, branded with your logo.",
    art: "polo",
    color: "#22304a",
    category: "apparel",
    to: "/custom-apparel",
  },
  {
    id: "corporate-gifting",
    title: "Corporate Gifting",
    description: "Curated kits and collections for teams, clients and festivals.",
    art: "giftbox",
    color: "#5c2733",
    category: "gifting",
    to: "/corporate-gifting",
  },
  {
    id: "promotional-products",
    title: "Promotional Products",
    description: "Bottles, bags, pens and notebooks that keep your brand visible.",
    art: "pen",
    color: "#22304a",
    category: "promotional",
    to: "/promotional-products",
  },
  {
    id: "employee-event-kits",
    title: "Employee & Event Kits",
    description: "Welcome kits, onboarding sets and attendee merchandise.",
    art: "kit",
    color: "#3c4a63",
    category: "kits",
    to: "/corporate-gift-kits",
  },
];

export const valuePoints = [
  { title: "Flexible Quantities", description: "Product-level minimums instead of one fixed order size." },
  { title: "Product-Level MOQs", description: "Each product carries its own minimum, not a blanket rule." },
  { title: "Custom Branding", description: "Your logo, printed or embroidered in the position you choose." },
  { title: "Artwork Approval", description: "You confirm artwork and placement before production." },
  { title: "PAN India Supply", description: "Delivered wherever your teams or events are." },
  { title: "Dedicated Support", description: "A point of contact from enquiry through to delivery." },
];

export const howPrimeLinorWorks = [
  { title: "Explore products", description: "Browse apparel, gifting and promotional products." },
  { title: "Choose your requirement", description: "Pick products, colours and quantities." },
  { title: "Share your logo", description: "Send your artwork and preferred print position." },
  { title: "Request a quote", description: "Share your requirement with our team." },
  { title: "Confirm and produce", description: "We confirm details and get to work." },
];

export const qualityStatements = [
  "Every product and branding detail is reviewed before production begins.",
  "Final artwork placement and commercial terms are confirmed with you directly, before anything is produced.",
];

/* ------------------------------------------------------------------ */
/* Contact page                                                        */
/* ------------------------------------------------------------------ */

export const contactHero = {
  eyebrow: "Contact",
  title: "Contact PrimeLinor",
  copy: "Tell us what you're looking for and the PrimeLinor team can help you choose the right products, quantities and customization approach.",
};

export const contactChannels = [
  {
    id: "business-enquiry",
    title: "Business Enquiry",
    description: "Tell us what you need using the form — our team will follow up directly.",
  },
  {
    id: "whatsapp",
    title: "Chat with Our Team",
    description: "Continue the conversation on WhatsApp.",
    action: "whatsapp",
  },
  {
    id: "email",
    title: "Email Us",
    description: "Send us your requirement directly by email.",
    action: "email",
  },
];

export const enquiryInterests = [
  { id: "apparel", label: "Custom Apparel" },
  { id: "gifting", label: "Corporate Gifting" },
  { id: "promotional", label: "Promotional Products" },
  { id: "kits", label: "Employee / Event Kits" },
  { id: "bulk", label: "Bulk Order" },
  { id: "other", label: "Something Else" },
];
