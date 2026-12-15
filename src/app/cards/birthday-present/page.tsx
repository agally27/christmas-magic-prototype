import { CardRoute } from "@/cards/CardRoute";
import { shareMetadata, type SearchParams } from "../../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("birthday-present", searchParams);
}

export default function Page() {
  return <CardRoute design="birthday-present" />;
}
