"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { captureReferral } from "@/lib/referral";

function Capture() {
  const params = useSearchParams();
  React.useEffect(() => captureReferral(params), [params]);
  return null;
}

/** Remembers an affiliate `?kode=` from any page; renders nothing. */
export function ReferralCapture() {
  return (
    <React.Suspense>
      <Capture />
    </React.Suspense>
  );
}
