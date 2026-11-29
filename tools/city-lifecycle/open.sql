begin;

do $city$
declare
  manifest jsonb := /* manifest */::jsonb;
  campaign public.outreach_campaigns;
  settings public.outreach_registration_settings;
  waiver public.outreach_waiver_versions;
  host_id uuid;
  actor uuid := (manifest->>'approvedActorId')::uuid;
begin
  select c.* into strict campaign from public.outreach_campaigns c
    join public.organizations o on o.id=c.organization_id
    where o.slug=manifest->>'organization'
      and c.code=manifest->>'code' and c.public_slug=manifest->>'slug' for update of c;
  select * into strict settings from public.outreach_registration_settings where campaign_id=campaign.id for update;
  if settings.public_slug<>campaign.public_slug or not settings.waiver_required
    or campaign.event_start is null or campaign.event_end is null
    or campaign.registration_start is null or campaign.venue='{}'::jsonb
    or campaign.status not in ('preparing','registration_open','ready')
  then raise exception 'Registration configuration is incomplete'; end if;

  if actor is null or not private.outreach_verified(actor) then
    raise exception 'A current verified approver is required';
  end if;
  if not private.staff_assignment_active(campaign.organization_id,actor) or not exists (
    select from public.outreach_campaign_admins a
    where a.organization_id=campaign.organization_id and a.user_id=actor and a.active
      and a.capability='manage' and a.effective_at<=now() and (a.expires_at is null or a.expires_at>now())
  ) then raise exception 'Campaign administration required'; end if;

  select id into strict host_id from public.organizations where slug=manifest->>'hostOrganization';
  if campaign.host_organization_id is not null and campaign.host_organization_id<>host_id
    then raise exception 'Existing host differs from approved manifest'; end if;

  select * into strict waiver from public.outreach_waiver_versions
    where campaign_id=campaign.id and effective_at<=now() order by effective_at desc,version desc limit 1;
  if waiver.id is distinct from (manifest->>'approvedWaiverId')::uuid
    then raise exception 'The current campaign waiver differs from the approved version'; end if;

  update public.outreach_campaigns
    set status=case when status='ready' then 'ready' else 'registration_open' end,
        approved_at=coalesce(approved_at,now()),host_organization_id=host_id,revision=revision+1
    where id=campaign.id and (status='preparing' or approved_at is null or host_organization_id is null);
  update public.outreach_registration_settings set enabled=true,revision=revision+1
    where campaign_id=campaign.id and not enabled;
  if not private.outreach_registration_open(campaign.id)
    then raise exception 'Scheduled registration window is closed'; end if;
  if not settings.enabled then
    perform private.outreach_audit(campaign.id,campaign.organization_id,'registration.configured',campaign.id,
      jsonb_build_object('enabled',true,'waiver_id',waiver.id,'approved_by',actor));
  end if;
end
$city$;

commit;
