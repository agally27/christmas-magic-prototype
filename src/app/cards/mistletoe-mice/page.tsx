import { CardRoute } from "@/cards/CardRoute";
import { shareMetadata, type SearchParams } from "../../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("mistletoe-mice", searchParams);
}

export default function Page() {
  return <CardRoute design="mistletoe-mice" />;
}
