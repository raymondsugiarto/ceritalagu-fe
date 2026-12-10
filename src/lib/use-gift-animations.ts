import * as React from "react";
import { giftApi, type GiftAnimation } from "@/lib/gift-api";

/** The animations a buyer can choose, loaded once. A failed load leaves the list empty. */
export function useGiftAnimations(): GiftAnimation[] {
  const [list, setList] = React.useState<GiftAnimation[]>([]);
  React.useEffect(() => {
    let cancelled = false;
    giftApi.animations().then(
      (rows) => {
        if (!cancelled) setList(rows);
      },
      () => {
        if (!cancelled) setList([]);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);
  return list;
}
