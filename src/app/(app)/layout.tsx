import type { ReactNode } from "react";
import { AppNav } from "@/components/nav/AppNav";

// Shared chrome for every signed-in page: a top bar on desktop and a bottom
// tab bar on mobile. URLs are unchanged — (app) is a route group.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppNav />
      <main className="flex-1 pb-24 md:pb-0">{children}</main>
    </>
  );
}
