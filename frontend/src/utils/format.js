export const fullName = (user, fallback = "Unknown") =>
  user?.name ? `Dr. ${user.name}` : fallback;

export const patientName = (patient) =>
  patient?.user?.name || `Patient #${patient?.id ?? "?"}`;

export const money = (value) => {
  const n = Number(value || 0);
  return n > 0 ? `$${n.toFixed(2)}` : "—";
};

export const percent = (value) => {
  const n = Number(value || 0);
  return `${Math.round(n * 10) / 10}%`;
};

export const stars = (rating) => {
  const n = Math.round(Number(rating?.average ?? 0));
  return rating?.count ? `${"★".repeat(n)}${"☆".repeat(5 - n)} (${rating.average})` : "No ratings yet";
};

export const errorMessage = (error, fallback = "Something went wrong.") => {
  const data = error?.response?.data;
  if (data?.errors?.length) return data.errors[0].msg || fallback;
  return data?.message || fallback;
};
