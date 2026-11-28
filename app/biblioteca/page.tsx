import type { Metadata } from "next";
import { Library } from "../components/library";

export const metadata: Metadata = {
  title: "Biblioteca",
  description:
    "Explora toda la biblioteca de juegos arcade de Arcade Vault: busca y filtra por categoría.",
};

export default function BibliotecaPage() {
  return <Library />;
}
