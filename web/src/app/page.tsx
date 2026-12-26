import Link from "next/link";

// SSG: built once, the same for everyone.
export const dynamic = "force-static";

const steps = [
  ["Find equipment", "Search oscilloscopes, microcontroller kits, cameras and more, and see how many units are free."],
  ["Request a loan", "Choose how many units you need. If there are not enough left, you are told straight away."],
  ["Collect and return", "Staff approve the request, hand over the equipment and record its return."],
];

export default function HomePage() {
  return (
    <>
      <section className="rounded-2xl bg-brand-dark px-6 py-12 text-white sm:px-12 sm:py-16">
        <h1 className="max-w-2xl text-4xl sm:text-5xl">Borrow lab equipment for your next project</h1>
        <p className="mt-4 max-w-xl text-lg text-brand-soft">
          See what the campus labs have, check how many units are free, and request a loan online.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/resources" className="btn bg-white text-brand-dark hover:bg-brand-soft">
            Browse equipment
          </Link>
          <Link href="/dashboard" prefetch={false} className="btn border border-white/50 text-white hover:bg-white/10">
            View my loans
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl">How it works</h2>
        <ol className="mt-5 grid gap-6 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="border-t-2 border-brand pt-4">
              <h3 className="text-lg">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
