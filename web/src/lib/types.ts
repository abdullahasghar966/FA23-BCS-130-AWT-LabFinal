export type Role = "student" | "staff";

/** A: a piece of lab equipment. */
export type Resource = {
  id: number;
  name: string;
  category: string;
  location: string;
  description: string;
  totalUnits: number;
  unitsAvailable: number;
};

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

export type LoanStatus = "pending" | "approved" | "checked_out" | "returned" | "rejected";

/** B: a loan. The id is a string only while a new loan is still being saved. */
export type Booking = {
  id: number | string;
  resourceId: number;
  resourceName: string;
  quantity: number;
  note: string;
  status: LoanStatus;
  student?: { id: number; username: string; name: string };
  createdAt: string;
};

export type NewBooking = { resourceId: number; quantity: number; note: string };
