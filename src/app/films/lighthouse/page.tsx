import { FilmRoute } from "@/films/FilmRoute";
import { shareMetadata, type SearchParams } from "../../share-metadata";

export function generateMetadata({ searchParams }: { searchParams: SearchParams }) {
  return shareMetadata("lighthouse", searchParams);
}

export default function Page() {
  return <FilmRoute film="lighthouse" />;
}
