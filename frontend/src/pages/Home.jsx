import Hero from "../components/home/Hero";
import CategoryGrid from "../components/home/CategoryGrid";
import ProductExplorer from "../components/home/ProductExplorer";
import SolutionsForEveryTeam from "../components/home/SolutionsForEveryTeam";
import HowItWorks from "../components/home/HowItWorks";
import TrustSection from "../components/home/TrustSection";
import HomeFaq from "../components/home/HomeFaq";
import FinalCTA from "../components/home/FinalCTA";
import Seo from "../components/layout/Seo";

export default function Home() {
  return (
    <main id="main">
      <Seo />
      <Hero />
      <CategoryGrid />
      <ProductExplorer />
      <HowItWorks />
      <TrustSection />
      <SolutionsForEveryTeam />
      <HomeFaq />
      <FinalCTA />
    </main>
  );
}
