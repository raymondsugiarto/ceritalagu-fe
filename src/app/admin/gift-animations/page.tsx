import type { Metadata } from "next";
import { GiftAnimationsView } from "./gift-animations-view";

export const metadata: Metadata = { title: "Animasi Kado" };

export default function GiftAnimationsPage() {
  return <GiftAnimationsView />;
}
