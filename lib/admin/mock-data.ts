export const adminNav = [
  { label: "Dashboard", href: "/admin", section: "dashboard" },
  { label: "Appointments", href: "/admin/appointments", section: "appointments" },
  { label: "Quick Bookings", href: "/admin/quick-bookings", section: "quick-bookings" },
  { label: "Calendar & Slots", href: "/admin/calendar", section: "calendar" },
  { label: "Customers", href: "/admin/customers", section: "customers" },
  { label: "Vehicles", href: "/admin/vehicles", section: "vehicles" },
  { label: "Services", href: "/admin/services", section: "services" },
  { label: "Invoices", href: "/admin/invoices", section: "invoices" },
  { label: "Transactions", href: "/admin/transactions", section: "transactions" },
  { label: "Reviews", href: "/admin/reviews", section: "reviews" },
  { label: "Offers", href: "/admin/offers", section: "offers" },
  { label: "Messages", href: "/admin/messages", section: "messages" },
  { label: "Newsletter", href: "/admin/newsletter", section: "newsletter" },
  { label: "Notifications", href: "/admin/notifications", section: "notifications" },
  { label: "Settings", href: "/admin/settings", section: "settings" },
  { label: "Staff", href: "/admin/staff", section: "staff" }
  // { label: "Help Guide", href: "/admin/help", section: "help" } -- route works directly, just hidden from the sidebar for now
] as const;
