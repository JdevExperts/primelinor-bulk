import { homeFaqs } from "../../content";
import FaqList from "../content/FaqList";
import Section from "../ui/Section";
import SectionHeader from "../ui/SectionHeader";

export default function HomeFaq() {
  return (
    <Section ariaLabelledBy="home-faq-title">
      <SectionHeader titleId="home-faq-title" title="Questions about bulk orders" />
      <FaqList faqs={homeFaqs} />
    </Section>
  );
}
