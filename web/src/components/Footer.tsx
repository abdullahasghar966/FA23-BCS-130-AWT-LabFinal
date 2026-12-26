import { REG_NO, STUDENT_NAME } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-5 text-sm text-muted">
        <p className="font-semibold text-ink">
          {STUDENT_NAME} · {REG_NO}
        </p>
        <p>CSC337 Lab Final · Lab equipment loans</p>
      </div>
    </footer>
  );
}
