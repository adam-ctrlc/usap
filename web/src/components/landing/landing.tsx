"use client";

import { ArrowRightIcon, LoaderCircleIcon, ShieldCheckIcon } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { GradientButton, GradientText, PageShell, SplitReveal } from "@/components/kit";
import { InterestsBox } from "@/components/landing/interests-box";
import { SiteHeader } from "@/components/site-header";
import { useT } from "@/lib/i18n";
import { ease, fadeUp, stagger } from "@/lib/motion";

/** Single-screen (100dvh) landing: headline + one button. */
export function Landing() {
  const router = useRouter();
  const t = useT();
  // isPending is true only while the navigation is in flight. A plain useState flag would stay
  // "Starting" when you come back, because cacheComponents keeps this page alive (hidden) instead of unmounting it.
  const [starting, startTransition] = useTransition();

  const start = () => startTransition(() => router.push("/chat"));

  return (
    <PageShell bubbles className="h-dvh min-h-0 overflow-hidden">
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 pb-16 text-center sm:px-6">
        <motion.div variants={stagger(0.1, 0.2)} initial="hidden" animate="show" className="flex flex-col items-center">
          <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-7xl">
            <SplitReveal key={t("Start chatting with")} text={t("Start chatting with")} delay={0.15} />{" "}
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, scale: 0.6, filter: "blur(12px)", rotate: -6 }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)", rotate: 0 }}
              transition={{ delay: 0.8, duration: 0.9, ease: ease.out }}
            >
              <GradientText>{t("someone.")}</GradientText>
            </motion.span>
          </h1>

          <motion.p variants={fadeUp} className="mt-6 max-w-md text-base text-pretty text-muted-foreground sm:text-lg">
            {t("One click. A random stranger. No sign up.")}
          </motion.p>

          <motion.div variants={fadeUp} className="mt-10 w-full max-w-xs">
            <GradientButton size="lg" shimmer magnetic onClick={start} disabled={starting}>
              {starting ? (
                <>
                  <LoaderCircleIcon className="animate-spin" /> {t("Starting")}
                </>
              ) : (
                <>
                  {t("Start chatting")}
                  <ArrowRightIcon className="transition-transform duration-300 group-hover/gb:translate-x-1" />
                </>
              )}
            </GradientButton>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-4 flex w-full justify-center">
            <InterestsBox />
          </motion.div>

          <motion.p variants={fadeUp} className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheckIcon className="size-3.5" /> {t("Be kind. Never share personal info with strangers.")}
          </motion.p>
        </motion.div>
      </main>
    </PageShell>
  );
}
