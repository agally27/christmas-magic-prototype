import type { Metadata } from "next";
import { WorldRoute } from "@/experience/WorldRoute";

export const metadata: Metadata = { title: "Lantern Night · Christmas Magic" };

export default function Page() {
  return <WorldRoute world="lanterns" />;
}
