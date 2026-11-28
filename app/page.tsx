import { Activity } from "./components/home/activity";
import { Features } from "./components/home/features";
import { GamesPreview } from "./components/home/games-preview";
import { Hero } from "./components/home/hero";
import { Stats } from "./components/home/stats";

export default function Home() {
  return (
    <div className="home fade-in">
      <Hero />
      <Features />
      <GamesPreview />
      <Stats />
      <Activity />
    </div>
  );
}
