/**
 * Sample sign-ins created by the demo seed. They use the reserved `.test`
 * domain, so they can never collide with a real mailbox. These are shown on
 * the sign-in page while demo mode is on; never enable demo mode on a
 * deployment that holds real data.
 */
export const DEMO_PASSWORD = "demo1234";

export const DEMO_ACCOUNTS = [
  {
    role: "patient",
    label: "Patient",
    hint: "Book, reschedule and review visits",
    email: "patient@careslot.test",
    password: DEMO_PASSWORD,
  },
  {
    role: "doctor",
    label: "Doctor",
    hint: "Run a schedule and see patients",
    email: "doctor@careslot.test",
    password: DEMO_PASSWORD,
  },
  {
    role: "admin",
    label: "Admin",
    hint: "Approve doctors and watch the numbers",
    email: "admin@careslot.test",
    password: DEMO_PASSWORD,
  },
];
