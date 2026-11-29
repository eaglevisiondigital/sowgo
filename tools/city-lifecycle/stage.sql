begin;
set local standard_conforming_strings = on;

do $city$
declare
  manifest jsonb := /* manifest */::jsonb;
  org_id uuid;
  campaign public.outreach_campaigns;
  settings jsonb := manifest->'registration';
  start_at timestamptz := (manifest->>'eventStart')::timestamptz;
  end_at timestamptz := (manifest->>'eventEnd')::timestamptz;
  onsite_at timestamptz := (manifest->>'registrationStart')::timestamptz;
  changed boolean := false;
begin
  select id into strict org_id from public.organizations where slug=manifest->>'organization';
  perform pg_advisory_xact_lock(hashtextextended(org_id::text || ':' || (manifest->>'code'), 0));

  if onsite_at > start_at or start_at >= end_at or not exists (
    select from pg_timezone_names where name=manifest->>'timezone'
  ) then raise exception 'Invalid event schedule or timezone'; end if;

  select * into campaign from public.outreach_campaigns
    where organization_id=org_id and code=manifest->>'code' for update;
  if not found then
    insert into public.outreach_campaigns (
      organization_id,code,public_slug,name,city,state_province,country,timezone,
      venue,event_start,event_end,registration_start,status
    ) values (
      org_id,manifest->>'code',manifest->>'slug',manifest->>'name',manifest->>'city',
      manifest->>'stateProvince',manifest->>'country',manifest->>'timezone',
      manifest->'venue',start_at,end_at,onsite_at,'preparing'
    ) returning * into campaign;
    changed := true;
  end if;

  if (campaign.public_slug,campaign.city,campaign.state_province,campaign.country,campaign.timezone)
    is distinct from (manifest->>'slug',manifest->>'city',manifest->>'stateProvince',manifest->>'country',manifest->>'timezone')
  then raise exception 'Existing campaign identity differs from the manifest'; end if;

  if campaign.status not in ('draft','approved','preparing','registration_open','ready')
    then raise exception 'Campaign is outside the setup lifecycle'; end if;

  if campaign.venue not in ('{}'::jsonb, manifest->'venue')
    or (campaign.event_start is not null and campaign.event_start <> start_at)
    or (campaign.event_end is not null and campaign.event_end <> end_at)
    or (campaign.registration_start is not null and campaign.registration_start <> onsite_at)
  then raise exception 'Existing event details differ from the manifest'; end if;

  update public.outreach_campaigns
    set venue=manifest->'venue',event_start=start_at,event_end=end_at,
        registration_start=onsite_at,revision=revision+1
    where id=campaign.id and (venue,event_start,event_end,registration_start)
      is distinct from (manifest->'venue',start_at,end_at,onsite_at);
  changed := changed or found;

  insert into public.outreach_registration_settings (
    campaign_id,public_slug,enabled,address_required,structured_address,
    emergency_phone_required,waiver_required,event_profile
  ) values (
    campaign.id,manifest->>'slug',false,
    (settings->>'address_required')::boolean,(settings->>'structured_address')::boolean,
    (settings->>'emergency_phone_required')::boolean,(settings->>'waiver_required')::boolean,
    settings->'event_profile'
  ) on conflict (campaign_id) do nothing;
  changed := changed or found;

  if changed then
    perform private.outreach_audit(
      campaign.id,org_id,'registration.draft_prepared',campaign.id,
      jsonb_build_object('published',false)
    );
  end if;
end
$city$;

commit;
