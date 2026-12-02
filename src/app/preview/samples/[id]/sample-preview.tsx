"use client";

import * as React from "react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { Skeleton } from "@/components/ui/skeleton";
import type { PlaygroundSongOutput } from "@/lib/playground-api";
import { readSamplePreview, sampleToSong } from "@/lib/sample-preview";
import { SongView } from "@/app/songs/[id]/song-view";

/** The song page for a landing sample, for screen recording. No API calls besides public pricing. */
export function SamplePreview({ id, full }: { id: string; full: boolean }) {
  const [sample, setSample] = React.useState<PlaygroundSongOutput | null | undefined>(undefined);
  React.useEffect(() => setSample(readSamplePreview(id)), [id]);

  if (sample === undefined) {
    return (
      <CustomerShell>
        <Skeleton className="h-[26rem] w-full rounded-3xl" />
      </CustomerShell>
    );
  }
  if (sample === null) {
    return (
      <CustomerShell width="md" centered>
        <div className="rounded-3xl border bg-card p-8 text-center shadow-xl">
          <h1 className="text-xl font-semibold">Sampel tidak ditemukan</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Buka lagi lewat tombol ↗ di Admin → Sampel Landing, di browser yang sama.
          </p>
        </div>
      </CustomerShell>
    );
  }
  return (
    <SongView
      songId={sample.id}
      demo={{ song: sampleToSong(sample, full), meta: sample.caption }}
    />
  );
}
