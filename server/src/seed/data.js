/**
 * Sample content for the demo seed. Every person here is fictional.
 * Weekdays in `days` follow JavaScript's numbering: 0 is Sunday.
 */

export const admin = {
  firstname: "Asha",
  lastname: "Verma",
  pic: "/avatars/staff-01.svg",
  gender: "female",
  age: 41,
  mobile: "+91 98450 10017",
};

export const patients = [
  // The first patient is the demo sign-in.
  { key: "rohan", firstname: "Rohan", lastname: "Gupta", pic: "/avatars/patient-01.svg", gender: "male", age: 31, mobile: "+91 98860 42718", address: "14, 3rd Cross, Koramangala, Bengaluru" },
  { key: "sneha", firstname: "Sneha", lastname: "Kulkarni", pic: "/avatars/patient-02.svg", gender: "female", age: 28, mobile: "+91 99000 31562" },
  { key: "aarav", firstname: "Aarav", lastname: "Shah", pic: "/avatars/patient-03.svg", gender: "male", age: 36, mobile: "+91 98451 77203" },
  { key: "fatima", firstname: "Fatima", lastname: "Ansari", pic: "/avatars/patient-04.svg", gender: "female", age: 44, mobile: "+91 97410 58831" },
  { key: "daniel", firstname: "Daniel", lastname: "Thomas", pic: "/avatars/patient-05.svg", gender: "male", age: 52, mobile: "+91 98802 16649" },
  { key: "ishita", firstname: "Ishita", lastname: "Banerjee", pic: "/avatars/patient-06.svg", gender: "female", age: 25, mobile: "+91 90080 73395" },
  { key: "karthik", firstname: "Karthik", lastname: "Subramanian", pic: "/avatars/patient-07.svg", gender: "male", age: 39, mobile: "+91 99720 40186" },
];

