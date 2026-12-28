import {
  listingCategories,
  listingFilterOptions,
  productColors,
} from "../data/mockData";

export const EMPTY_FILTERS = {
  categories: [],
  materials: [],
  gsm: [],
  colors: [],
  moq: [],
  price: [],
  useCases: [],
  customizable: false,
};

const categoryLabelById = Object.fromEntries(
  listingCategories.map((item) => [item.id, item.label]),
);

const materialLabelById = Object.fromEntries(
  listingFilterOptions.materials.map((item) => [item.id, item.label]),
);

const gsmById = Object.fromEntries(
  listingFilterOptions.gsm.map((item) => [item.id, item]),
);

const moqById = Object.fromEntries(
  listingFilterOptions.moq.map((item) => [item.id, item]),
);

const priceById = Object.fromEntries(
  listingFilterOptions.price.map((item) => [item.id, item]),
);

const useCaseLabelById = Object.fromEntries(
  listingFilterOptions.useCases.map((item) => [item.id, item.label]),
);

function inBand(value, band) {
  if (value == null || band == null || band.quote) return false;
  if (value < band.min) return false;
  if (band.max == null) return true;
  return value <= band.max;
}

function matchesAnyBand(value, selectedIds, lookup) {
  return selectedIds.some((id) => inBand(value, lookup[id]));
}

export function toggleId(list, id) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function countActiveFilters(filters) {
  return (
    filters.categories.length +
    filters.materials.length +
    filters.gsm.length +
    filters.colors.length +
    filters.moq.length +
    filters.price.length +
    filters.useCases.length +
    (filters.customizable ? 1 : 0)
  );
}

export function hasActiveFilters(filters) {
  return countActiveFilters(filters) > 0;
}

/**
 * `categoryLabels`, when given, overrides the static (mock-catalogue-era)
 * label map with real category names fetched from the live API —
 * ProductListing.jsx passes its fetched categories through here so a
 * filter chip for a category the mock list never knew about (e.g.
 * "Uniforms") shows a proper label instead of falling back to the raw
 * slug. Optional and defaults to the static map so any other caller keeps
 * working unchanged.
 */
export function getActiveFilterChips(filters, categoryLabels = categoryLabelById, colorMeta = productColors) {
  const chips = [];

  filters.categories.forEach((id) => {
    chips.push({
      key: `categories:${id}`,
      group: "categories",
      id,
      label: categoryLabels[id] || id,
    });
  });

  filters.materials.forEach((id) => {
    chips.push({
      key: `materials:${id}`,
      group: "materials",
      id,
      label: materialLabelById[id] || id,
    });
  });

  filters.gsm.forEach((id) => {
    chips.push({
      key: `gsm:${id}`,
      group: "gsm",
      id,
      label: gsmById[id]?.label || id,
    });
  });

  filters.colors.forEach((id) => {
    chips.push({
      key: `colors:${id}`,
      group: "colors",
      id,
      label: colorMeta[id]?.label || id,
    });
  });

  filters.moq.forEach((id) => {
    chips.push({
      key: `moq:${id}`,
      group: "moq",
      id,
      label: `MOQ ${moqById[id]?.label || id}`,
    });
  });

  filters.price.forEach((id) => {
    chips.push({
      key: `price:${id}`,
      group: "price",
      id,
      label: priceById[id]?.label || id,
    });
  });

  filters.useCases.forEach((id) => {
    chips.push({
      key: `useCases:${id}`,
      group: "useCases",
      id,
      label: useCaseLabelById[id] || id,
    });
  });

  if (filters.customizable) {
    chips.push({
      key: "customizable",
      group: "customizable",
      id: true,
      label: "Customizable",
    });
  }

  return chips;
}

