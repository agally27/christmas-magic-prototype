import type { Metadata } from "next";
import { CardRoute } from "@/cards/CardRoute";

export const metadata: Metadata = { title: "Winter Postcard · Christmas Magic" };

export default function Page() {
  return <CardRoute design="postcard" />;
}
