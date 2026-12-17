import { WorldRoute } from "@/experience/WorldRoute";
import { shareMetadata, type SearchParams } from "../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("starlit-tree", searchParams);
}

export default function Page() {
  return <WorldRoute world="starlit-tree" />;
}
