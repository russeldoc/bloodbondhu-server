import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ObjectId } from "mongodb";

import { call, register, startTestServer } from "./helpers.js";

type Account = Awaited<ReturnType<typeof register>>;

let app: Awaited<ReturnType<typeof startTestServer>>;
let donor: Account, other: Account, admin: Account, helper: Account;
let stripe: any;
const sessions = new Map<string, any>();
const realFetch = globalThis.fetch;
let geminiStatus = 200;
let geminiRequest: any;

before(async () => {
    app = await startTestServer();
    donor = await register("payer");
    other = await register("stranger");
    admin = await register("boss");
    helper = await register("helper");
    await app.db
        .collection("user")
        .updateOne({ _id: new ObjectId(helper.id) }, { $set: { role: "volunteer" } });
    await app.db
        .collection("user")
        .updateOne({ _id: new ObjectId(admin.id) }, { $set: { role: "admin" } });

    // Stripe's network calls are faked; signature checking is the real code.
    stripe = (await import("../src/modules/funding/funding.service.js")).getStripe();
    stripe.checkout.sessions.create = async (input: any) => {
        const id = `cs_test_${sessions.size + 1}`;
        sessions.set(id, {
            id,
            url: `https://checkout.stripe.test/${id}`,
            metadata: input.metadata,
            payment_status: "unpaid",
            amount_total: input.line_items[0].price_data.unit_amount,
            currency: input.line_items[0].price_data.currency,
        });
        return sessions.get(id);
    };
    stripe.checkout.sessions.retrieve = async (id: string) => sessions.get(id);

    globalThis.fetch = async (input, init) => {
        if (!String(input).startsWith("https://generativelanguage.googleapis.com")) {
            return realFetch(input, init);
        }

        geminiRequest = JSON.parse(String(init?.body));
        return new Response(
            JSON.stringify({
                candidates: [{ content: { parts: [{ text: "Drink water first." }] } }],
            }),
            { status: geminiStatus },
        );
    };
});

after(async () => {
    globalThis.fetch = realFetch;
    await app.close();
});

function webhook(session: unknown, secret = "whsec_test_secret") {
    const payload = JSON.stringify({
        id: "evt_1",
        object: "event",
        type: "checkout.session.completed",
        data: { object: session },
    });

    return call("POST", "/api/payments/webhook", {
        body: payload,
        headers: {
            "stripe-signature": stripe.webhooks.generateTestHeaderString({ payload, secret }),
        },
    });
}

const fundingCount = () => app.db.collection("funding").countDocuments();

describe("funding", () => {
    let sessionId: string;

    it("creates a checkout session without recording funding", async () => {
        const low = await call("POST", "/api/payments/checkout-session", {
            token: donor.token,
            body: { amount: 1 },
        });
        assert.equal(low.status, 400);

        const res = await call("POST", "/api/payments/checkout-session", {
            token: donor.token,
            body: { amount: 500 },
        });
        assert.equal(res.status, 201);
        sessionId = res.body.checkout.sessionId;
        assert.equal(await fundingCount(), 0);
    });

    it("records nothing for unpaid sessions or bad signatures", async () => {
        const confirm = await call("GET", `/api/payments/checkout-session/${sessionId}`, {
            token: donor.token,
        });
        assert.equal(confirm.body.payment.paid, false);

        const paid = { ...sessions.get(sessionId), payment_status: "paid" };
        assert.equal((await webhook(paid, "whsec_wrong")).status, 400);
        assert.equal(await fundingCount(), 0);
    });

    it("records a paid session exactly once", async () => {
        sessions.get(sessionId).payment_status = "paid";
        const results = await Promise.all([
            webhook(sessions.get(sessionId)),
            webhook(sessions.get(sessionId)),
            call("GET", `/api/payments/checkout-session/${sessionId}`, { token: donor.token }),
        ]);
        assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
        assert.equal(await fundingCount(), 1);

        const foreign = await call("GET", `/api/payments/checkout-session/${sessionId}`, {
            token: other.token,
        });
        assert.equal(foreign.status, 404);

        // The payer sees their own contribution and total.
        const own = await call("GET", "/api/fundings", { token: donor.token });
        assert.equal(own.body.scope, "own");
        assert.equal(own.body.totalAmount, 500);
        assert.equal(own.body.fundings[0].contributorName, "payer");

        // Another donor sees nothing of it.
        const stranger = await call("GET", "/api/fundings", { token: other.token });
        assert.equal(stranger.body.totalAmount, 0);
        assert.equal(stranger.body.fundings.length, 0);

        // Admins and volunteers see everything.
        for (const staff of [admin, helper]) {
            const all = await call("GET", "/api/fundings", { token: staff.token });
            assert.equal(all.body.scope, "all");
            assert.equal(all.body.totalAmount, 500);
            assert.equal(all.body.fundings.length, 1);
        }
        assert.equal((await call("GET", "/api/fundings")).status, 401);
    });
});

