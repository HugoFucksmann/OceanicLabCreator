import React from 'react';
import HeroSection from './landingPageComponents/HeroSection';
import VisualShowcaseSection from './landingPageComponents/VisualShowcaseSection';
import FeaturesSection from './landingPageComponents/FeaturesSection';
import PricingSection from './landingPageComponents/PricingSection';
import FAQSection from './landingPageComponents/FAQSection';
import Footer from './landingPageComponents/Footer';
import WorkflowSection from './landingPageComponents/WorkflowSection';
import StudioSection from './landingPageComponents/StudioSection';
import LabsSection from './landingPageComponents/LabsSection';

const HomePage = () => {
  return (
    <div className="bg-background-primary min-h-screen font-sans">
      <main>
        <HeroSection />
        <FeaturesSection />
        <VisualShowcaseSection />
        <StudioSection />
        <WorkflowSection />
        <LabsSection />
        <PricingSection />
        <FAQSection />
      </main>
      <Footer />
    </div>
  );
};

export default HomePage;