import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Acerca de",
  description:
    "Conoce Arcade Vault y escríbenos: la plataforma arcade donde los jugadores compiten por la mayor cantidad de puntos.",
};

export default function AcercaPage() {
  return (
    <main className="fade-in">
      <h1 className="pixel neon-cyan">ACERCA DE ARCADE VAULT</h1>
    </main>
  );
}
