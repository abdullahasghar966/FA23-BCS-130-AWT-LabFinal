import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ResourceCard } from "@/components/ResourceCard";
import { listResources } from "@/lib/api";

export const metadata: Metadata = { title: "Equipment" };

// SSR: rendered on every request and never cached, so availability is current.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 9;

type Props = { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

function pageHref(q: string, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/resources?${params}` : "/resources";
}

export default async function ResourcesPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 100);
  const page = Math.min(Math.max(Math.trunc(Number(first(params.page))) || 1, 1), 100_000);
  const { data, meta } = await listResources({ page, limit: PAGE_SIZE, q }, { cache: "no-store" });
  const start = (meta.page - 1) * meta.limit + 1;

  return (
    <>
      <h1 className="text-3xl">Lab equipment</h1>
      <Form action="/resources" className="mt-5 flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          Search equipment
        </label>
        <input
          key={q}
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          placeholder="Search by name or category"
          className="field max-w-md flex-1"
        />
        <button className="btn-primary">Search</button>
        {q && (
          <Link href="/resources" className="btn-secondary">
            Clear
          </Link>
        )}
      </Form>

      {data.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <h2 className="text-xl">{meta.total ? "This page does not exist" : "No equipment found"}</h2>
          <p className="mt-2 text-muted">
            {meta.total ? `There are only ${meta.totalPages} pages.` : `Nothing matches “${q}”. Try a shorter word.`}
          </p>
          <Link href={meta.total ? pageHref(q, 1) : "/resources"} className="btn-secondary mt-4">
            {meta.total ? "Go to the first page" : "Show all equipment"}
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-5 text-sm text-muted">
            Showing {start}–{start + data.length - 1} of {meta.total}
            {q && ` for “${q}”`}
          </p>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((resource) => (
              <li key={resource.id} className="grid">
                <ResourceCard resource={resource} />
              </li>
            ))}
          </ul>
        </>
      )}

      {meta.totalPages > 1 && data.length > 0 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
          {page > 1 ? (
            <Link href={pageHref(q, page - 1)} className="btn-secondary">
              Previous
            </Link>
          ) : (
            <span aria-hidden className="btn-secondary pointer-events-none opacity-50">Previous</span>
          )}
          <span className="text-sm">
            Page {meta.page} of {meta.totalPages}
          </span>
          {page < meta.totalPages ? (
            <Link href={pageHref(q, page + 1)} className="btn-secondary">
              Next
            </Link>
          ) : (
            <span aria-hidden className="btn-secondary pointer-events-none opacity-50">Next</span>
          )}
        </nav>
      )}
    </>
  );
}
