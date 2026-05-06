// Generate hourly slots, Mon-Fri 9-17
export const WORK_DAYS = [1, 2, 3, 4, 5]; // Mon..Fri
export const SLOTS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

export function isWorkDay(d: Date) {
  return WORK_DAYS.includes(d.getDay());
}

export function dateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatNL(d: Date) {
  return d.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
