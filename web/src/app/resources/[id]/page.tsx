import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Availability } from "@/components/Availability";
import { getResource, listResources } from "@/lib/api";

// ISR: served from the cache and rebuilt in the background at most once a minute.
export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

const load = async ({ params }: Props) => getResource((await params).id, { next: { revalidate } });

// Pre-builds the first page of equipment. If the API is down during the build,
// the pages are created on their first visit instead.
export async function generateStaticParams() {
  try {
    const { data } = await listResources({ limit: 9 });
    return data.map(({ id }) => ({ id: String(id) }));
  } catch {
    return [];
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const resource = await load(props);
  return { title: resource?.name ?? "Equipment not found" };
}

export default async function ResourcePage(props: Props) {
  const resource = await load(props);
  if (!resource) notFound();

  return (
    <>
      <Link href="/resources" className="font-medium text-brand hover:underline">
        ← All equipment
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-[1fr_20rem]">
        <section>
          <p className="text-muted">{resource.category}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">{resource.name}</h1>
          <p className="mt-4 max-w-prose text-lg">{resource.description}</p>
          <dl className="mt-6 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-line pt-4">
            <dt className="text-muted">Location</dt>
            <dd>{resource.location}</dd>
            <dt className="text-muted">Units owned</dt>
            <dd>{resource.totalUnits}</dd>
          </dl>
        </section>
        <aside className="card h-fit p-5">
          <Availability unitsAvailable={resource.unitsAvailable} totalUnits={resource.totalUnits} />
          {resource.unitsAvailable > 0 ? (
            <Link href={`/dashboard?resourceId=${resource.id}`} prefetch={false} className="btn-primary mt-5 w-full">
              Request a loan
            </Link>
          ) : (
            <p className="mt-4 text-sm text-muted">All units are on loan. Check back when one is returned.</p>
          )}
          <p className="mt-3 text-sm text-muted">Availability can be up to a minute old. It is checked again when you book.</p>
        </aside>
      </div>
    </>
  );
}
