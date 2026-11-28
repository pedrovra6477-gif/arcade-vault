import type { Metadata } from "next";
import { Activity } from "./components/home/activity";
import { Features } from "./components/home/features";
import { FinalCta } from "./components/home/final-cta";
import { GamesPreview } from "./components/home/games-preview";
import { Hero } from "./components/home/hero";
import { Pricing } from "./components/home/pricing";
import { Stats } from "./components/home/stats";

export const metadata: Metadata = {
  title: { absolute: "Arcade Vault · El arcade clásico está de vuelta" },
  description:
    "Juega los mejores clásicos arcade en tu navegador. Sin descargas, sin costo y con ranking global.",
};

export default function Home() {
  return (
    <div className="home fade-in">
      <Hero />
      <Features />
      <GamesPreview />
      <Stats />
      <Activity />
      <Pricing />
      <FinalCta />
    </div>
  );
}
