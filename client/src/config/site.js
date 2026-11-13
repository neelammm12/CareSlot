export const site = {
  name: "CareSlot",
  tagline: "Book a visit that fits your week.",
  description: "Find a doctor, compare clinic fees and availability, and book a visit at a time that works for you.",
  currency: "INR",
  locale: "en-IN",
  themeColor: "#F5F4EF",
  navigation: [
    { label: "Home", to: "/" },
    { label: "Find doctors", to: "/doctors" },
    { label: "Care finder", to: "/care-finder" },
  ],
  accountNavigation: [
    { label: "My visits", to: "/appointments" },
    { label: "Profile", to: "/profile" },
    { label: "List your practice", to: "/apply" },
  ],
  adminNavigation: [
    { id: "overview", label: "Overview", to: "/dashboard" },
    { id: "users", label: "Users", to: "/dashboard/users" },
    { id: "doctors", label: "Doctors", to: "/dashboard/doctors" },
    { id: "applications", label: "Applications", to: "/dashboard/applications", badge: "pendingApplications" },
    { id: "visits", label: "Visits", to: "/dashboard/visits" },
    { id: "messages", label: "Messages", to: "/dashboard/messages", badge: "openMessages" },
  ],
};
