"use client";

import { Footer } from "@/components/Footer";
import { Message } from "@/components/Message";
import "./globals.css";

// Replaces the root layout when the layout itself fails, so it needs its own footer.
export default function GlobalError() {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <main className="flex-1 px-4">
          <Message title="Something went wrong" text="The page could not be shown. Try loading it again.">
            <button onClick={() => window.location.reload()} className="btn-primary">
              Try again
            </button>
          </Message>
        </main>
        <Footer />
      </body>
    </html>
  );
}
