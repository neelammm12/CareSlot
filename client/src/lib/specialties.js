export const concerns = [
  { label: "Heart and blood pressure", specialty: "Cardiologist", icon: "HeartPulse" },
  { label: "Skin, hair and nails", specialty: "Dermatologist", icon: "ScanFace" },
  { label: "Bones, joints and muscles", specialty: "Orthopedist", icon: "Bone" },
  { label: "Children's health", specialty: "Pediatrician", icon: "Baby" },
  { label: "Headaches, nerves and memory", specialty: "Neurologist", icon: "Brain" },
  { label: "Women's health and pregnancy", specialty: "Gynecologist", icon: "Flower2" },
  { label: "Ear, nose and throat", specialty: "ENT Specialist", icon: "Ear" },
  { label: "Mood, sleep and anxiety", specialty: "Psychiatrist", icon: "Moon" },
  { label: "Teeth and gums", specialty: "Dentist", icon: "Smile" },
  { label: "Eyes and vision", specialty: "Ophthalmologist", icon: "Eye" },
  { label: "Diabetes, thyroid and hormones", specialty: "Endocrinologist", icon: "Activity" },
  { label: "Stomach and digestion", specialty: "Gastroenterologist", icon: "Utensils" },
  { label: "Breathing and chest", specialty: "Pulmonologist", icon: "Wind" },
  { label: "Fever, cough or not sure", specialty: "General Physician", icon: "Stethoscope" },
];

export const specialties = concerns.map(({ specialty }) => specialty).sort();

export function directoryLink(specialization) {
  return `/doctors?${new URLSearchParams({ specialization })}`;
}
