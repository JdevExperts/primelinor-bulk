import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProducts } from "../api/catalog";
import { submitLead } from "../api/leads";
import WhatsAppDialog from "../components/common/WhatsAppDialog";
import FaqList from "../components/content/FaqList";
import Seo from "../components/layout/Seo";
import QuoteModal from "../components/product/QuoteModal";
import Button from "../components/ui/Button";
import ProductCard from "../components/ui/ProductCard";
import Section from "../components/ui/Section";
import SectionHeader from "../components/ui/SectionHeader";
import { categoryPath, getCategoryPage } from "../content";
import styles from "../components/content/Content.module.css";

/** One template for every guide / location page in content/seo.json. */
export default function Guide({ guide }) {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const category = guide.productCategory;

  useEffect(() => {
    if (!category) return undefined;
    let cancelled = false;
    getProducts({ category, limit: 4 })
      .then(({ products: list }) => !cancelled && setProducts(list))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [category]);

  return (
    <main id="main">
      <Seo title={guide.title} description={guide.description} />
      <section className={styles.hero} aria-labelledby="guide-title">
        <div className="container">
          <p className="eyebrow">{guide.eyebrow}</p>
          <h1 id="guide-title" className={styles.title}>
            {guide.h1}
          </h1>
          <p className={styles.lede}>{guide.intro}</p>
          <div className={styles.ctas}>
            <Button size="lg" onClick={() => setQuoteOpen(true)}>
              Get a Bulk Quote
            </Button>
            <Button variant="secondary" size="lg" icon="chat" onClick={() => setChatOpen(true)}>
              WhatsApp Us
            </Button>
          </div>
        </div>
      </section>

      <Section>
        <div className={styles.article}>
          {guide.sections.map((section) => (
            <div key={section.heading}>
              <h2 className={styles.heading}>{section.heading}</h2>
              {section.items ? (
                <ul>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className={styles.body}>{section.body}</p>
              )}
            </div>
          ))}
        </div>
      </Section>

      {products.length ? (
        <Section tone="muted" ariaLabelledBy="guide-products-title">
          <SectionHeader
            titleId="guide-products-title"
            title="Popular choices"
            action={
              <Button as={Link} to={categoryPath(category)} variant="secondary" trailingIcon="arrowRight">
                View all
              </Button>
            }
          />
          <ul className={styles.products}>
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} showSwatches tryHref={`/customize/${product.id}`} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section ariaLabelledBy="guide-faq-title">
        <SectionHeader titleId="guide-faq-title" title="Common questions" />
        <FaqList faqs={guide.faqs} />
        <nav className={styles.related} aria-label="Related categories">
          <span>Explore:</span>
          {guide.links.map(getCategoryPage).filter(Boolean).map((item) => (
            <Link key={item.slug} to={item.path}>
              {item.label}
            </Link>
          ))}
        </nav>
      </Section>

      <QuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        product={{ name: "General Product Enquiry" }}
        onSubmit={(contact) =>
          submitLead({
            contact: {
              name: contact.name,
              phone: contact.phone,
              email: contact.email,
              companyName: contact.company,
            },
            message: contact.notes?.trim() || `General enquiry from ${guide.path}.`,
            sourceType: "CONTACT",
            sourceContext: { page: guide.path, city: contact.city || undefined },
          })
        }
      />
      <WhatsAppDialog open={chatOpen} onClose={() => setChatOpen(false)} />
    </main>
  );
}
