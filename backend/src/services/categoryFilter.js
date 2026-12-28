/**
 * Prisma filter for "belongs to this category". A parent such as Apparel
 * includes everything in its children, so a product filed only under
 * T-Shirts still appears on the Apparel page.
 */
function inCategory(slug) {
  return { active: true, OR: [{ slug }, { parent: { slug, active: true } }] };
}

module.exports = { inCategory };
