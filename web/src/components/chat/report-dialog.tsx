"use client";

import { FlagIcon, LoaderCircleIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Hint } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useT } from "@/lib/i18n";
import type { ReportReason } from "@/lib/socket-events";
import { useChatStore } from "@/stores/chat-store";

const REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: "spam", label: "Spam or scam links", hint: "Ads, suspicious links, asking for money" },
  { value: "harassment", label: "Harassment or hate", hint: "Insults, threats, bullying" },
  { value: "inappropriate", label: "Sexual or inappropriate", hint: "Unwanted explicit messages" },
  { value: "underage", label: "Seems underage", hint: "They appear to be a minor" },
  { value: "other", label: "Something else", hint: "Anything that made you uncomfortable" },
];

/** Flag button + dialog. Reporting ends the chat and blocks this stranger from matching with you again. */
export function ReportDialog() {
  const t = useT();
  const report = useChatStore((s) => s.report);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!reason) return;
    setSending(true);
    const res = await report(reason);
    setSending(false);
    if (!res.ok) return toast.error(t(res.error ?? "Couldn't send the report"));
    setOpen(false);
    setReason(null);
    toast.success(t("Reported. You won't be matched with them again."));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Hint label={t("Report")}>
        <DialogTrigger
          aria-label={t("Report stranger")}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring"
        >
          <FlagIcon className="size-4" />
        </DialogTrigger>
      </Hint>
      <DialogContent className="gap-5 rounded-2xl p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <FlagIcon className="size-4 text-destructive" /> {t("Report this stranger")}
          </DialogTitle>
          <DialogDescription>
            {t("The chat will end and you won't be matched with them again. They won't know who reported them.")}
          </DialogDescription>
        </DialogHeader>

        <RadioGroup value={reason} onValueChange={(v) => setReason(v as ReportReason)} className="gap-1.5">
          {REASONS.map((r) => (
            <Label
              key={r.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 font-normal transition-colors hover:bg-muted/50 has-data-checked:border-primary has-data-checked:bg-primary/5"
            >
              <RadioGroupItem value={r.value} className="mt-0.5" />
              <span className="grid gap-0.5">
                <span className="font-medium">{t(r.label)}</span>
                <span className="text-xs text-muted-foreground">{t(r.hint)}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} className="h-10 rounded-full px-4">
            {t("Cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={!reason || sending}
            onClick={submit}
            className="h-10 rounded-full px-5"
          >
            {sending ? <LoaderCircleIcon className="animate-spin" /> : <FlagIcon />} {t("Report and leave")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
