export type PlannedMode = "remote" | "in-person";

export type PlannedIntake = {
  practiceArea: string;
  brief: string;
};

export type PlannedAppointment = {
  preferredDate: string;
  mode: PlannedMode;
};
