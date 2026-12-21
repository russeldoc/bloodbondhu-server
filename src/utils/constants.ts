export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const USER_ROLES = ["donor", "volunteer", "admin"] as const;
export const USER_STATUSES = ["active", "blocked"] as const;
export const DONATION_STATUSES = ["pending", "inprogress", "done", "canceled"] as const;
export const TIME_ZONE = "Asia/Dhaka";

export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = (typeof USER_STATUSES)[number];
export type DonationStatus = (typeof DONATION_STATUSES)[number];
