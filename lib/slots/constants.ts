export type SlotKey = string;

export const ACTIVE_APPOINTMENT_STATUSES = ["PENDING_APPROVAL", "CONFIRMED", "IN_PROGRESS"] as const;

/** How many bookings a single date+slot combination can hold before it's full. */
export const SLOT_CAPACITY = 5;
