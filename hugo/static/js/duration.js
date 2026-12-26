const minutes = (value) => {
  const text = String(value ?? "").trim();
  const minutesOnly = text.match(/^(\d+)\s*min$/i);
  if (minutesOnly) return Number(minutesOnly[1]);
  const hours = text.match(/^(\d+)\s*h(?:\s*(\d{1,2})\s*(?:min)?)?$/i);
  if (!hours || Number(hours[2]) >= 60) return null;
  return Number(hours[1]) * 60 + Number(hours[2] ?? 0);
};

const totalMinutes = ({ time, prepTime, cookTime }) => {
  // An explicit total accounts for resting time and overlapping steps.
  if (time != null && time !== "") return minutes(time);
  const prep = minutes(prepTime);
  const cook = minutes(cookTime);
  return prep == null || cook == null ? null : prep + cook;
};

export const matchesDuration = (metadata, duration) => {
  if (!["under20", "20to40", "over40"].includes(duration)) return true;
  const total = totalMinutes(metadata ?? {});
  if (total == null) return false;
  if (duration === "under20") return total < 20;
  if (duration === "20to40") return total >= 20 && total <= 40;
  return total > 40;
};
