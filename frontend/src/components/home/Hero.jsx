import { Link } from "react-router-dom";
import { businessConfig } from "../../data/siteConfig";
import { heroCampaigns, trust } from "../../data/homeData";
import { track } from "../../analytics/track";
import { buildWhatsAppUrl } from "../../utils/whatsapp";
import Button from "../ui/Button";
import Icon from "../ui/Icon";
import CampaignBanner from "./CampaignBanner";
import styles from "./Hero.module.css";

const PRIMARY = "hero_primary";
const whatsappUrl = buildWhatsAppUrl(
  businessConfig.whatsappNumber,
  "Hi PrimeLinor, I'd like a quote for a bulk order.",
);

/**
 * Homepage opening: the page's real, visible <h1> and two ways to enquire
 * over the main photo, with campaign tiles beside it. Creatives and copy
 * come from `heroCampaigns` in homeData.js.
 */
export default function Hero() {
  const active = heroCampaigns
    .filter((item) => item.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const primary = active.find((item) => item.placement === PRIMARY);
  const secondaries = active.filter((item) => item.placement !== PRIMARY).slice(0, 2);

  if (!primary) return null;

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className="container">
        <div className={`${styles.grid} ${secondaries.length ? "" : styles.solo}`}>
          <div className={styles.primary}>
            <img
              className={styles.photo}
              src={primary.desktopImage}
              alt={primary.altText}
              width="1796"
              height="876"
              fetchPriority="high"
              decoding="async"
            />
            <div className={styles.copy}>
              <p className={styles.eyebrow}>{primary.eyebrow}</p>
              <h1 id="hero-title" className={styles.title}>
                {primary.title}
              </h1>
              <p className={styles.subtitle}>{primary.subtitle}</p>
              <div className={styles.ctas}>
                <Button as={Link} to={{ pathname: "/", hash: "#request-quote" }} size="md">
                  Get a Bulk Quote
                </Button>
                <Button
                  as="a"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="secondary"
                  size="md"
                  icon="chat"
                  onClick={() => track("WHATSAPP_CLICK", { metadata: { context: "home_hero" } })}
                >
                  WhatsApp Us
                </Button>
              </div>
            </div>
          </div>

          {secondaries.map((banner) => (
            <div key={banner.id} className={styles.secondary}>
              <CampaignBanner banner={banner} />
            </div>
          ))}
        </div>

        <ul className={styles.trust} aria-label="Why order from PrimeLinor">
          <li>
            <Icon name="star" size={18} fill="currentColor" />
            <a href={trust.rating.url} target="_blank" rel="noopener noreferrer">
              Rated {trust.rating.value} on Google
            </a>
          </li>
          <li>
            <Icon name="package" size={18} />
            Clear minimums on every product
          </li>
          <li>
            <Icon name="check" size={18} />
            Artwork approved by you first
          </li>
          <li>
            <Icon name="pin" size={18} />
            Based in Noida, supplying across India
          </li>
        </ul>
      </div>
    </section>
  );
}
