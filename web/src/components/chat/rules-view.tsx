"use client";

import { BadgeCheckIcon, BanIcon, CameraIcon, EyeOffIcon, FlagIcon, HeartHandshakeIcon, HomeIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { GradientButton } from "@/components/kit";
import { buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/stores/chat-store";

const RULES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BadgeCheckIcon, title: "You're 18 or older", text: "usap is for adults only." },
  { icon: HeartHandshakeIcon, title: "Be kind", text: "No harassment, hate, threats or bullying." },
  { icon: BanIcon, title: "Keep it clean", text: "No sexual content, spam, ads or scams." },
  { icon: EyeOffIcon, title: "Stay anonymous", text: "Don't share your name, address, socials or photos." },
  { icon: FlagIcon, title: "Report bad behavior", text: "If someone makes you uncomfortable, report them." },
  { icon: CameraIcon, title: "Chats aren't saved", text: "But the other person could still take a screenshot." },
];

/** Shown once before your first chat (and again if the rules change). */
export function RulesView() {
  const acceptRules = useChatStore((s) => s.acceptRules);
  const t = useT();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12, transition: { duration: 0.15 } }}
      transition={{ duration: 0.4, ease: ease.out }}
      className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto px-2 py-4"
    >
      <div className="glass w-full max-w-md rounded-3xl p-5 shadow-xl shadow-black/5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-primary/15 text-primary">
            <ShieldCheckIcon className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-medium tracking-tight">{t("Before you start")}</h2>
            <p className="text-sm text-muted-foreground">{t("A few rules that keep usap fun for everyone.")}</p>
          </div>
        </div>

        <ul className="mt-5 grid gap-3">
          {RULES.map((r, i) => (
            <motion.li
              key={r.title}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.05, duration: 0.3 }}
              className="flex items-start gap-3"
            >
              <r.icon className="mt-0.5 size-4 shrink-0 text-primary" />
              <span className="text-sm">
                <span className="font-medium">{t(r.title)}.</span> <span className="text-muted-foreground">{t(r.text)}</span>
              </span>
            </motion.li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <GradientButton onClick={acceptRules} className="h-11 flex-1 rounded-full px-5">
            {t("I'm 18+ and I agree")}
          </GradientButton>
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }), "h-11 rounded-full px-5 text-muted-foreground")}>
            <HomeIcon /> {t("Not now")}
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
