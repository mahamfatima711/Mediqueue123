// Shared status maps driving badges, filters, and dashboard copy.
export const APPOINTMENT_STATUS = {
  scheduled: { label: "Scheduled", tone: "amber" },
  completed: { label: "Completed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "gray" },
  no_show: { label: "No-show", tone: "red" },
};

export const QUEUE_STATUS = {
  waiting: { label: "Waiting", tone: "amber" },
  called: { label: "Called", tone: "blue" },
  in_consultation: { label: "In Consultation", tone: "purple" },
  completed: { label: "Completed", tone: "green" },
  no_show: { label: "No-show", tone: "red" },
};

export const PRIORITY_LEVELS = {
  normal: { label: "Normal", tone: "gray" },
  urgent: { label: "Urgent", tone: "amber" },
  emergency: { label: "Emergency", tone: "red" },
};

export const REFERRAL_STATUS = {
  open: { label: "Open", tone: "amber" },
  accepted: { label: "Accepted", tone: "blue" },
  completed: { label: "Completed", tone: "green" },
  declined: { label: "Declined", tone: "gray" },
};

export const GENDERS = ["male", "female", "other"];
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const roleDashboard = (role) => {
  if (role === "admin") return "/admin/dashboard";
  if (role === "doctor") return "/doctor/dashboard";
  if (role === "receptionist") return "/reception/dashboard";
  return "/patient/dashboard";
};
