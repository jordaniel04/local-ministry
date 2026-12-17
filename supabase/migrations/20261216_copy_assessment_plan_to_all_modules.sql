-- Todos los manuales sin plan de notas reciben el mismo plan que Discipulado I
-- (escala, nota mínima, regla de recuperación y componentes con sus pesos).
-- El disparador de componentes crea el ítem de cada uno.
do $$
declare
  v_template uuid := 'e0e634ef-69dc-4aa1-92c9-c8f2d9d6e39a';
  v_module record;
  v_plan uuid;
begin
  if not exists (select 1 from public.formation_assessment_plans where id = v_template) then
    raise exception 'No existe el plan de notas de referencia.';
  end if;

  for v_module in
    select m.id, m.name from public.formation_modules m
    where not exists (select 1 from public.formation_assessment_plans p where p.module_id = m.id)
  loop
    insert into public.formation_assessment_plans (module_id, name, scale_max, passing_score, recovery_rule, is_active)
    select v_module.id, 'Plan de notas · ' || v_module.name, t.scale_max, t.passing_score, t.recovery_rule, t.is_active
    from public.formation_assessment_plans t where t.id = v_template
    returning id into v_plan;

    insert into public.formation_assessment_components (plan_id, component_key, name, weight, order_index, is_active)
    select v_plan, c.component_key, c.name, c.weight, c.order_index, c.is_active
    from public.formation_assessment_components c where c.plan_id = v_template;
  end loop;
end $$;
