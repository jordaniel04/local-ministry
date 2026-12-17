-- Seguimiento de la validación de conocimientos: control de entrega del certificado y destino tras aprobar.
alter table public.formation_module_progress
  add column certificate_delivered_on date,
  add column next_destination text
    check (next_destination is null or next_destination in ('discipling', 'consolidating', 'other'));
