# PrimeLinor Bulk: SEO, UX and growth roadmap

Single source of truth for this work. Update it in the same change that completes an item.

**Status:** `[x]` done in code and checked · `[~]` partly done · `[ ]` to do · `[!]` needs the owner
**"Done" means done in the repo. It is not live until it is deployed (Phase 6).**

## Phase 1: Stop losing enquiries (bugs)
- [x] 1.1 Contact page "Request a Quote" form can't send
- [x] 1.2 "Chat with Product Expert" button does nothing (product page)
- [x] 1.3 "Chat with Us" button does nothing (empty product results)
- [x] 1.4 Colour swatches and colour filter ignore the real catalogue colours
- [x] 1.5 Deactivated test colours (`navy-p5test`) still shown publicly
- [x] 1.6 Mega menu links open the wrong or an empty category
- [x] 1.7 Footer product links ignore the category; seven links go nowhere
- [x] 1.9 Material filter misses products ("100% cotton" not found under "Cotton")
- [x] 1.10 Developer note shown to customers in the filter panel
- [x] 1.8 "Try Your Logo" promoted site-wide but works on 1 product

## Phase 2: Pages Google can rank
- [x] 2.1 A real URL for every product category
- [x] 2.2 Unique title, description, heading, intro, buying guide and FAQs per category
- [x] 2.3 All category links point at those URLs (menu, footer, cards, breadcrumbs, hero, solutions)
- [x] 2.4 Category pages in the sitemap
- [x] 2.5 Noida / Delhi NCR T-shirt printing page
- [x] 2.6 Printing methods guide
- [x] 2.7 Artwork guidelines page

## Phase 3: Technical SEO
- [x] 3.1 Server sends each page's title, description, preview image and readable content
- [x] 3.2 Missing pages return a real 404
- [x] 3.3 Structured data: business, product, breadcrumb, FAQ
- [x] 3.4 One canonical domain: www redirects, admin is noindex
- [x] 3.5 Default share image for WhatsApp and social previews
- [x] 3.6 Nginx config live (`deploy/nginx-primelinorbulk.conf`)
- [!] 3.7 Optional: remove about 50 MB of prototype images in `frontend/public/images/products`. Visitors do not download them, so this does not affect speed
- [x] 3.8 Smaller product images (WebP) for new uploads
- [x] 3.9 Safe script to shrink existing product images

## Phase 4: Wording and design
- [x] 4.1 Homepage title, description, visible main heading and calls to action
- [x] 4.2 Trust strip under the hero
- [x] 4.3 Homepage order: categories first, 8 products, FAQs
- [x] 4.4 "Get a Quote" button in the desktop header
- [x] 4.5 Quantity price table on product pages
- [x] 4.6 "From" pricing on cards
- [x] 4.7 Category grid without a lone last card
- [x] 4.8 Reworded About, Contact, Products, Solutions and Gifting titles
- [x] 4.9 About page: replace placeholder drawing
- [x] 4.10 Mobile layout check

## Phase 5: Catalogue clean-up (done in the Admin panel)
- [x] 5.1 List of exact product fixes: `docs/CATALOGUE-FIXES.md`
- [!] 5.2 Apply those fixes in Admin
- [!] 5.3 Add prices, or a starting price, to the 42 quote-only products
- [~] 5.4 Replacement college and cricket images are made; upload in Admin needs the owner to sign in. "IIM Rohtak" (same college product) and "POCO" / "Luxe Fitness" (Dry-Fit Performance) photos also need permission or replacing
- [!] 5.5 Real photos: finished orders, printing, team

## Phase 6: Launch and measure
- [x] 6.1 Deployment checklist: `docs/LAUNCH.md`
- [x] 6.1b `deployment.sh`: backup, build, deploy, checks and rollback
- [x] 6.2 Deployed backend, frontend and Nginx on 28 December 2026
- [!] 6.2b Shrink existing images (live preview: 316 of 351 images, 456 MB to 18 MB). Needs a yes from the owner
- [!] 6.3 Google Search Console: verify domain, submit sitemap
- [!] 6.4 Google Business Profile: address updated and checked. Still to do: map pin, printing category, photos, review requests, old Dial4Trade address
- [x] 6.5 Live site checked: 93 sitemap pages open, 404s, redirects, compression

## Product rotation
- [x] R1 Products page: the page was re-sorting the rotated list, so visitors saw a fixed order. Fixed
- [x] R2 Homepage apparel shelf now rotates every 3 days too. Category pages keep the order set in Admin

## Questions for the owner
- [x] Q1 Google rating: 4.8 from 56 reviews (updated on the site)
- [x] Q2 All four printing methods are offered
- [x] Q3 No permission for IIT Delhi: photo must be replaced, see 5.4
- [x] Q5 New corporate office address: D-128, 2nd Floor, Sector 10, Noida 201301 (site, structured data, quotation PDFs)
- [x] Q4 Customers can visit the office and ask for a sample. Own manufacturing, from cutting to packing (added to the homepage FAQ, Noida and About pages)
- [!] Q6 NIT AP photos: get written permission and send the image files

## Later, once Search Console has 4 to 8 weeks of data
- [ ] L1 Improve the category pages that get impressions but few clicks
- [ ] L2 Case studies with real customer photos
- [ ] L3 Pages for other cities, only where there is real local work to show
- [ ] L4 Make category page wording editable in Admin (today it lives in `frontend/src/content/seo.json`)
