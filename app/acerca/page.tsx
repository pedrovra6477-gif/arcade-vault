import type { Metadata } from "next";
import { AboutDivider } from "../components/about/about-divider";
import { AboutHero } from "../components/about/about-hero";
import { ContactSection } from "../components/about/contact-section";
import { Reveal } from "../components/reveal";

export const metadata: Metadata = {
  title: "Acerca de",
  description:
    "Conoce Arcade Vault y escríbenos: la plataforma arcade donde los jugadores compiten por la mayor cantidad de puntos.",
};

export default function AcercaPage() {
  return (
    <div className="about fade-in">
      <AboutHero />
      <Reveal>
        <AboutDivider />
      </Reveal>
      <ContactSection />
    </div>
  );
}