export const doctors = [
  // The first doctor is the demo sign-in.
  {
    key: "ananya",
    firstname: "Ananya", lastname: "Rao", gender: "female", age: 43, pic: "/avatars/doctor-01.svg",
    specialization: "Cardiologist", experience: 14, fees: 900,
    qualifications: "MBBS, MD (Medicine), DM (Cardiology)",
    clinic: "Heartline Clinic, Indiranagar",
    languages: ["English", "Hindi", "Kannada"],
    about:
      "I look after adults with blood pressure, cholesterol and rhythm problems, and I spend a lot of my time on prevention. Bring your past reports along. I would rather read them with you than repeat tests you have already had.",
    availability: { days: [1, 2, 3, 4, 5], start: "09:00", end: "14:00", slotMinutes: 30 },
    reviews: [
      { rating: 5, comment: "Went through my ECG line by line and explained what actually mattered. I left knowing what to change and why." },
      { rating: 5, comment: "Booked the night before and was seen at the exact slot time. No repeat tests ordered, which I appreciated." },
      { rating: 4, comment: "Careful and unhurried. The clinic was busy, so billing took a while afterwards." },
    ],
  },
  {
    key: "rahul",
    firstname: "Rahul", lastname: "Mehta", gender: "male", age: 37, pic: "/avatars/doctor-02.svg",
    specialization: "General Physician", experience: 9, fees: 500,
    qualifications: "MBBS, MD (General Medicine)",
    clinic: "Mehta Family Practice, HSR Layout",
    languages: ["English", "Hindi", "Gujarati"],
    about:
      "First stop for fevers, infections, long-running coughs and anything you can't quite put a name to. If you need a specialist I will tell you which one, and what to ask them.",
    availability: { days: [1, 2, 3, 4, 5, 6], start: "10:00", end: "18:00", slotMinutes: 20 },
    reviews: [
      { rating: 5, comment: "Sorted out a fever that had dragged on for a week. Clear instructions, and no antibiotics I didn't need." },
      { rating: 4, comment: "Good listener. He referred me onwards with a note explaining exactly what he suspected." },
      { rating: 5, comment: "My whole family sees him now. Short waits, and he remembers our history." },
    ],
  },
  {
    key: "priya",
    firstname: "Priya", lastname: "Nair", gender: "female", age: 39, pic: "/avatars/doctor-03.svg",
    specialization: "Dermatologist", experience: 11, fees: 800,
    qualifications: "MBBS, MD (Dermatology)",
    clinic: "Skin & Co. Clinic, Jayanagar",
    languages: ["English", "Malayalam", "Hindi"],
    about:
      "Acne, eczema, pigmentation and hair loss make up most of my week. I keep routines short and affordable, and I will tell you plainly when a product is not worth buying.",
    availability: { days: [2, 3, 4, 5, 6], start: "11:00", end: "17:00", slotMinutes: 30 },
    reviews: [
      { rating: 5, comment: "Finally a dermatologist who talks about routine and not only prescriptions. My skin settled within a month." },
      { rating: 4, comment: "Honest about what would and would not work for my pigmentation. Follow-up visit was quick." },
    ],
  },
  {
    key: "arjun",
    firstname: "Arjun", lastname: "Kapoor", gender: "male", age: 46, pic: "/avatars/doctor-04.svg",
    specialization: "Orthopedist", experience: 16, fees: 1000,
    qualifications: "MBBS, MS (Orthopaedics)",
    clinic: "Kapoor Bone & Joint Centre, Whitefield",
    languages: ["English", "Hindi", "Punjabi"],
    about:
      "Knees, shoulders and sports injuries. Surgery is the last thing I reach for. Most people who walk in leave with an exercise plan and a date to check on progress.",
    availability: { days: [1, 3, 5], start: "09:00", end: "13:00", slotMinutes: 30 },
    reviews: [
      { rating: 5, comment: "Was told elsewhere I needed surgery on my knee. Three months of his rehab plan and I'm running again." },
      { rating: 5, comment: "Showed me the X-ray and drew what was going on. Very direct, which I liked." },
    ],
  },
  {
    key: "meera",
    firstname: "Meera", lastname: "Iyer", gender: "female", age: 40, pic: "/avatars/doctor-05.svg",
    specialization: "Pediatrician", experience: 12, fees: 600,
    qualifications: "MBBS, MD (Paediatrics)",
    clinic: "Little Steps Children's Clinic, Malleshwaram",
    languages: ["English", "Tamil", "Kannada", "Hindi"],
    about:
      "Newborn checks, vaccinations, growth worries and the 2 a.m. fevers. Parents are welcome to bring a list of questions, however long it is.",
    availability: { days: [1, 2, 3, 4, 5, 6], start: "09:30", end: "13:30", slotMinutes: 20 },
    reviews: [
      { rating: 5, comment: "Very thorough with my son's fever, and she spoke to him, not just to me. He walked out smiling." },
      { rating: 5, comment: "Vaccination visit took fifteen minutes door to door. The schedule she wrote out is on our fridge." },
      { rating: 4, comment: "Patient with all my first-time-parent questions. Parking near the clinic is tight." },
    ],
  },
  {
    key: "kabir",
    firstname: "Kabir", lastname: "Malhotra", gender: "male", age: 49, pic: "/avatars/doctor-06.svg",
    specialization: "Neurologist", experience: 18, fees: 1200,
    qualifications: "MBBS, MD (Medicine), DM (Neurology)",
    clinic: "NeuroCare Associates, MG Road",
    languages: ["English", "Hindi"],
    about:
      "Headaches and migraine, epilepsy, nerve pain and memory concerns. A good history answers more than a scan does, so first visits with me run long on purpose.",
    availability: { days: [1, 2, 3, 4], start: "14:00", end: "18:00", slotMinutes: 30 },
    reviews: [
      { rating: 5, comment: "Fifteen years of migraines, and he is the first to ask what my week looks like. The new plan is working." },
      { rating: 4, comment: "Knowledgeable and calm. Appointments further out fill up fast, so book early." },
    ],
  },
  {
    key: "sana",
    firstname: "Sana", lastname: "Sheikh", gender: "female", age: 41, pic: "/avatars/doctor-07.svg",
    specialization: "Gynecologist", experience: 13, fees: 850,
    qualifications: "MBBS, MS (Obstetrics & Gynaecology)",
    clinic: "Bloom Women's Health, Frazer Town",
    languages: ["English", "Hindi", "Urdu"],
    about:
      "Routine checks, PCOS, pregnancy care and menopause. No question is too small or too awkward. I have heard it before, and it is why I'm here.",
    availability: { days: [1, 2, 3, 4, 5], start: "10:00", end: "16:00", slotMinutes: 30 },
    reviews: [
      { rating: 5, comment: "Made an uncomfortable conversation easy. She explained every option without pushing any of them." },
      { rating: 5, comment: "Saw her through my whole pregnancy. Always on time, always reachable through the clinic." },
    ],
  },
  {
    key: "vikram",
    firstname: "Vikram", lastname: "Desai", gender: "male", age: 38, pic: "/avatars/doctor-08.svg",
    specialization: "ENT Specialist", experience: 10, fees: 700,
    qualifications: "MBBS, MS (ENT)",
    clinic: "Desai ENT Clinic, Banashankari",
    languages: ["English", "Hindi", "Marathi"],
    about:
      "Sinus trouble, ear infections, tonsils and hearing checks for adults and children. Most problems are settled in one visit and a short course of treatment.",
    availability: { days: [2, 4, 6], start: "10:00", end: "15:00", slotMinutes: 20 },
    reviews: [
      { rating: 4, comment: "Cleared a blocked ear in ten minutes after weeks of trying drops. Quick and matter-of-fact." },
      { rating: 5, comment: "Explained my sinus scan properly and suggested trying medication before anything else." },
    ],
  },
  {
    key: "neha",
    firstname: "Neha", lastname: "Joshi", gender: "female", age: 35, pic: "/avatars/doctor-09.svg",
    specialization: "Psychiatrist", experience: 8, fees: 1100,
    qualifications: "MBBS, MD (Psychiatry)",
    clinic: "Mindspace Clinic, Koramangala",
    languages: ["English", "Hindi", "Marathi"],
    about:
      "Anxiety, low mood, sleep and attention difficulties. Sessions are 45 minutes, so there is time to talk before we decide anything about treatment.",
    availability: { days: [1, 2, 3, 4, 5], start: "12:00", end: "19:00", slotMinutes: 45 },
    reviews: [
      { rating: 5, comment: "I put this off for two years. She made the first session feel like a conversation, not an assessment." },
      { rating: 5, comment: "Never felt rushed. She explained the medication and the plan for coming off it at the very start." },
    ],
  },
  {
    key: "farhan",
    firstname: "Farhan", lastname: "Qureshi", gender: "male", age: 33, pic: "/avatars/doctor-10.svg",
    specialization: "Dentist", experience: 7, fees: 450,
    qualifications: "BDS, MDS (Conservative Dentistry)",
    clinic: "Bright Smile Dental Studio, BTM Layout",
    languages: ["English", "Hindi", "Kannada"],
    about:
      "Check-ups, fillings, root canals and cleanings. I explain the cost before I start, and I stop the moment you raise a hand.",
    availability: { days: [1, 2, 3, 4, 5, 6], start: "10:00", end: "19:00", slotMinutes: 30 },
    reviews: [
      { rating: 4, comment: "Painless filling, and he told me the price up front. The evening slots suit office hours." },
      { rating: 5, comment: "I'm terrified of dentists. He talked me through each step and it was over before I knew it." },
    ],
  },
  {
    key: "kavya",
    firstname: "Kavya", lastname: "Reddy", gender: "female", age: 44, pic: "/avatars/doctor-11.svg",
    specialization: "Ophthalmologist", experience: 15, fees: 750,
    qualifications: "MBBS, MS (Ophthalmology)",
    clinic: "ClearView Eye Care, Hebbal",
    languages: ["English", "Telugu", "Kannada", "Hindi"],
    about:
      "Eye tests, dry eye, cataract assessment and diabetic eye checks. If drops are being used for the exam, I'll remind you not to drive yourself home.",
    availability: { days: [1, 2, 3, 4, 5], start: "09:00", end: "13:00", slotMinutes: 20 },
    reviews: [
      { rating: 5, comment: "Picked up early changes my optician had missed. Explained the follow-up schedule clearly." },
      { rating: 4, comment: "Efficient eye test and a straightforward answer about whether I needed new glasses." },
    ],
  },
  {
    key: "imran",
    firstname: "Imran", lastname: "Siddiqui", gender: "male", age: 48, pic: "/avatars/doctor-12.svg",
    specialization: "Endocrinologist", experience: 17, fees: 950,
    qualifications: "MBBS, MD (Medicine), DM (Endocrinology)",
    clinic: "Balance Diabetes & Hormone Clinic, RT Nagar",
    languages: ["English", "Hindi", "Urdu"],
    about:
      "Diabetes, thyroid and hormone conditions. We set targets you can live with and review them every few months. Small, steady changes beat a perfect plan nobody follows.",
    availability: { days: [1, 2, 4, 5], start: "15:00", end: "19:00", slotMinutes: 30 },
    reviews: [
      { rating: 5, comment: "Brought my sugar levels down without doubling my tablets. Practical advice about food I actually eat." },
      { rating: 5, comment: "Explained my thyroid numbers better than three doctors before him. Worth the wait for a slot." },
    ],
  },
];

