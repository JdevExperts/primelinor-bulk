import { Link } from "react-router-dom";
import { getCategoryPage } from "../../content";
import Section from "../ui/Section";
import SectionHeader from "../ui/SectionHeader";
import FaqList from "./FaqList";
import styles from "./Content.module.css";

/** Buying guide, FAQs and related links below a category's product grid. */
export default function CategoryContent({ page }) {
  const related = page.related.map(getCategoryPage).filter(Boolean);

  return (
    <>
      <Section tone="muted" ariaLabelledBy="category-guide-title">
        <SectionHeader titleId="category-guide-title" title={`How to choose ${page.label.toLowerCase()}`} />
        <div className={styles.guide}>
          {page.guide.map((item) => (
            <div key={item.heading}>
              <h3 className={styles.heading}>{item.heading}</h3>
              <p className={styles.body}>{item.body}</p>
            </div>
          ))}
        </div>
        <p className={styles.links}>
          Not sure about branding? Read our <Link to="/printing-methods">printing methods guide</Link> or{" "}
          <Link to="/artwork-guidelines">artwork guidelines</Link>.
        </p>
      </Section>

      <Section ariaLabelledBy="category-faq-title">
        <SectionHeader titleId="category-faq-title" title="Common questions" />
        <FaqList faqs={page.faqs} />
        {related.length ? (
          <nav className={styles.related} aria-label="Related categories">
            <span>Also popular:</span>
            {related.map((item) => (
              <Link key={item.slug} to={item.path}>
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </Section>
    </>
  );
}
