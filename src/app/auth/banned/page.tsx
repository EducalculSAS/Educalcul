import type { Metadata } from "next";
import BannedClient from "./BannedClient";

export const metadata: Metadata = { title: "Compte suspendu", robots: { index: false, follow: true } };

export default function BannedPage() {
  return <BannedClient />;
}
