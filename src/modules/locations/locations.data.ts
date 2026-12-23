// Source: https://github.com/nuhil/bangladesh-geocode (MIT, see src/data/bd-locations.LICENSE)
import locations from "../../data/bd-locations.json" with { type: "json" };

export const districts = locations;

const key = (value: string): string => value.trim().toLowerCase();

const byDistrict = new Map(
    locations.map((district) => [
        key(district.name),
        {
            name: district.name,
            upazilas: new Map(district.upazilas.map((u) => [key(u.name), u.name])),
        },
    ]),
);

export function findDistrict(name: string) {
    return locations.find((district) => key(district.name) === key(name)) ?? null;
}

/** Returns the canonical spelling of a district/upazila pair, or null if invalid. */
export function resolveLocation(
    district: string,
    upazila: string,
): { district: string; upazila: string } | null {
    const match = byDistrict.get(key(district));
    const upazilaName = match?.upazilas.get(key(upazila));

    return match && upazilaName
        ? { district: match.name, upazila: upazilaName }
        : null;
}
