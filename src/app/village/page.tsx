import type { Metadata } from "next";
import { WorldRoute } from "@/experience/WorldRoute";

export const metadata: Metadata = { title: "Winter Village · Christmas Magic" };

export default function Page() {
  return <WorldRoute world="village" />;
}
