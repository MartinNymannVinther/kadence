# ADR 0121: Garmin's numbers to your own AI, behind a flag and the rider's own switch

Status: accepted · Date: 2026-11-29 · Amends ADR 0118 (your own AI talks to Kadence) · Builds on 0120 (switches the person sets)

## Context

ADR 0118 keeps the numbers of a rider's rides from Garmin from the
assistant the rider connects: an installation may send them only with
Garmin's approval in writing. The code to send them, where an
installation has that approval and the rider wants it, can wait ready
and switched off.

## Decision

- **Built now, off.** `GARMIN_MCP` (default `off`) decides whether the
  installation offers it. An installation turns it on only once it holds
  Garmin's approval in writing for its own key.
- **The rider's own switch.** Where it is offered, "Tallene fra dine ture
  fra Garmin" is a read switch of its own (`read_garmin_numbers`), off for
  every connection, new or old, until the rider turns it on. Beside it the
  rider reads that the numbers go to the assistant's maker, with "Garmin"
  and the device beside each ride, and that data from Garmin must not be
  used to train an AI.
- **Told with Garmin's name.** With both on, a ride from Garmin is told
  in full — time, distance, load, rpe — with `attribution: "Garmin
[device]"`, in `list_my_rides`, `get_today`, `get_my_week` and
  `get_session`, and `get_my_form` answers for a rider who has rides from
  Garmin. Without, the rider's own part only, as ADR 0118 amended says.
- **Only the rider's own, and only to the rider's own assistant**, as
  ADR 0118 and 0120 already hold: a coach's or a parent's assistant sees
  no rider's rides at all.

## Consequences

- Nothing changes until `GARMIN_MCP=on`; the code and the switch wait.
- Turning it on is a promise to Garmin as much as a setting; the
  approval belongs with the installation's own papers, not in this
  repository.
- Garmin's brand guidelines ask that downstream systems keep the
  attribution; Kadence sends it with every ride, and cannot make an
  assistant show it.
