import { WorldRoute } from "@/experience/WorldRoute";
import { shareMetadata, type SearchParams } from "../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("wishing-cake", searchParams);
}

export default function Page() {
  return <WorldRoute world="wishing-cake" />;
}
