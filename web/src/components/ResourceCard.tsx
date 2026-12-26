import Link from "next/link";
import type { Resource } from "@/lib/types";
import { Availability } from "./Availability";

export function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <article className="card relative flex flex-col p-5 transition-colors focus-within:border-brand hover:border-brand">
      <p className="text-sm text-muted">{resource.category}</p>
      <h2 className="mt-1 text-lg">
        {/* The link covers the whole card. */}
        <Link href={`/resources/${resource.id}`} className="after:absolute after:inset-0 after:rounded-xl">
          {resource.name}
        </Link>
      </h2>
      <p className="mt-2 mb-5 line-clamp-2 text-sm text-muted">{resource.description}</p>
      <div className="mt-auto">
        <Availability unitsAvailable={resource.unitsAvailable} totalUnits={resource.totalUnits} />
      </div>
    </article>
  );
}
