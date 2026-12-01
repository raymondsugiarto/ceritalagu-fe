import type { Metadata } from "next";
import { AffiliatesView } from "./affiliates-view";

export const metadata: Metadata = { title: "Afiliasi" };

export default function AffiliatesPage() {
  return <AffiliatesView />;
}
