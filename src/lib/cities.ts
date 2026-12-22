/** Suggested while a doctor types their city. Any other town works too. */
export const CITIES = [
  "Agra", "Ahmedabad", "Amritsar", "Aurangabad", "Bengaluru", "Bhopal", "Bhubaneswar", "Chandigarh", "Chennai",
  "Coimbatore", "Dehradun", "Delhi", "Faridabad", "Ghaziabad", "Guntur", "Gurugram", "Guwahati", "Hyderabad", "Indore",
  "Jaipur", "Jamshedpur", "Jodhpur", "Kanpur", "Kochi", "Kolkata", "Kozhikode", "Lucknow", "Ludhiana", "Madurai",
  "Mangaluru", "Mumbai", "Mysuru", "Nagpur", "Nashik", "Navi Mumbai", "Nellore", "Noida", "Patna", "Prayagraj",
  "Puducherry", "Pune", "Raipur", "Rajahmundry", "Rajkot", "Ranchi", "Secunderabad", "Surat", "Thane",
  "Thiruvananthapuram", "Tiruchirappalli", "Tirupati", "Udaipur", "Vadodara", "Varanasi", "Vijayawada",
  "Visakhapatnam", "Warangal",
];

/** Older or shorter names people still type, and the name we store. */
const OTHER_NAMES: Record<string, string> = {
  allahabad: "Prayagraj",
  bangalore: "Bengaluru",
  baroda: "Vadodara",
  benares: "Varanasi",
  bombay: "Mumbai",
  calcutta: "Kolkata",
  calicut: "Kozhikode",
  cochin: "Kochi",
  gurgaon: "Gurugram",
  madras: "Chennai",
  mangalore: "Mangaluru",
  mysore: "Mysuru",
  "new delhi": "Delhi",
  pondicherry: "Puducherry",
  poona: "Pune",
  trichy: "Tiruchirappalli",
  trivandrum: "Thiruvananthapuram",
  vizag: "Visakhapatnam",
};

const KNOWN = new Map(CITIES.map((c) => [c.toLowerCase(), c]));

/** One spelling per city, so "bangalore" and "Bengaluru" aren't two entries in the search. */
export function normalizeCity(input: string) {
  const plain = input.trim().replace(/\s+/g, " ").toLowerCase();
  return OTHER_NAMES[plain] ?? KNOWN.get(plain) ?? plain.replace(/(^|[ -])\p{L}/gu, (m) => m.toUpperCase());
}
