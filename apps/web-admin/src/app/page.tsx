import React from 'react';
import Navbar from '@/components/landing/Navbar';
import Hero from '@/components/landing/Hero';
import TrustSection from '@/components/landing/TrustSection';
import ProblemSection from '@/components/landing/ProblemSection';
import SolutionSection from '@/components/landing/SolutionSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import HowItWorks from '@/components/landing/HowItWorks';
import EcosystemSection from '@/components/landing/EcosystemSection';
import WearableSection from '@/components/landing/WearableSection';
import EmergencySection from '@/components/landing/EmergencySection';
import SecuritySection from '@/components/landing/SecuritySection';
import UseCasesSection from '@/components/landing/UseCasesSection';
import CTASection from '@/components/landing/CTASection';
import Footer from '@/components/landing/Footer';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface overflow-x-hidden selection:bg-primary-fixed selection:text-on-primary-fixed">
      {/* Sticky Glass Navbar */}
      <Navbar />

      <main className="flex-grow">
        {/* 01: Hero Section with Live Dynamic Command Center Preview */}
        <Hero />

        {/* 02: Trust / Social Proof Metrics */}
        <TrustSection />

        {/* 03: Field Reality & Problem Statement */}
        <ProblemSection />

        {/* 04: Solution Architecture & Connected Flow */}
        <SolutionSection />

        {/* 05: Core Product Features Grid */}
        <FeaturesSection />

        {/* 06: How It Works (Register -> Connect -> Monitor -> Respond) */}
        <HowItWorks />

        {/* 07: One Platform Multiple Experiences (Personas Showcase) */}
        <EcosystemSection />

        {/* 08: Smart Wearable IoT Deep Dive */}
        <WearableSection />

        {/* 09: Emergency & SOS Crisis Response */}
        <EmergencySection />

        {/* 10: Enterprise Security, Privacy & Compliance */}
        <SecuritySection />

        {/* 11: Industry Use Cases (Haji, Umrah, KBIH, Travel, Family) */}
        <UseCasesSection />

        {/* 12: High Impact Call to Action */}
        <CTASection />
      </main>

      {/* Comprehensive Modern Footer */}
      <Footer />
    </div>
  );
}
