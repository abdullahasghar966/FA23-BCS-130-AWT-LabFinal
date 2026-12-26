# Rendering decisions

Abdullah Asghar · FA23-BCS-130 · Variant 0 (Lab equipment / Loan)

| Page | Strategy | Reason |
|---|---|---|
| `/` | **SSG** (`dynamic = "force-static"`) | The text is the same for everyone and changes only when the code changes, so it is built once and served from the CDN. |
| `/resources` | **SSR** (`dynamic = "force-dynamic"`, `cache: "no-store"`) | The result depends on `?q=` and `?page=`, and availability changes with every loan. Rendering on each request keeps the list correct, and the HTML still arrives complete for search engines. |
| `/resources/[id]` | **ISR** (`revalidate = 60`) | Name, description and location rarely change, so a cached page is fast and spares the API. Availability may be up to 60 seconds old. That is safe because the API checks the units again when a loan is requested. Unknown ids show a custom 404. |
| `/dashboard` | **Client Component** (CSR with TanStack Query) | The data is private to one student and the page is interactive: a form, optimistic updates and rollback. It gains nothing from server caching or SEO. The static shell loads at once and the browser fetches the loans. |
| `/staff` | **SSR** (dynamic, not cached) | It holds private data for every student, so the role is checked on the server and the list is fetched for each request. Only the status buttons are Client Components. |
| `/login` | Static shell with a **Client Component** form | The page is the same for everyone. Only the form needs state and `signIn()`. |
| `/forbidden`, 404 pages | **SSG** | Fixed messages with no data. |

## Choices that affect every page

- **Server Components by default.** `"use client"` is used only where there is state or an event
  handler: the navigation bar, the dashboard, the login form, the staff buttons and the error pages.
- **The root layout never reads cookies or headers.** If it did, every page would become dynamic and
  the SSG and ISR choices above would be lost. The navigation bar therefore reads the session in the
  browser with `useSession()`.
- **The browser never calls the booking API directly.** It calls Next.js Route Handlers, which add the
  access token on the server. The token and `API_BASE_URL` never reach the browser.
