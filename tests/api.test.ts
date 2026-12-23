import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ObjectId } from "mongodb";

import { call, ORIGIN, register, registration, startTestServer } from "./helpers.js";

type Account = Awaited<ReturnType<typeof register>>;

let app: Awaited<ReturnType<typeof startTestServer>>;
let owner: Account, donor: Account, other: Account, admin: Account, volunteer: Account;

const tomorrow = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
const requestBody = {
    recipientName: "Rahim Uddin",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Savar",
    hospitalName: "Savar Hospital",
    fullAddress: "12 Hospital Road",
    bloodGroup: "A+",
    donationDate: tomorrow,
    donationTime: "10:30",
    requestMessage: "Blood needed for surgery.",
};

const setUser = (account: Account, fields: Record<string, unknown>) =>
    app.db.collection("user").updateOne({ _id: new ObjectId(account.id) }, { $set: fields });
const getUser = async (account: Account) =>
    (await app.db.collection("user").findOne({ _id: new ObjectId(account.id) }))!;

async function newRequest(account: Account = owner): Promise<string> {
    const res = await call("POST", "/api/donation-requests", {
        token: account.token,
        body: requestBody,
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body.donationRequest.id;
}

const accept = (id: string, account: Account) =>
    call("PATCH", `/api/donation-requests/${id}/accept`, { token: account.token });
const setStatus = (id: string, account: Account, status: string) =>
    call("PATCH", `/api/donation-requests/${id}/status`, {
        token: account.token,
        body: { status },
    });
/** Clears the one-at-a-time reservation and cooldown between scenarios. */
const resetDonors = () =>
    app.db
        .collection("user")
        .updateMany({}, { $unset: { activeDonationRequestId: "", lastDonationAt: "" } });

before(async () => {
    app = await startTestServer();
    owner = await register("owner");
    donor = await register("donor", { donorSearchVisible: true });
    other = await register("other");
    admin = await register("admin");
    volunteer = await register("volunteer");
    await setUser(admin, { role: "admin" });
    await setUser(volunteer, { role: "volunteer" });
});

after(() => app.close());

describe("registration and authentication", () => {
    it("gives new accounts the donor role and active status", async () => {
        const res = await call("GET", "/api/users/me", { token: owner.token });
        assert.equal(res.body.user.role, "donor");
        assert.equal(res.body.user.status, "active");
        assert.equal(res.body.user.avatar, "https://example.com/avatar.png");
    });

    it("rejects invalid or privileged registration data", async () => {
        const bad = [
            { bloodGroup: "XYZ" },
            { upazila: "Nowhere" },
            { image: undefined },
            { image: "javascript:alert(1)" },
        ];

        for (const [index, extra] of bad.entries()) {
            const res = await call("POST", "/api/auth/sign-up/email", {
                body: registration(`bad${index}`, extra),
            });
            assert.ok(res.status >= 400, `${JSON.stringify(extra)} was accepted`);
        }

        assert.equal(await app.db.collection("user").countDocuments({ email: /^bad/ }), 0);
    });

    it("ignores role, status and permission sent at registration", async () => {
        const user = await register("sneaky", {
            role: "admin",
            status: "blocked",
            canCreateDonationRequests: false,
        });
        const stored = await getUser(user);
        assert.equal(stored.role, "donor");
        assert.equal(stored.status, "active");
        assert.equal(stored.canCreateDonationRequests, true);
    });

    it("normalizes location spelling", async () => {
        const user = await register("casing", { district: "dhaka", upazila: "SAVAR" });
        const stored = await getUser(user);
        assert.equal(stored.district, "Dhaka");
        assert.equal(stored.upazila, "Savar");
    });

    it("disables Better Auth's unvalidated profile update", async () => {
        const res = await call("POST", "/api/auth/update-user", {
            cookie: owner.cookie,
            body: { bloodGroup: "ZZ" },
        });
        assert.equal(res.status, 404);
        assert.equal((await getUser(owner)).bloodGroup, "A+");
    });

    it("rejects untrusted origins and allows the frontend origin", async () => {
        const res = await call("POST", "/api/auth/sign-up/email", {
            body: registration("evil"),
            headers: { origin: "https://evil.example" },
        });
        assert.equal(res.status, 403);
        const ok = await call("GET", "/api/health", { headers: { origin: ORIGIN } });
        assert.equal(ok.headers.get("access-control-allow-origin"), ORIGIN);
    });

    it("rejects missing, malformed, tampered and expired tokens", async () => {
        const past = Math.floor(Date.now() / 1000) - 3600;
        const expired = await (app.auth.api as any).signJWT({
            body: {
                payload: { sub: owner.id, iat: past - 60, exp: past },
            },
        });
        const [header, payload, signature] = owner.token.split(".");
        const tampered = `${header}.${payload}.${signature.startsWith("A") ? "B" : "A"}${signature.slice(1)}`;

        for (const token of [undefined, "garbage", tampered, expired.token]) {
            const res = await call("GET", "/api/users/me", { token });
            assert.equal(res.status, 401);
        }
    });

    it("lets a blocked user read their profile but nothing else", async () => {
        await setUser(other, { status: "blocked" });
        const me = await call("GET", "/api/users/me", { token: other.token });
        assert.equal(me.status, 200);
        assert.equal(me.body.user.status, "blocked");

        const create = await call("POST", "/api/donation-requests", {
            token: other.token,
            body: requestBody,
        });
        assert.equal(create.status, 403);
        await setUser(other, { status: "active" });
    });
});

describe("profiles, admin and donor search", () => {
    it("validates profile updates", async () => {
        const patch = (body: unknown) =>
            call("PATCH", "/api/users/me", { token: owner.token, body });

        assert.equal((await patch({ email: "new@example.com" })).status, 400);
        assert.equal((await patch({ role: "admin" })).status, 400);
        assert.equal((await patch({ upazila: "Nowhere" })).status, 400);

        const ok = await patch({ upazila: "dhamrai", avatar: "https://example.com/new.png" });
        assert.equal(ok.body.user.upazila, "Dhamrai");
        assert.equal(ok.body.user.avatar, "https://example.com/new.png");
    });

    it("limits user management to admins", async () => {
        for (const account of [owner, volunteer]) {
            const res = await call("GET", "/api/users", { token: account.token });
            assert.equal(res.status, 403);
        }

        const list = await call("GET", "/api/users?limit=50", { token: admin.token });
        assert.ok(list.body.users.every((u: any) => "avatar" in u && !("password" in u)));

        const selfBlock = await call("PATCH", `/api/users/${admin.id}/status`, {
            token: admin.token,
            body: { status: "blocked" },
        });
        assert.equal(selfBlock.status, 400);

        const block = await call("PATCH", `/api/users/${other.id}/status`, {
            token: admin.token,
            body: { status: "blocked" },
        });
        assert.equal(block.body.user.status, "blocked");
        await setUser(other, { status: "active" });
    });

    it("returns only visible, eligible donors with public fields", async () => {
        const url = "/api/users/search?bloodGroup=A%2B&district=dhaka&upazila=savar";
        const found = await call("GET", url);
        assert.deepEqual(found.body.donors, [
            { name: "donor", bloodGroup: "A+", district: "Dhaka", upazila: "Savar" },
        ]);

        await setUser(donor, { lastDonationAt: new Date() });
        assert.equal((await call("GET", url)).body.donors.length, 0);
        await resetDonors();

        await call("PATCH", "/api/users/me", {
            token: donor.token,
            body: { donorSearchVisible: false },
        });
        assert.equal((await call("GET", url)).body.donors.length, 0);
        await setUser(donor, { donorSearchVisible: true });

        assert.equal((await call("GET", "/api/users/search")).status, 400);
    });

    it("includes opted-in volunteers in donor search", async () => {
        const patch = await call("PATCH", "/api/users/me", {
            token: volunteer.token,
            body: { donorSearchVisible: true },
        });
        assert.equal(patch.status, 200);
        await setUser(volunteer, { bloodGroup: "A+", district: "Dhaka", upazila: "Savar" });

        const url = "/api/users/search?bloodGroup=A%2B&district=Dhaka&upazila=Savar";
        const names = (await call("GET", url)).body.donors.map((d: any) => d.name);
        assert.ok(names.includes("volunteer"));
        await setUser(volunteer, { donorSearchVisible: false });
    });

    it("serves location reference data", async () => {
        const districts = await call("GET", "/api/locations/districts");
        assert.equal(districts.body.districts.length, 64);
        const areas = await call("GET", "/api/locations/districts/dhaka/upazilas");
        assert.ok(areas.body.upazilas.some((u: any) => u.name === "Dhaka North City Corporation"));
    });
});

describe("donation requests", () => {
    it("derives identity and status on the server", async () => {
        const spoofed = await call("POST", "/api/donation-requests", {
            token: owner.token,
            body: { ...requestBody, donationStatus: "done" },
        });
        assert.equal(spoofed.status, 400);

        const past = await call("POST", "/api/donation-requests", {
            token: owner.token,
            body: { ...requestBody, donationDate: "2020-01-01" },
        });
        assert.equal(past.status, 400);

        const id = await newRequest();
        const res = await call("GET", `/api/donation-requests/${id}`, { token: owner.token });
        const request = res.body.donationRequest;
        assert.equal(request.requesterEmail, "owner@example.com");
        assert.equal(request.donationStatus, "pending");
        assert.equal(request.donationDate, tomorrow);
    });

    it("enforces who can create", async () => {
        const post = (account: Account) =>
            call("POST", "/api/donation-requests", { token: account.token, body: requestBody });

        assert.equal((await post(volunteer)).status, 201);
        assert.equal((await post(admin)).status, 201);
        await setUser(other, { canCreateDonationRequests: false });
        assert.equal((await post(other)).status, 403);
        await setUser(other, { canCreateDonationRequests: true });
    });

    it("scopes the listings", async () => {
        const open = await call("GET", "/api/donation-requests/public?status=done");
        assert.equal(open.status, 200);
        assert.ok(open.body.donationRequests.length > 0);
        assert.ok(open.body.donationRequests.every((r: any) => !r.requesterEmail && !r.contactNumber));

        const mine = await call("GET", "/api/donation-requests/my", { token: other.token });
        assert.equal(mine.body.donationRequests.length, 0);
        const all = await call("GET", "/api/donation-requests", { token: owner.token });
        assert.equal(all.status, 403);
        const staff = await call("GET", "/api/donation-requests?status=pending", {
            token: volunteer.token,
        });
        assert.equal(staff.status, 200);
    });

    it("accepts, shows donor details, and completes", async () => {
        const id = await newRequest();
        assert.equal((await accept(id, owner)).status, 403);

        const accepted = await accept(id, donor);
        assert.equal(accepted.body.donationRequest.donationStatus, "inprogress");
        assert.equal(accepted.body.donationRequest.donorEmail, "donor@example.com");

        const outsider = await call("GET", `/api/donation-requests/${id}`, { token: other.token });
        assert.equal(outsider.body.donationRequest.donorEmail, null);
        assert.equal((await setStatus(id, other, "done")).status, 403);

        const done = await setStatus(id, owner, "done");
        assert.equal(done.body.donationRequest.donationStatus, "done");
        const stored = await getUser(donor);
        assert.equal(stored.activeDonationRequestId, undefined);
        assert.ok(stored.lastDonationAt instanceof Date);
        assert.equal((await setStatus(id, admin, "canceled")).status, 409);
        assert.equal((await accept(await newRequest(), donor)).status, 403);
        await resetDonors();
    });

    it("keeps a donation record that survives deleting the request", async () => {
        const records = async (account: Account) =>
            (await call("GET", "/api/users/me/donations", { token: account.token })).body;
        const before = (await records(donor)).summary.totalDonations;

        const id = await newRequest();
        await accept(id, donor);
        assert.equal((await setStatus(id, owner, "done")).status, 200);
        // Completing again must not create a second record.
        await setStatus(id, owner, "done");

        const after = await records(donor);
        assert.equal(after.summary.totalDonations, before + 1);
        assert.equal(after.summary.eligibleNow, false);
        assert.ok(after.summary.nextEligibleAt > after.summary.lastDonationAt);
        assert.equal(after.donations[0].recipientName, "Rahim Uddin");
        assert.equal(after.donations[0].requestId, id);
        assert.equal("donorId" in after.donations[0], false);

        await call("DELETE", `/api/donation-requests/${id}`, { token: owner.token });
        assert.equal((await records(donor)).summary.totalDonations, before + 1);
        assert.equal((await records(other)).summary.totalDonations, 0);
        await resetDonors();
    });

    it("limits other people's donation records to admins", async () => {
        const path = `/api/users/${donor.id}/donations`;

        assert.equal((await call("GET", path, { token: admin.token })).status, 200);
        assert.equal((await call("GET", path, { token: volunteer.token })).status, 403);
        assert.equal((await call("GET", path, { token: other.token })).status, 403);
        assert.equal((await call("GET", path)).status, 401);
        assert.equal((await call("GET", "/api/users/bad/donations", { token: admin.token })).status, 400);
        const missing = `/api/users/${new ObjectId()}/donations`;
        assert.equal((await call("GET", missing, { token: admin.token })).status, 404);
    });

    it("lets volunteers and admins request and donate like anyone else", async () => {
        const id = await newRequest(volunteer);
        const path = `/api/donation-requests/${id}`;

        // They manage their own requests, but not other people's.
        assert.equal((await call("PATCH", path, { token: volunteer.token, body: { hospitalName: "Mine" } })).status, 200);
        assert.equal((await call("PATCH", path, { token: other.token, body: { hospitalName: "Nope" } })).status, 403);
        const others = await newRequest(owner);
        const edit = await call("PATCH", `/api/donation-requests/${others}`, {
            token: volunteer.token,
            body: { hospitalName: "Nope" },
        });
        assert.equal(edit.status, 403);
        assert.equal((await call("DELETE", `/api/donation-requests/${others}`, { token: volunteer.token })).status, 403);

        // They can accept and complete a donation, which creates a record.
        for (const giver of [admin, volunteer]) {
            const request = await newRequest(owner);
            assert.equal((await accept(request, giver)).status, 200);
            assert.equal((await setStatus(request, owner, "done")).status, 200);
            const mine = await call("GET", "/api/users/me/donations", { token: giver.token });
            assert.ok(mine.body.summary.totalDonations >= 1);
        }
        assert.equal((await accept(id, volunteer)).status, 403); // still not your own request
        assert.equal((await call("DELETE", path, { token: volunteer.token })).status, 200);
        await resetDonors();
    });

    it("lets volunteers change status only", async () => {
        const id = await newRequest();
        const path = `/api/donation-requests/${id}`;

        const edit = await call("PATCH", path, {
            token: volunteer.token,
            body: { hospitalName: "Elsewhere" },
        });
        assert.equal(edit.status, 403);
        assert.equal((await call("DELETE", path, { token: volunteer.token })).status, 403);
        assert.equal((await setStatus(id, volunteer, "done")).status, 409);

        await accept(id, donor);
        assert.equal((await setStatus(id, volunteer, "canceled")).status, 200);
        assert.equal((await getUser(donor)).activeDonationRequestId, undefined);
    });

    it("lets one donor win when two accept at once", async () => {
        for (let round = 0; round < 5; round += 1) {
            const id = await newRequest();
            const results = await Promise.all([accept(id, donor), accept(id, other)]);
            assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
            const reserved = await app.db
                .collection("user")
                .countDocuments({ activeDonationRequestId: new ObjectId(id) });
            assert.equal(reserved, 1);
            await resetDonors();
        }
    });

    it("only lets a donor accept requests for their own blood group", async () => {
        const create = await call("POST", "/api/donation-requests", {
            token: owner.token,
            body: { ...requestBody, bloodGroup: "B-" },
        });
        const id = create.body.donationRequest.id;

        // Anyone may ask for any group, but donor is A+.
        const refused = await accept(id, donor);
        assert.equal(refused.status, 403);
        assert.match(refused.body.message, /B-/);
        assert.equal((await getUser(donor)).activeDonationRequestId, undefined);

        const still = await call("GET", `/api/donation-requests/${id}`, { token: owner.token });
        assert.equal(still.body.donationRequest.donationStatus, "pending");

        await setUser(donor, { bloodGroup: "B-" });
        assert.equal((await accept(id, donor)).status, 200);
        await setUser(donor, { bloodGroup: "A+" });
        await resetDonors();
    });

    it("stops one donor holding two requests at once", async () => {
        const ids = [await newRequest(), await newRequest()];
        const results = await Promise.all(ids.map((id) => accept(id, donor)));
        assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
        const inProgress = await app.db.collection("donationRequest").countDocuments({
            _id: { $in: ids.map((id) => new ObjectId(id)) },
            donationStatus: "inprogress",
        });
        assert.equal(inProgress, 1);
        await resetDonors();
    });

    it("edits and deletes with ownership checks", async () => {
        const id = await newRequest();
        const path = `/api/donation-requests/${id}`;
        const patch = (account: Account, body: unknown) =>
            call("PATCH", path, { token: account.token, body });

        assert.equal((await patch(other, { hospitalName: "Nope" })).status, 403);
        assert.equal((await patch(owner, { hospitalName: "New Hospital" })).status, 200);
        await accept(id, donor);
        assert.equal((await patch(owner, { bloodGroup: "B+" })).status, 409);
        assert.equal((await patch(admin, { requestMessage: "Updated." })).status, 200);

        assert.equal((await call("DELETE", path, { token: other.token })).status, 403);
        assert.equal((await call("DELETE", path, { token: owner.token })).status, 200);
        assert.equal((await getUser(donor)).activeDonationRequestId, undefined);
        assert.equal((await call("GET", path, { token: owner.token })).status, 404);
        await resetDonors();
    });
});
