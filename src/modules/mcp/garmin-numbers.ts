import { featureOn } from "@/core/features";
import type { Caller } from "./tool";

/**
 * Whether this call may read the numbers of the rider's rides from Garmin
 * (docs/adr/0121): the installation offers it (`GARMIN_MCP=on`, once
 * Garmin has confirmed it in writing) and the rider has turned it on for
 * this connection. Otherwise a ride from Garmin keeps only the rider's own
 * part, as ADR 0118 says.
 */
export function seesGarminNumbers(caller: Pick<Caller, "permissions">): boolean {
  return featureOn("garminMcp") && caller.permissions.includes("read_garmin_numbers");
}