export function filterProducts(products, filters, query) {
  const needle = query.trim().toLowerCase();

  return products.filter((product) => {
    if (filters.categories.length) {
      // Matches through ANY of the product's category memberships (primary
      // or secondary), not only its primary category. `product.categories`
      // is {slug, sortOrder}[] (adapters.js); falls back to the single
      // `category` string for any caller that hasn't been updated to pass
      // the full array (e.g. a mock-fixture product record).
      const productCategorySlugs = product.categories
        ? product.categories.map((c) => c.slug)
        : product.category
          ? [product.category]
          : [];
      if (!filters.categories.some((id) => productCategorySlugs.includes(id))) return false;
    }

    if (
      filters.materials.length &&
      !filters.materials.some((id) => (product.materialIds || [product.material]).includes(id))
    ) {
      return false;
    }

    if (
      filters.gsm.length &&
      !matchesAnyBand(product.gsm, filters.gsm, gsmById)
    ) {
      return false;
    }

    if (filters.colors.length) {
      const colors = product.colors || [];
      if (!filters.colors.some((id) => colors.includes(id))) return false;
    }

    if (
      filters.moq.length &&
      !matchesAnyBand(product.moq, filters.moq, moqById)
    ) {
      return false;
    }

    if (filters.price.length) {
      const selected = filters.price.map((id) => priceById[id]).filter(Boolean);
      const quoteMatch =
        selected.some((band) => band.quote) && product.priceType === "quote";
      const amountMatch = selected.some((band) => inBand(product.price, band));
      if (!quoteMatch && !amountMatch) return false;
    }

    if (filters.useCases.length) {
      const uses = product.useCases || [];
      if (!filters.useCases.some((id) => uses.includes(id))) return false;
    }

    if (filters.customizable && !product.customizable) return false;

    if (needle) {
      const category = product.categoryName || categoryLabelById[product.category] || "";
      const code = (product.productCode || "").toLowerCase();
      const haystack = `${product.name} ${product.spec} ${category} ${code}`.toLowerCase();
      // Also match the Product Code ignoring separators, so "PL-PO-001",
      // "po-001", "plpo001" and "pl po 001" all locate the product.
      const compactNeedle = needle.replace(/[^a-z0-9]/g, "");
      const compactCode = code.replace(/[^a-z0-9]/g, "");
      const matches =
        haystack.includes(needle) ||
        (compactNeedle.length >= 2 && compactCode.length > 0 && compactCode.includes(compactNeedle));
      if (!matches) return false;
    }

    return true;
  });
}

/** This product's ProductCategory.sortOrder for ONE specific category slug, or null if not mapped to it. */
function categoryMembershipSortOrder(product, categorySlug) {
  const match = (product.categories || []).find((c) => c.slug === categorySlug);
  return match ? match.sortOrder : null;
}

/**
 * `activeCategoryIds` — the currently-selected category filter chips.
 * Merchandising order (ProductCategory.sortOrder) only applies when
 * exactly one category is selected — the same category-specific ordering
 * GET /products?category=X already applies server-side (Category
 * Merchandising Audit §5/§6). Multiple categories selected, or none, keeps
 * the API's own (rotating) order.
 */
export function sortProducts(products, sortId, activeCategoryIds) {
  const list = [...products];

  const byName = (a, b) => a.name.localeCompare(b.name);
  const singleCategory = activeCategoryIds?.length === 1 ? activeCategoryIds[0] : null;

  switch (sortId) {
    case "price-asc":
      return list.sort((a, b) => {
        if (a.price == null && b.price == null) return byName(a, b);
        if (a.price == null) return 1;
        if (b.price == null) return -1;
        return a.price - b.price || byName(a, b);
      });
    case "price-desc":
      return list.sort((a, b) => {
        if (a.price == null && b.price == null) return byName(a, b);
        if (a.price == null) return 1;
        if (b.price == null) return -1;
        return b.price - a.price || byName(a, b);
      });
    case "moq-asc":
      return list.sort((a, b) => a.moq - b.moq || byName(a, b));
    case "newest":
      return list.sort(
        (a, b) => (b.added || 0) - (a.added || 0) || byName(a, b),
      );
    case "recommended":
    default:
      if (singleCategory) {
        return list.sort((a, b) => {
          const ca = categoryMembershipSortOrder(a, singleCategory) ?? Infinity;
          const cb = categoryMembershipSortOrder(b, singleCategory) ?? Infinity;
          return ca - cb || (a.recommended || 99) - (b.recommended || 99) || byName(a, b);
        });
      }
      // Keep the order the API sent. It already rotates every few days;
      // re-sorting here would undo that and show everyone the same products.
      return list;
  }
}

export function pageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set([1, total, current, current - 1, current + 1]);
  return [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)
    .reduce((list, page, index, source) => {
      if (index > 0 && page - source[index - 1] > 1) list.push("ellipsis");
      list.push(page);
      return list;
    }, []);
}
