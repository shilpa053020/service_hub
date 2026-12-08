import type { ReactNode } from "react";
import { redirectIfAuthenticated } from "@/modules/auth";

export async function GuestOnly({ children }: { children: ReactNode }) {
  await redirectIfAuthenticated();
  return <>{children}</>;
}
