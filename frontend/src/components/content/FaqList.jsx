import styles from "./Content.module.css";

/** Native <details> so answers stay in the page for search engines and work without JS. */
export default function FaqList({ faqs }) {
  if (!faqs?.length) return null;
  return (
    <div className={styles.faqs}>
      {faqs.map((item) => (
        <details key={item.q} className={styles.faq}>
          <summary className={styles.question}>{item.q}</summary>
          <p className={styles.answer}>{item.a}</p>
        </details>
      ))}
    </div>
  );
}
