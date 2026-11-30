import ManifestoSection from '@/components/ManifestoSection';
import GalleryWithModal from '@/components/GalleryWithModal';
import PricingSection from '@/components/PricingSection';
import Footer from '@/components/Footer';
import { getProjects } from '@/lib/getProjects';

export default function HomePage() {
  const projects = getProjects();
  return (
    <>
      <main id="top" className="portfolio-main">
        <GalleryWithModal projects={projects} />
        <ManifestoSection />
        <PricingSection />
      </main>
      <Footer />
    </>
  );
}
