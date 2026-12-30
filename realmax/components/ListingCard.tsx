import Link from "next/link";
import type { Row } from "@/lib/supabase";
export const photo = (p: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${p}`;
export function Photo({ l }: { l: Row }) {
  return l.image_path ? <img className="photo" src={photo(l.image_path)} alt={`${l.commodity} ${l.ref}`} /> : <div className="photo">{l.commodity}</div>;
}
export default function ListingCard({ l }: { l: Row }) {
  return (<Link href={`/market/${l.id}`} className="product"><Photo l={l} /><div>
    <b>{l.commodity}, {l.origin}</b><span className="price">{l.price_note}</span><span>Available: {l.quantity} {l.unit}</span>
    <span>{l.company}</span><span className="badge">{l.verification}</span></div></Link>);
}