/** People whose applications are still waiting for an administrator. */
export const applicants = [
  {
    key: "nikhil",
    firstname: "Nikhil", lastname: "Menon", gender: "male", age: 36, pic: "/avatars/doctor-13.svg",
    mobile: "+91 98440 65120",
    specialization: "Gastroenterologist", experience: 9, fees: 900,
    qualifications: "MBBS, MD (Medicine), DM (Gastroenterology)",
    clinic: "Digestive Health Centre, Yelahanka",
    languages: ["English", "Malayalam", "Hindi"],
    about: "Acidity, IBS, liver conditions and endoscopy. I see adults and teenagers.",
    availability: { days: [1, 2, 3, 4, 5], start: "16:00", end: "20:00", slotMinutes: 30 },
  },
  {
    key: "tanvi",
    firstname: "Tanvi", lastname: "Bhatt", gender: "female", age: 32, pic: "/avatars/doctor-14.svg",
    mobile: "+91 99801 22476",
    specialization: "Pulmonologist", experience: 6, fees: 650,
    qualifications: "MBBS, MD (Respiratory Medicine)",
    clinic: "BreatheWell Chest Clinic, Rajajinagar",
    languages: ["English", "Hindi", "Gujarati"],
    about: "Asthma, allergies, long-standing cough and sleep apnoea.",
    availability: { days: [1, 3, 5, 6], start: "09:00", end: "13:00", slotMinutes: 20 },
  },
];

export const reasons = [
  "Follow-up on last month's reports",
  "Persistent headache for about a week",
  "Routine check-up",
  "Second opinion on a prescription",
  "Recurring pain, worse in the mornings",
  "Annual review",
  "",
  "Discussing test results",
];

export const messages = [
  {
    name: "Pooja Hegde",
    email: "pooja.hegde@example.com",
    message:
      "Hello, my mother doesn't use email. Can I book visits for her from my own account, or does she need a separate one?",
    status: "new",
    daysAgo: 0,
  },
  {
    name: "Suresh Pillai",
    email: "suresh.pillai@example.com",
    message:
      "I run a small physiotherapy practice and would like to be listed. I couldn't find physiotherapy in the list of specialities. Is it possible to add it?",
    status: "new",
    daysAgo: 1,
  },
  {
    name: "Leena D'Souza",
    email: "leena.dsouza@example.com",
    message:
      "The calendar file from my booking opened fine in Outlook. Just writing to say thank you, it saved me from missing the visit.",
    status: "resolved",
    daysAgo: 4,
  },
];
