import { TIME_ZONE } from "./constants.js";

/** Today's calendar date in Bangladesh as YYYY-MM-DD. */
export function todayInDhaka(now = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

export function addCalendarMonths(date: Date, months: number): Date {
    const result = new Date(date);
    const day = result.getUTCDate();

    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + months);

    const lastDay = new Date(
        Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
    ).getUTCDate();

    result.setUTCDate(Math.min(day, lastDay));
    return result;
}

/** Months a donor must wait after a completed donation. */
export const DONATION_COOLDOWN_MONTHS = 3;
