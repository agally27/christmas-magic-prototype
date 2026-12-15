import type { Metadata } from "next";
import { Studio } from "@/studio/Studio";

export const metadata: Metadata = {
  title: "Birthday · Christmas Magic",
  description: "Make a birthday greeting: animated cards with their own songs, or paint your own from a few words.",
};

/** The studio, opened on birthdays. The switch at the top goes back to Christmas. */
export default function Page() {
  return <Studio initialOccasion="birthday" />;
}
