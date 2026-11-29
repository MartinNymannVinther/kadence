import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Pool } from "pg";
import type { OrgContext } from "@/core/db/tenant";
import { DEFAULT_PERMISSIONS, type Permission } from "@/modules/mcp/permissions";
import { serverFor } from "@/modules/mcp/server";
import { adminPool } from "../helpers/db";
import { insertSql, seedPerson } from "../helpers/rows";

/**
 * The numbers of a rider's rides from Garmin over MCP (docs/adr/0121):
 * told in full, with "Garmin [device]", only where the installation offers
 * it (GARMIN_MCP) and the rider turned it on for the connection; otherwise
 * the rider's own part only, as before. Off by default on both counts.
 */

const on = vi.hoisted(() => new Set<string>());
vi.mock("@/core/features", async (importOriginal) =>
  (await import("../helpers/features")).featuresWith(await importOriginal(), on),
);

const ORG = "org_mcp_garmin";
const IDA: OrgContext = { orgId: ORG, userId: "user_mg_ida", channel: "mcp" };
const TODAY = "2026-11-29";
let admin: Pool;

async function seed(table: string, values: Record<string, unknown>) {
  const q = insertSql(table, values);
  await admin.query(q.text, q.values);
}

const rides = async (permissions: readonly Permission[]) => {
  const answer = await serverFor(
    { ctx: IDA, riderId: "mg_ida", today: TODAY, connectionId: null, permissions },
    ["kadence:read"],
  ).call("list_my_rides", { from: "2026-11-27", to: TODAY });
  if (answer.kind !== "data") throw new Error(JSON.stringify(answer));
  return (answer.data as { rides: Record<string, unknown>[] }).rides;
};

beforeAll(async () => {
  admin = adminPool();
  await seedPerson(admin, ORG, IDA.userId, "owner");
  await seed("riders", {
    id: "mg_ida",
    org_id: ORG,
    user_id: IDA.userId,
    name: "Ida",
    birth_year: 2008,
  });
  await seed("activities", {
    id: "mg_ride",
    org_id: ORG,
    rider_id: "mg_ida",
    started_at: "2026-11-28T08:00:00Z",
    on_date: "2026-11-28",
    sport: "bike",
    moving_seconds: 5400,
    distance_m: 45200,
    source: "garmin",
    external_id: "g-1",
    device_name: "Edge 1030 Plus",
    rpe: 6,
  });
});

afterAll(async () => {
  await admin.end();
});

describe("a ride from Garmin over MCP", () => {
  const all: Permission[] = [...DEFAULT_PERMISSIONS, "read_garmin_numbers"];

  it("keeps only the rider's own part while the installation does not offer it", async () => {
    on.delete("garminMcp");
    const [ride] = await rides(all);
    expect(ride).toMatchObject({ fromGarmin: true, rpe: 6 });
    expect(ride).not.toHaveProperty("minutes");
  });

  it("keeps only the rider's own part when the rider has not turned it on", async () => {
    on.add("garminMcp");
    const [ride] = await rides(DEFAULT_PERMISSIONS);
    expect(ride).not.toHaveProperty("km");
  });

  it("is told in full, with Garmin and the device, when both say yes", async () => {
    on.add("garminMcp");
    const [ride] = await rides(all);
    expect(ride).toMatchObject({
      minutes: 90,
      km: 45.2,
      rpe: 6,
      attribution: "Garmin Edge 1030 Plus",
    });
  });

  it("is never turned on for a new connection", () => {
    expect(DEFAULT_PERMISSIONS).not.toContain("read_garmin_numbers");
  });
});
