import type { Metadata } from "next";
import { WorldRoute } from "@/experience/WorldRoute";

export const metadata: Metadata = { title: "Snow Globe · Christmas Magic" };

export default function Page() {
  return <WorldRoute world="snow-globe" />;
}
