begin;

do $city$
declare
  manifest jsonb := /* manifest */::jsonb;
  campaign public.outreach_campaigns;
  assignment jsonb;
  actor uuid := (manifest->>'approvedActorId')::uuid;
  target uuid;
  capabilities text[];
  expires_at timestamptz;
begin
  select c.* into strict campaign from public.outreach_campaigns c
    join public.organizations o on o.id=c.organization_id
    where o.slug=manifest->>'organization'
      and c.code=manifest->>'code' and c.public_slug=manifest->>'slug' for update of c;

  for assignment in select value from jsonb_array_elements(manifest->'assignments') loop
    if actor is null or not private.outreach_verified(actor) then
      raise exception 'A current verified approver is required';
    end if;
    if not private.staff_assignment_active(campaign.organization_id,actor) or not exists (
      select from public.outreach_campaign_admins a
      join private.effective_staff_permissions p on p.organization_id=a.organization_id and p.user_id=a.user_id
      where a.organization_id=campaign.organization_id and a.user_id=actor and a.active
        and a.capability='manage' and a.effective_at<=now() and (a.expires_at is null or a.expires_at>now())
        and p.permission='staff.manage' and p.department_ids is null
    ) then raise exception 'Campaign and staff administration required'; end if;

    target := (assignment->>'userId')::uuid;
    expires_at := (assignment->>'expiresAt')::timestamptz;
    capabilities := array(select jsonb_array_elements_text(assignment->'capabilities'));
    if target is null or target=actor or not private.outreach_verified(target)
      or expires_at is null or expires_at<=now()
      or not array['view','registration.view']::text[] <@ capabilities
    then raise exception 'Invalid verified, time-bounded campaign assignment'; end if;

    insert into public.outreach_campaign_assignments (
      campaign_id,user_id,role_key,capabilities,expires_at,reason
    ) values (
      campaign.id,target,assignment->>'role',capabilities,expires_at,assignment->>'reason'
    ) on conflict (campaign_id,user_id) do nothing;
    if found then
      perform private.outreach_audit(campaign.id,campaign.organization_id,'registration.access_changed',target,
        jsonb_build_object('approved_by',actor));
    elsif not exists (
      select from public.outreach_campaign_assignments a
      where a.campaign_id=campaign.id and a.user_id=target and a.active
        and a.role_key=assignment->>'role' and a.capabilities=capabilities
        and a.expires_at=expires_at and a.reason=assignment->>'reason'
    ) then raise exception 'Existing assignment differs; review using the staff workspace'; end if;
  end loop;
end
$city$;

commit;
