# SowGo outreach setup runbook

## Where to manage a city

Use the verified staff login at
[Outreach Registration](https://championlifefwb.com/staff-outreach-registration.html).
A campaign can be selected there or opened with `?campaign=<campaign UUID>`.
Setup manages attendee registration and the waiver. Access manages registration
capabilities for existing campaign assignments. Volunteer intake and review are
separate, at [Outreach Volunteers](https://championlifefwb.com/staff-outreach-volunteers.html).

The operator inventory is in the existing
[Supabase production project SQL Editor](https://supabase.com/dashboard/project/exdocjbmylgxssanymjk/sql/new).
Resolve the campaign by organization slug plus code. The canonical tables are
`outreach_campaigns`, `outreach_registration_settings`,
`outreach_campaign_assignments`, `outreach_waiver_versions`, and
`outreach_volunteer_settings`. The staff shell uses
`outreach_registration_workspace`. Its access check distinguishes current
organization administrators from staff whose access is limited to their
explicit campaign assignment. Use city-only staff on both sides of the
isolation check. An organization administrator can legitimately see both.

## Workflow

1. Copy the [Minden manifest](../config/outreach/minden-2026.json) for the next
   event. Set the organization, immutable campaign code and public slug,
   confirmed venue and offset-qualified timestamps, family form and distinct
   volunteer URL, plus reviewed registration settings. Keep event-day check-in
   time distinct from the online opening. Always inventory the matching record
   before staging. Reuse the existing campaign so volunteer and attendee
   records share the same campaign ID.
2. Run `node tools/city-lifecycle/manage.mjs stage <manifest.json>`. Inspect
   the generated SQL and execute it in the authorized project's SQL Editor.
   It creates or fills the campaign and inserts disabled attendee settings
   only when absent. It rejects conflicting target identity or event details.
   Re-read the campaign, attendee settings, assignments and volunteer settings.
3. In the manifest's `assignments`, include only approved, existing verified
   user IDs, campaign roles, capabilities, expiration times and approval
   reasons. Keep the approval's verified subject in `approvedActorId` and
   retain its authorization record privately. Run
   `node tools/city-lifecycle/manage.mjs assign <manifest.json>`, review the
   SQL and apply through the authorized SQL Editor. The transaction checks
   current approver authority and distinct, verified recipients. An empty
   list creates zero grants. Record missing roles and check the named staff
   sessions through the staff UI. To change existing grants, use Access.
4. In the staff workspace publish the approved city waiver and form wording.
   Confirm the host's legal identity, the rendered family form, privacy and
   guardian language, prizes, event date, and gateway configuration. Supply
   `hostOrganization` and `approvedWaiverId` in the private run manifest.
   Run `node tools/city-lifecycle/manage.mjs open <manifest.json>` and execute
   the reviewed SQL on the authorized project. The transaction binds the
   current effective waiver and host to the same campaign, enables registration
   and checks the public registration window before committing.
5. Open the exact family URL signed out. Complete its normal security check and
   submit an authorized, labeled synthetic registration. Verify the rendered
   confirmation, one campaign relationship, and zero new accounts. Capture
   evidence in private JSON with `familyUrl`, `accepted`, `confirmation`,
   `relationshipReference` and `accountsCreated`. Run
   `node tools/city-lifecycle/manage.mjs redirects <manifest.json> <visitor-evidence.json>`
   and use its output to update [public/_redirects](../public/_redirects).
   The printed QR always encodes `https://sowgo.org/register`. Its temporary
   redirect must target the next outreach’s family form. Keep `/registration`
   aligned. Set `goPath` to retarget both `/go` routes to a reviewed local landing
   page. Omit it to preserve both existing `/go` destinations.
   Minden uses `/minden/` for `/go` and the family form for `/register`. A city
   page uses its own campaign-specific family URL so that changing the permanent
   QR destination cannot move visitors to a different outreach.
6. Publish the routing change through the existing `sowgosite` project
   `690f7d62-e122-4c3e-8bb9-617f81b29847`. Retain the previous route and
   deployment. Run the checklist again after publication. On a failed
   public check, disable the campaign's attendee intake in Setup as needed
   and restore the previous route with a forward commit. Preserve accepted
   relationships and the distinct volunteer flow.

## Verification checklist

Record the date, time zone, source SHA, deployment ID, redirect status and
location, final URLs, and test references without contact or auth data.

- [ ] The family form loads and the signed-out submission shows confirmation.
- [ ] Exactly one relationship is stored under this campaign with zero new accounts.
- [ ] Both slash variants of `/register`, `/registration` and `/go` resolve to the intended live page. Scan the actual printed QR.
- [ ] The separate volunteer page accepts a labeled test, persists its application and confirms it.
- [ ] The verified staff dashboard shows the expected active campaign, effective assignments, and the same state as public intake.
- [ ] Verify each approved recipient with their actual staff session and note missing access by recorded role and name.
- [ ] A city-only session excludes the other city's record and rejects its campaign ID. Repeat with the second city’s city-only session.
