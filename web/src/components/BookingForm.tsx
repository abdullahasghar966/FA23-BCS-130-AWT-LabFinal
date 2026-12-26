"use client";

import { useState, type FormEvent } from "react";
import type { NewBooking, Resource } from "@/lib/types";

type Props = {
  resources: Resource[];
  initialResourceId?: string;
  isPending?: boolean;
  /** The API's own message, for example when it returns 409. */
  serverError?: string | null;
  onSubmit: (booking: NewBooking) => void;
};

type Errors = { resourceId?: string; quantity?: string };

export function BookingForm({ resources, initialResourceId = "", isPending = false, serverError, onSubmit }: Props) {
  const [resourceId, setResourceId] = useState(initialResourceId);
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const selected = resources.find((r) => String(r.id) === resourceId);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (!selected) found.resourceId = "Please choose an equipment item";
    if (!/^\d+$/.test(quantity) || Number(quantity) < 1) found.quantity = "Quantity must be 1 or more";
    setErrors(found);
    if (!selected || found.quantity) return;
    onSubmit({ resourceId: selected.id, quantity: Number(quantity), note: note.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card p-5">
      <h2 className="text-xl">Request a loan</h2>

      <label htmlFor="resourceId" className="mt-4 block font-medium">
        Equipment
      </label>
      <select
        id="resourceId"
        value={resourceId}
        onChange={(e) => setResourceId(e.target.value)}
        aria-invalid={Boolean(errors.resourceId)}
        aria-describedby="resourceId-help"
        className="field mt-1"
      >
        <option value="">Choose equipment</option>
        {resources.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name} ({r.unitsAvailable} left)
          </option>
        ))}
      </select>
      <p id="resourceId-help" className="mt-1 text-sm text-bad">
        {errors.resourceId}
      </p>

      <label htmlFor="quantity" className="mt-3 block font-medium">
        Quantity
      </label>
      <input
        id="quantity"
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        aria-invalid={Boolean(errors.quantity)}
        aria-describedby="quantity-help"
        className="field mt-1"
      />
      <p id="quantity-help" className="mt-1 text-sm text-bad">
        {errors.quantity}
      </p>

      <label htmlFor="note" className="mt-3 block font-medium">
        Note <span className="font-normal text-muted">(optional)</span>
      </label>
      <input
        id="note"
        value={note}
        maxLength={200}
        onChange={(e) => setNote(e.target.value)}
        placeholder="For example, course or project name"
        className="field mt-1"
      />

      {serverError && (
        <p role="alert" className="alert-error mt-4 font-medium">
          {serverError}
        </p>
      )}

      <button disabled={isPending} className="btn-primary mt-5 w-full">
        {isPending ? "Requesting…" : "Request loan"}
      </button>
    </form>
  );
}
