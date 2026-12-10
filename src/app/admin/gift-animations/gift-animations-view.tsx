"use client";

import * as React from "react";
import { Loader2Icon, SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import {
  giftAnimationAdminApi,
  type GiftAnimationAdmin,
  type UpdateGiftAnimationInput,
} from "@/lib/gift-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AnimationSimulator } from "@/components/gift/animation-simulator";
import { PlayIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: GiftAnimationAdmin[] }
  | { kind: "error"; message: string };

/** Lists the gift opening animations and lets the admin rename, reorder, or switch them off. */
export function GiftAnimationsView() {
  const [state, setState] = React.useState<ListState>({ kind: "loading" });

  const load = React.useCallback(async () => {
    try {
      setState({ kind: "ok", items: await giftAnimationAdminApi.list() });
    } catch (err) {
      setState({ kind: "error", message: errorMessage(err, "Animasi belum bisa dimuat.") });
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Animasi Kado</h1>
        <p className="text-sm text-muted-foreground">
          Animasi yang dipilih pembeli saat mengatur kode sandi gift. Animasi yang dinonaktifkan tidak
          bisa dipilih lagi, tetapi gift yang sudah memakainya tetap memutar animasi itu.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar animasi</CardTitle>
          <CardDescription>
            {state.kind === "ok" &&
              `${state.items.filter((i) => i.is_active).length} aktif dari ${state.items.length}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.kind === "loading" && <Skeleton className="h-40 w-full" />}
          {state.kind === "error" && <p className="text-sm text-destructive">{state.message}</p>}
          {state.kind === "ok" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead className="w-28">Urutan</TableHead>
                  <TableHead className="w-28">Aktif</TableHead>
                  <TableHead className="w-28" />
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.items.map((item) => (
                  <AnimationRow key={item.id} item={item} onSaved={load} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AnimationRow({ item, onSaved }: { item: GiftAnimationAdmin; onSaved: () => Promise<void> }) {
  const [name, setName] = React.useState(item.name);
  const [order, setOrder] = React.useState(String(item.sort_order));
  const [active, setActive] = React.useState(item.is_active);
  const [busy, setBusy] = React.useState(false);
  const [preview, setPreview] = React.useState(false);

  const dirty = name !== item.name || order !== String(item.sort_order) || active !== item.is_active;

  async function save() {
    const input: UpdateGiftAnimationInput = {};
    if (name.trim() !== item.name) input.name = name.trim();
    if (order !== String(item.sort_order)) input.sort_order = Math.max(0, Number.parseInt(order, 10) || 0);
    if (active !== item.is_active) input.is_active = active;
    setBusy(true);
    try {
      await giftAnimationAdminApi.update(item.id, input);
      toast.success(`${item.code} tersimpan`);
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err, "Gagal menyimpan animasi."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <TableRow>
      <TableCell className="font-mono text-xs text-muted-foreground">{item.code}</TableCell>
      <TableCell>
        <Input
          aria-label={`Nama ${item.code}`}
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
        />
      </TableCell>
      <TableCell>
        <Input
          aria-label={`Urutan ${item.code}`}
          type="number"
          min={0}
          max={1000}
          value={order}
          onChange={(e) => setOrder(e.target.value)}
        />
      </TableCell>
      <TableCell>
        <input
          type="checkbox"
          aria-label={`Aktif ${item.code}`}
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
        />
      </TableCell>
      <TableCell>
        <Button size="sm" variant="outline" aria-label={`Simulasi ${item.code}`} onClick={() => setPreview(true)}>
          <PlayIcon aria-hidden />
          Simulasi
        </Button>
        <Dialog open={preview} onOpenChange={setPreview}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Simulasi: {name.trim() || item.name}</DialogTitle>
              <DialogDescription>Tampilan yang dilihat penerima saat membuka kado.</DialogDescription>
            </DialogHeader>
            <AnimationSimulator animation={item.code} label={`Simulasi ${item.code}`} />
          </DialogContent>
        </Dialog>
      </TableCell>
      <TableCell>
        <Button size="sm" disabled={!dirty || busy || name.trim() === ""} onClick={() => void save()}>
          {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : <SaveIcon aria-hidden />}
          Simpan
        </Button>
      </TableCell>
    </TableRow>
  );
}
