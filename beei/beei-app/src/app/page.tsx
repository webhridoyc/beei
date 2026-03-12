import Navigation from "@/components/landing/Navigation";
import Hero from "@/components/landing/Hero";
import TextReveal from "@/components/landing/TextReveal";
import Partners from "@/components/landing/Partners";
import Steps from "@/components/landing/Steps";
import Showcase from "@/components/landing/Showcase";
import ToolsCarousel from "@/components/landing/ToolsCarousel";
import Stats from "@/components/landing/Stats";
import Testimonials from "@/components/landing/Testimonials";
import Pricing from "@/components/landing/Pricing";
import FAQ from "@/components/landing/FAQ";
import Footer from "@/components/landing/Footer";
import FluidCursor from "@/components/landing/FluidCursor";

export default function Home() {
  return (
    <>
      <FluidCursor />
      <Navigation />
      <main>
        <Hero />
        <TextReveal />
        <Partners />
        <Steps />
        <Showcase />
        <ToolsCarousel />
        <Stats />
        <Testimonials />
        <Pricing />
        <FAQ />
      </main>
      <Footer />
    </>
  );
}
