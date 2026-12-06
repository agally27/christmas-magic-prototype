import { CardRoute } from "@/cards/CardRoute";
import { shareMetadata, type SearchParams } from "../../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("reindeer", searchParams);
}

export default function Page() {
  return <CardRoute design="reindeer" />;
}
