import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
type Customer = { id: string; deleted?: boolean; email?: string; name?: string; metadata?: { user_id: string } };
const customers = new Map<string, Customer>();
const replay = new Map<string, Customer>();
let indexed: string[] = [];
let created = 0;

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t) } }));
vi.mock("@/lib/stripe", () => ({
  stripe: {
    customers: {
      retrieve: async (id: string) => {
        const c = customers.get(id);
        if (!c) throw Object.assign(new Error(`No such customer: ${id}`), { code: "resource_missing" });
        return c;
      },
      // Comme chez Stripe : la recherche a du retard sur les suppressions et les créations.
      search: async () => ({ data: indexed.map((id) => ({ id })) }),
      update: async () => ({}),
      // Idempotence : la même clé rejoue la première réponse, même si le client a été supprimé depuis.
      create: async (params: Omit<Customer, "id">, opts: { idempotencyKey: string }) => {
        const known = replay.get(opts.idempotencyKey);
        if (known) return { ...known, deleted: undefined };
        const c = { id: `cus_${++created}`, ...params };
        customers.set(c.id, c);
        replay.set(opts.idempotencyKey, c);
        return { ...c };
      },
    },
  },
}));

const account = { authId: "auth-1", email: "paul@example.com", name: "Paul" };
const get = async () => (await import("@/lib/stripeCustomer")).getOrCreateStripeCustomer(account);
const remove = (id: string) => { customers.get(id)!.deleted = true; };
const saveRow = (id: string) => { db.tables.subscriptions = [{ user_id: "auth-1", stripe_customer_id: id }]; };

beforeEach(() => {
  db.tables = {};
  customers.clear(); replay.clear(); indexed = []; created = 0;
});

describe("client Stripe supprimé", () => {
  it("double clic : un seul client", async () => {
    const [a, b] = await Promise.all([get(), get()]);
    expect(a).toBe(b);
    expect(created).toBe(1);
  });

  it("noté sur la ligne : un nouveau client, un seul même en double clic", async () => {
    const first = await get();
    saveRow(first); remove(first);
    const [a, b] = await Promise.all([get(), get()]);
    expect(a).not.toBe(first);
    expect(a).toBe(b);
    expect(created).toBe(2);
  });

  it("encore rendu par la recherche : il n'est pas repris", async () => {
    const first = await get();
    indexed = [first]; remove(first);
    expect(await get()).not.toBe(first);
  });

  it("rejoué par la clé d'idempotence, sans aucune trace : une autre clé", async () => {
    const first = await get();
    remove(first);
    const second = await get();
    expect(second).not.toBe(first);
    expect(customers.get(second)!.deleted).toBeUndefined();
    expect(await get()).toBe(second);
  });
});