describe("dashboard", () => {
    it("reports totals and chart data to staff only", async () => {
        assert.equal((await call("GET", "/api/dashboard/stats", { token: donor.token })).status, 403);

        await app.db.collection("donationRequest").insertMany([
            { donationStatus: "pending", createdAt: new Date() },
            { donationStatus: "done", createdAt: new Date() },
        ]);
        const { body } = await call("GET", "/api/dashboard/stats", { token: admin.token });
        assert.equal(body.stats.totalUsers, 4);
        assert.equal(body.stats.totalDonors, 2);
        assert.equal(body.stats.totalDonationRequests, 2);
        assert.equal(body.stats.requestsByStatus.done, 1);
        assert.equal(body.stats.totalFunding, 500);

        for (const period of ["daily", "weekly", "monthly"]) {
            const chart = await call("GET", `/api/dashboard/request-chart?period=${period}`, {
                token: admin.token,
            });
            assert.equal(chart.status, 200);
            assert.equal(chart.body.data[0].count, 2);
        }
    });
});

describe("chatbot", () => {
    const ask = (body: unknown) => call("POST", "/api/chatbot", { body });

    it("replies with a disclaimer and sends the safety instructions", async () => {
        const res = await ask({
            message: "How do I prepare?",
            history: [{ role: "assistant", text: "Hello" }],
        });
        assert.equal(res.body.reply, "Drink water first.");
        assert.match(res.body.disclaimer, /not medical advice/);
        assert.match(geminiRequest.systemInstruction.parts[0].text, /only questions about blood donation/);
        assert.equal(geminiRequest.contents[0].role, "model");
    });

    it("validates input and maps provider errors", async () => {
        assert.equal((await ask({ message: "" })).status, 400);
        geminiStatus = 429;
        assert.equal((await ask({ message: "Hi" })).status, 429);
        geminiStatus = 500;
        assert.equal((await ask({ message: "Hi" })).status, 502);
        geminiStatus = 200;
    });

    it("retries when Gemini is overloaded", async () => {
        let calls = 0;
        const original = globalThis.fetch;
        globalThis.fetch = async (input, init) => {
            if (!String(input).startsWith("https://generativelanguage.googleapis.com")) {
                return original(input, init);
            }
            calls += 1;
            return calls < 3
                ? new Response("{}", { status: 503 })
                : new Response(
                      JSON.stringify({ candidates: [{ content: { parts: [{ text: "Recovered." }] } }] }),
                  );
        };

        const res = await ask({ message: "Hi" });
        assert.equal(res.body.reply, "Recovered.");
        assert.equal(calls, 3);

        calls = -10; // never recovers
        const down = await ask({ message: "Hi" });
        assert.equal(down.status, 503);
        globalThis.fetch = original;
    });

    it("limits how often it can be called", async () => {
        const statuses = [];
        for (let i = 0; i < 12; i += 1) statuses.push((await ask({ message: "Hi" })).status);
        assert.ok(statuses.includes(429));
    });
});
