"use client";

import type { ReactNode } from "react";
import { SmoothScroll } from "./SmoothScroll";
import { TransitionProvider } from "./TransitionProvider";
import { Cursor } from "./Cursor";
import { Preloader } from "./Preloader";
import { VisitTracker } from "./VisitTracker";
import { useAnimationsReadySignal } from "@/hooks/useDeferredGSAP";

export function AppShell({ children }: { children: ReactNode }) {
  useAnimationsReadySignal();
  return (
    <>
      <SmoothScroll>
        <TransitionProvider>
          <Preloader />
          {children}
          <Cursor />
          <VisitTracker />
        </TransitionProvider>
      </SmoothScroll>
    </>
  );
}
