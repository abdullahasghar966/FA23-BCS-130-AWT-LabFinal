"use client";

import { Message } from "@/components/Message";

export default function ErrorPage() {
  return (
    <Message title="This page could not be loaded" text="The booking service is not responding. Wait a moment, then try again.">
      <button onClick={() => window.location.reload()} className="btn-primary">
        Try again
      </button>
    </Message>
  );
}
