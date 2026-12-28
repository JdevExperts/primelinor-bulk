import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import WhatsAppDialog from "../components/common/WhatsAppDialog";
import { getCategories } from "../api/catalog";
import { submitLead } from "../api/leads";
import QuoteModal from "../components/product/QuoteModal";
import Button from "../components/ui/Button";
import Icon from "../components/ui/Icon";
import ProductVisual from "../components/ui/ProductVisual";
import Section from "../components/ui/Section";
import SectionHeader from "../components/ui/SectionHeader";
import Seo from "../components/layout/Seo";
import {
  aboutHero,
  howPrimeLinorWorks,
  qualityStatements,
  valuePoints,
  whatWeCreate,
} from "../data/companyData";
import styles from "./About.module.css";

export default function About() {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [images, setImages] = useState({});

  useEffect(() => {
    let cancelled = false;
    getCategories()
      .then((list) => {
        if (cancelled) return;
        const all = list.flatMap((category) => [category, ...(category.children || [])]);
        setImages(Object.fromEntries(all.map((category) => [category.slug, category.image?.url])));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main id="main">
      <Seo />
      <section className={styles.hero} aria-labelledby="about-hero-title">
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <p className="eyebrow">{aboutHero.eyebrow}</p>
            <h1 id="about-hero-title" className={styles.heroTitle}>
              {aboutHero.title}
            </h1>
            <p className={styles.heroDescription}>{aboutHero.copy}</p>
            <div className={styles.heroCtas}>
              <Button as={Link} to={aboutHero.primaryCtaTo} variant="primary" size="lg">
                {aboutHero.primaryCtaLabel}
              </Button>
              <Button variant="secondary" size="lg" onClick={() => setQuoteOpen(true)}>
                {aboutHero.secondaryCtaLabel}
              </Button>
            </div>
          </div>
          <div className={styles.heroVisual}>
            <img
              className={styles.heroPhoto}
              src="/images/hero/hero-apparel-main.jpg"
              alt="Navy and white custom T-shirts and polos with logo placement"
              width="1796"
              height="876"
            />
          </div>
        </div>
      </section>

      <Section ariaLabelledBy="what-we-create-title">
        <SectionHeader
          titleId="what-we-create-title"
          eyebrow="What we help you create"
          title="Custom products for growing businesses"
        />
        <ul className={styles.createGrid}>
          {whatWeCreate.map((item) => (
            <li key={item.id}>
              <Link to={item.to} className={styles.createCard}>
                <div className={styles.createMedia}>
                  <ProductVisual
                    art={item.art}
                    color={item.color}
                    src={images[item.category]}
                    ratio="4 / 2.8"
                    scale={0.94}
                    alt=""
                  />
                </div>
                <div className={styles.createBody}>
                  <h3 className={styles.createTitle}>{item.title}</h3>
                  <p className={styles.createDescription}>{item.description}</p>
                  <span className={styles.createCta}>
                    Explore
                    <Icon name="arrowRight" size={16} />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="tint" ariaLabelledBy="value-title">
        <SectionHeader
          titleId="value-title"
          eyebrow="Built for business orders"
          title="What businesses get from PrimeLinor"
        />
        <ul className={styles.valueGrid}>
          {valuePoints.map((point) => (
            <li key={point.title} className={styles.valueItem}>
              <Icon name="check" size={18} className={styles.valueIcon} />
              <div>
                <p className={styles.valueTitle}>{point.title}</p>
                <p className={styles.valueDescription}>{point.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="how-it-works" ariaLabelledBy="how-it-works-title">
        <SectionHeader
          titleId="how-it-works-title"
          eyebrow="How it works"
          title="From enquiry to delivery"
          align="center"
        />
        <ol className={styles.steps}>
          {howPrimeLinorWorks.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {index + 1}
              </span>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepDescription}>{step.description}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="tint" ariaLabelledBy="quality-title">
        <div className={styles.quality}>
          <div>
            <h2 id="quality-title" className={styles.qualityTitle}>
              One Place for Branded Business Products
            </h2>
            <p className={styles.qualityLede}>
              Apparel, gifts, merchandise and kits, discoverable and
              customizable under one workflow — instead of sourcing each
              category from a different supplier.
            </p>
            <ul className={styles.qualityList}>
              {qualityStatements.map((statement) => (
                <li key={statement}>{statement}</li>
              ))}
            </ul>
          </div>
          <div className={styles.serviceArea}>
            <p className={styles.serviceEyebrow}>Service area</p>
            <p className={styles.serviceTitle}>PAN India Supply</p>
            <p className={styles.serviceCopy}>
              PrimeLinor supplies businesses across India.
            </p>
          </div>
        </div>
      </Section>

      <section className={styles.final} aria-labelledby="about-final-title">
        <div className="container">
          <div className={styles.finalPanel}>
            <p className="eyebrow">Get in touch</p>
            <h2 id="about-final-title" className={styles.finalTitle}>
              Have a Product or Project in Mind?
            </h2>
            <div className={styles.finalCtas}>
              <Button variant="primary" size="lg" onClick={() => setQuoteOpen(true)}>
                Request a Quote
              </Button>
              <Button as={Link} to="/products" variant="secondary" size="lg">
                Browse Products
              </Button>
            </div>
            <button type="button" className={styles.talkLink} onClick={() => setWaOpen(true)}>
              Talk to Our Team
            </button>
          </div>
        </div>
      </section>

      <QuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        product={{ name: "General Product Enquiry" }}
        extraSummary={["Source: About page"]}
        onSubmit={(contact) =>
          submitLead({
            contact: {
              name: contact.name,
              phone: contact.phone,
              email: contact.email,
              companyName: contact.company,
            },
            message: contact.notes?.trim() || "General enquiry from the About page.",
            sourceType: "ABOUT",
          })
        }
      />
      <WhatsAppDialog open={waOpen} onClose={() => setWaOpen(false)} />
    </main>
  );
}
