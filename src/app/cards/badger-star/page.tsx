import { CardRoute } from "@/cards/CardRoute";
import { shareMetadata, type SearchParams } from "../../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("badger-star", searchParams);
}

export default function Page() {
  return <CardRoute design="badger-star" />;
}
