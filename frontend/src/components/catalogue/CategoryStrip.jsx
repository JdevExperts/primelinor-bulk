import { Link } from "react-router-dom";
import { categoryPath } from "../../content";
import styles from "./CategoryStrip.module.css";

export default function CategoryStrip({ selected, categories }) {
  return (
    <nav className={styles.strip} aria-label="Product categories">
      <ul className={styles.list}>
        {categories.map((item) => {
          const isAll = item.id === "all";
          const active = isAll
            ? selected.length === 0
            : selected.includes(item.id);

          return (
            <li key={item.id}>
              <Link
                className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                aria-current={active ? "true" : undefined}
                to={isAll ? "/products" : categoryPath(item.id)}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
