import type { Metadata } from "next";
import LogoutClient from "./LogoutClient";

export const metadata: Metadata = { title: "Déconnexion", robots: { index: false, follow: true } };

export default function LogoutPage() {
  return <LogoutClient />;
}
