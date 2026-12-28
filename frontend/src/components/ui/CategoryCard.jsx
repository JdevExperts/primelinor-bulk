import { Link } from "react-router-dom";
import { categoryPath } from "../../content";
import Icon from "./Icon";
import ProductVisual from "./ProductVisual";
import styles from "./CategoryCard.module.css";

/** The whole card is clickable, but only the inner link is focusable, so keyboard order stays predictable. */
export default function CategoryCard({ category, ratio = "4 / 2.9" }) {
  const { name, art, color, image, alt, targetCategory, href } = category;

  const to = href || categoryPath(targetCategory);

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <div className={styles.mediaInner}>
          <ProductVisual
            art={art}
            color={color}
            src={image}
            alt={alt || name}
            ratio={ratio}
            scale={0.9}
          />
        </div>
      </div>
      <div className={styles.footer}>
        <Link to={to} className={styles.trigger}>
          <span className={styles.name}>{name}</span>
        </Link>
        <Icon name="arrowRight" size={18} className={styles.arrow} />
      </div>
    </article>
  );
}
