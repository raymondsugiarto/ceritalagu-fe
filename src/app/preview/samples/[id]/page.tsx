import type { Metadata } from "next";
import { SamplePreview } from "./sample-preview";

export const metadata: Metadata = {
  title: "Preview sampel",
  robots: { index: false, follow: false },
};

interface SamplePreviewPageProps {
  params: Promise<{ id: string }>;
  /** ?view=full: the song as bought (full audio and lyrics); default is the checkout view. */
  searchParams: Promise<{ view?: string }>;
}

/** Admin-only in practice: the data comes from the admin "Sampel Landing" tab (localStorage). */
export default async function SamplePreviewPage({ params, searchParams }: SamplePreviewPageProps) {
  const { id } = await params;
  const { view } = await searchParams;
  return <SamplePreview id={id} full={view === "full"} />;
}
