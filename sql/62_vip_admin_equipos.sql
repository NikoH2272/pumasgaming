-- PUMAS GAMING · 62 · Administración de equipos VIP desde el panel (sql/62_vip_admin_equipos.sql)
-- Requiere 60 y 61. La tabla equipos_registrados es de solo lectura: el panel escribe por esta función.
create or replace function public.admin_vip_equipo(p_token uuid, p_accion text, p_datos jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare
    v_nom text := upper(left(trim(coalesce(p_datos->>'nombre', '')), 40));
    v_tag text := upper(left(trim(coalesce(p_datos->>'tag', '')), 8));
    v_clave text := regexp_replace(lower(v_nom), '[^a-z0-9]', '', 'g');
    v_logo text := _crazy_img(p_datos->>'logo', 60000);
    v_id text := nullif(p_datos->>'id', '');
    v_actual equipos_registrados;
begin
    perform _exigir_permiso(p_token, 'portal:entrenamientos');
    if length(v_clave) < 2 then raise exception 'Escribe el nombre del equipo'; end if;
    if p_accion = 'guardar' then
        if exists (select 1 from equipos_registrados where id::text is distinct from v_id
                    and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave) then
            raise exception 'Ese equipo ya está en la lista VIP';
        end if;
        if v_id is null then
            insert into equipos_registrados (nombre, tag, logo_url)
            values (v_nom, coalesce(nullif(v_tag, ''), upper(left(v_clave, 4))), v_logo);
        else
            select * into v_actual from equipos_registrados where id::text = v_id;
            if not found then raise exception 'Ese equipo ya no está en la lista'; end if;
            update equipos_registrados set nombre = v_nom, logo_url = coalesce(v_logo, v_actual.logo_url)
             where id = v_actual.id;
        end if;
    elsif p_accion in ('borrar', 'rechazar') then
        delete from equipos_registrados where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave;
        update vip_codigos set activo = false where creado_por is null and codigo in
            (select codigo from vip_registros where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave);
        if p_accion = 'rechazar' then
            update vip_registros set estado = 'RECHAZADO' where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave;
        else
            delete from crazy_equipos where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave;
            delete from vip_registros where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave;
        end if;
    else
        raise exception 'Acción desconocida';
    end if;
    return json_build_object('ok', true);
end $$;
grant execute on function public.admin_vip_equipo(uuid, text, jsonb) to anon, authenticated;
