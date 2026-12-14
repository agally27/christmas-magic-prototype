"use client";

import dynamic from "next/dynamic";

// Audio is browser-only, and the scene is read from the link.
const CustomExperience = dynamic(() => import("./CustomExperience"), {
  ssr: false,
  loading: () => <main className="fixed inset-0 bg-[#1a120e]" />,
});

export function CustomRoute() {
  return <CustomExperience />;
}
