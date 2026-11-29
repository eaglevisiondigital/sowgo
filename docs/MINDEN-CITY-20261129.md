# Minden city activation evidence

Production project `exdocjbmylgxssanymjk`, organization `sowgo`
(`d8c16880-d116-40d2-b851-522a0e510726`), campaign `minden_la_2026`
(`d26b8337-d215-42d3-ac3b-c771f7f07db7`), public slug `minden-2026`.
Use the [city setup runbook](OUTREACH-SETUP-RUNBOOK.md) for the management and access paths.

## Round 2

Production readback confirmed the host organization binding to Living Word
Church of Minden, canonical campaign revision 3, and registration settings
revision 2. The City's host organization has zero affiliations and zero staff
permissions, and the campaign has zero active assignments. The host's church
name comes from the [owner decision](https://github.com/eaglevisiondigital/championlife/pull/149#issuecomment-6991404083).

Attendee waiver `2402b492-ba03-48b2-ac34-ca45e6a9530e`, version 1, was published
with one audit record. Database equality checks confirmed the Huntsville
liability and media text after the approved local church/city and event date
substitutions. Media consent and initials remain required. Settings revision 2
stores the host, guardian and drawing instructions. A rollback-only anonymous
RPC check loaded that exact waiver, the Family Fun Day name and Victory Park
under the intended open settings. The live RPC still returns
`P0001 Registration unavailable`. The current public form uses the venue
name as the host and shows a different consent workflow for Minden, so public
intake stayed disabled.

The [hosted GET evidence](https://github.com/eaglevisiondigital/championlife/actions/runs/46269918706/job/141368290725)
showed `/register` → `/minden/attendee-info/`, `/go` → `/next-steps/`, and
`/minden/` returning HTTP 404. The route candidate is unpublished. Volunteer
intake is enabled, the live form returned HTTP 200, and the database shows
12 historical applications with 12 provider-accepted receipts. No new
volunteer application was recorded on November 29 in that check.

Missing staff input: the verified account identity and approved scope for the
Minden host pastor/coordinator.

## Initial staging

| Stored field | Before | After running `stage` on November 29, 2026 |
| --- | --- | --- |
| City, state, country, timezone | Minden, LA, US, America/Chicago | Minden, LA, US, America/Chicago |
| Campaign name | Minden, Louisiana — December 19, 2026 | Minden, Louisiana — December 19, 2026 |
| Status and revision | preparing, 1 | preparing, 2 |
| Venue | Empty | Victory Park, Park Highway, Minden, LA 71055 |
| Event and on-site registration | Empty | Noon–2:00 p.m. CST, December 19. On-site registration 11:00 a.m. CST |
| Volunteer settings | Enabled, revision 4, December 19 date | Enabled, revision 4, December 19 date |
| Public page | /minden-serve.html | /minden-serve.html |
| Campaign settings | Empty | Empty |
| Host organization, approval and closure time | Unset | Unset |
| Active assignments | 0 | 0 |
| Attendee settings | Absent | Revision 1, disabled, no opens/closes, waiver required, structured address and emergency phone required, no household limit or extra fields, empty prize choices |
| Published waiver | None | None |

The canonical campaign was created November 17 at 19:03:20 UTC.
The live database confirmed the staging result. The same read confirmed Huntsville
registration_open, campaign revision 3, enabled attendee settings revision 2, and
four active assignments. A rollback-only repeat of the stage returned Minden
campaign revision 2, settings revision 1 and one staging audit event.
The empty assignment manifest ran without grants in a rollback-only transaction.
The open action rejected the incomplete manifest before activation.
Four redirect assertions covered all six paths, idempotence, and rejection of
missing or duplicate rules. [Minden owner-confirmed event source](https://github.com/eaglevisiondigital/championlife/blob/codex/minden-complete-20261113/docs/MINDEN-FAMILY-FUN-DAY-RELEASE.md).

| Checklist item | Result | Evidence |
| --- | --- | --- |
| Configuration and canonical campaign binding | PASS | Production read after the scoped transaction confirmed the values above. |
| Public family submission, confirmation and relationship | FAIL | Attendee intake is disabled pending the host/waiver and frontend corrections. |
| Evergreen redirect visitor acceptance | FAIL | Router candidate exists at `codex/minden-activation-20261129`, commit `d37385b`. The family destination has not passed a visitor submission. |
| Volunteer visitor acceptance | FAIL | Production volunteer switch is enabled. Current browser and shell attempts were blocked by a tunnel error/403. |
| Active state and assignments | FAIL | Campaign is preparing. No approved Minden recipients were present in the campaign assignments. The local host pastor and local coordinator identities are still missing. Confirm the event’s outreach coordinator and registration/check-in operators before granting access. |
| Reciprocal city isolation | FAIL | This stage changed Minden only. A live Minden-only staff session and test relationship are needed for the reciprocal application check. |

The native handler is `/outreach-register.html?campaign=minden-2026`. Its
family header uses the venue name as the local church name. Victory Park is
the venue. The current form also uses a Huntsville-only branch for guardian
and prize handling. Correct the event's family profile before public acceptance.

Two current verified SowGo organization campaign administrator records have
the account alias Dave. Both have current staff assignments. One has
organization-wide staff management and registrations view. These records
are organization administration, so they do not supply Minden-only operators
for reciprocal isolation checks.

## Terms file inventory

David approved copying Huntsville terms with city/church substitutions on
November 29. The archived Minden owner record says the legal local host name
was not supplied. The production organizations table had no Minden match.
The immutable live Huntsville waiver also names October 24, 2026. An explicit
event-date correction and the legal host name are needed to produce the
Minden waiver and host copy. The files marked Huntsville source are baseline
bytes for comparison.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| [guardian.txt](minden-attendee-terms/guardian.txt) | 154 | `b0f0faeb92be302d5e91cf3116084116c74fa9e456a69f7a9eee11977dc5e2b3` |
| [privacy.html](minden-attendee-terms/privacy.html) | 1369 | `fe3b4cb1fcc1dc90ec4a208af5eb4f2a67ee11f38aaf264179eb97d70200f0e0` |
| [bicycle.txt](minden-attendee-terms/bicycle.txt) | 396 | `6b71ba0a29f73930cc01ce3b32134bd0eac18c8171080e66fcaf59c7b80cdc9d` |
| [Huntsville host source](minden-attendee-terms/host-huntsville-source.txt) | 64 | `6ee0eb329b44c129002b0a49c9f73e936b2a089e49f5e9f74a2f12b6571eb3cc` |
| [Huntsville waiver and media source](minden-attendee-terms/waiver-huntsville-source.txt) | 1735 | `fd337cbddc479faadac7d26a33b101edca17cd141eb4be9b2e937cb8e99fa717` |

The copied guardian and bicycle guidance came from the native form at Champion
Life source `f451e09370471ae769e45d8ba6077e87d4d9e89c`. The bicycle file includes
the live Huntsville registration instructions and their tablet reference.
Minden’s approved schedule lists bicycles. The privacy file contains the
existing Champion Life privacy policy body.
