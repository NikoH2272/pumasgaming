-- =====================================================================
--  PUMAS GAMING · 59 · Salas en vivo: completar estadísticas sin pisar
--  Requiere 23 (guardar_stats). Se puede correr las veces que quieras.
--
--  El guardado automático solo puede AGREGAR estadísticas a un entreno que
--  no tiene. Comprobarlo desde el navegador deja un hueco entre mirar y
--  escribir, así que se hace aquí, en la misma transacción:
--  · Se bloquea la escritura de stats_jugadores (la lectura sigue libre).
--    Si otra carga está escribiendo, se espera a que termine y se ve.
--  · Si el entreno ya tiene estadísticas, se conservan.
--  · Si no, se guardan con guardar_stats, que revisa permisos y datos.
--  La carga a mano no cambia: sigue reemplazando cuando tú lo pides.
-- =====================================================================
create or replace function public.pumas_stats_completar(p_token uuid, p_sesion text, p_filas jsonb)
returns json language plpgsql security definer
set search_path = public
set lock_timeout = '8s'
as $$
begin
    perform _exigir_permiso(p_token, 'portal:entrenamientos');   -- antes de bloquear nada
    lock table public.stats_jugadores in share row exclusive mode;
    if exists (select 1 from stats_jugadores where portal = 'entrenamientos' and sesion_id = p_sesion) then
        return json_build_object('ok', true, 'previas', true);
    end if;
    return guardar_stats(p_token, 'entrenamientos', p_sesion, p_filas);
end $$;

revoke all on function public.pumas_stats_completar(uuid, text, jsonb) from public;
grant execute on function public.pumas_stats_completar(uuid, text, jsonb) to anon, authenticated;
