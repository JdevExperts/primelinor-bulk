import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProducts } from "../../api/catalog";
import { categoryPath } from "../../content";
import Button from "../ui/Button";
import ProductCard from "../ui/ProductCard";
import Section from "../ui/Section";
import SectionHeader from "../ui/SectionHeader";
import styles from "./ProductExplorer.module.css";

const CATEGORY = "apparel";
const COUNT = 8;

/**
 * Homepage apparel shelf. `rotate` changes which products appear every few
 * days (backend services/catalogRotation.js), so repeat visitors see more of
 * the range.
 */
export default function ProductExplorer() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let cancelled = false;
    getProducts({ category: CATEGORY, limit: COUNT, rotate: true })
      .then(({ products: list }) => !cancelled && setProducts(list))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!products.length) return null;

  return (
    <Section id="products" ariaLabelledBy="product-explorer-title">
      <SectionHeader
        titleId="product-explorer-title"
        title="Custom T-Shirts, Polos & Uniforms"
        description="Compare fabric, GSM and minimum order, then ask for a quote."
        action={
          <Button as={Link} to={categoryPath(CATEGORY)} variant="secondary" size="md" trailingIcon="arrowRight">
            View all apparel
          </Button>
        }
      />
      <ul className={styles.grid} aria-label="Products">
        {products.slice(0, COUNT).map((product) => (
          <li key={product.id} className={styles.item}>
            <ProductCard product={product} showSwatches tryHref={`/customize/${product.id}`} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
