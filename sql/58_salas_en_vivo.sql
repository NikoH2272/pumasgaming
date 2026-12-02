-- =====================================================================
--  PUMAS GAMING · 58 · Salas en vivo (Entrenos Pumas)
--  Requiere 17 y 28. Se puede correr las veces que quieras.
--
--  Una sola fila en sitio_config ('salas_vivo_entrenamientos') con el
--  resumen del RoomId que se está presentando. Lectura pública (política
--  de sql/17); solo la escriben los admins de Pumas o el staff con el
--  módulo 'salasVivo'.
-- =====================================================================
create or replace function public.pumas_salas_vivo_guardar(p_token uuid, p_valor jsonb)
returns json language plpgsql security definer
set search_path = public
as $$
declare ses json := _exigir_permiso(p_token, 'portal:entrenamientos');
begin
    if ses->>'rol' = 'staff_pumas' and not exists (
        select 1 from pumas_permisos where usuario = lower(ses->>'usuario') and 'salasVivo' = any(modulos)
    ) then
        raise exception 'No tienes el módulo Salas en vivo';
    end if;
    if p_valor is null or octet_length(p_valor::text) > 100000 then
        raise exception 'Resumen vacío o demasiado grande';
    end if;
    insert into sitio_config (clave, valor, actualizado, actualizado_por)
    values ('salas_vivo_entrenamientos', p_valor, now(), ses->>'usuario')
    on conflict (clave) do update set valor = excluded.valor, actualizado = now(), actualizado_por = excluded.actualizado_por;
    return json_build_object('ok', true);
end $$;

grant execute on function public.pumas_salas_vivo_guardar(uuid, jsonb) to anon, authenticated;
