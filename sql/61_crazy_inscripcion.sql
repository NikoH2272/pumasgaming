-- PUMAS GAMING · 61 · Inscripción VIP sin código previo: el código se entrega al inscribirse (sql/61_crazy_inscripcion.sql)
-- Requiere 22 y 60. Se puede correr las veces que quieras.

create or replace function public.vip_inscribir(p_datos jsonb)
returns json
language plpgsql security definer
set search_path = public, extensions
as $$
declare
    v_nom text := upper(left(trim(coalesce(p_datos->>'nombre', '')), 40));
    v_tag text := upper(left(trim(coalesce(p_datos->>'tag', '')), 8));
    v_tel text := left(trim(coalesce(p_datos->>'telefono', '')), 30);
    v_ig  text := left(ltrim(trim(coalesce(p_datos->>'instagram', '')), '@'), 40);
    v_logo text := _crazy_img(p_datos->>'logo', 60000);
    v_clave text := regexp_replace(lower(v_nom), '[^a-z0-9]', '', 'g');
    v_hor text[];
    v_cod text;
begin
    perform pg_sleep(0.4);
    perform pg_advisory_xact_lock(hashtext('vip_inscribir'));
    if length(v_clave) < 2 or v_tag = '' or length(regexp_replace(v_tel, '[^0-9]', '', 'g')) < 7 then
        raise exception 'Completa nombre del equipo, tag y un número de WhatsApp válido';
    end if;
    select array_agg(distinct h order by h) into v_hor
      from jsonb_array_elements_text(case when jsonb_typeof(p_datos->'horarios') = 'array' then p_datos->'horarios' else '[]' end) h
     where h in ('10AM', '1PM', '4PM', '6PM', '8PM');
    if v_hor is null then raise exception 'Elige al menos un horario'; end if;
    if (select count(*) from vip_codigos where creado_por is null and creado > now() - interval '1 hour') >= 40 then
        raise exception 'Hay muchas inscripciones en este momento. Intenta en una hora.';
    end if;
    if exists (select 1 from vip_registros where estado <> 'RECHAZADO'
                and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave) then
        raise exception 'Ese equipo ya está inscrito. Si perdiste tu código, pídelo al staff de Pumas.';
    end if;
    loop
        v_cod := 'VIP-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
        exit when not exists (select 1 from vip_codigos where codigo = v_cod);
    end loop;
    insert into vip_codigos (codigo, usos_max, vence, nota) values (v_cod, 1, now() + interval '30 days', v_nom);
    insert into vip_registros (nombre, tag, telefono, horarios, codigo, instagram, logo_url)
    values (v_nom, v_tag, v_tel, v_hor, v_cod, nullif(v_ig, ''), v_logo);
    return json_build_object('ok', true, 'codigo', v_cod);
end $$;

-- Con su código, el equipo recupera lo que ya escribió para no repetirlo en el portal
create or replace function public.vip_mi_registro(p_codigo text)
returns json
language sql security definer stable
set search_path = public
as $$
    select json_build_object('nombre', r.nombre, 'tag', r.tag, 'telefono', r.telefono,
                             'instagram', r.instagram, 'logo', r.logo_url)
      from vip_registros r join vip_codigos c on c.codigo = r.codigo
     where c.codigo = upper(trim(coalesce(p_codigo, ''))) and c.creado_por is null
       and _vip_codigo_ok(c.codigo) and r.estado <> 'RECHAZADO';
$$;

-- Métricas del equipo con sesión: sus salas en los entrenamientos y los jugadores de su roster
create or replace function public.crazy_mis_metricas(p_token uuid)
returns json
language plpgsql security definer stable
set search_path = public
as $$
declare
    e crazy_equipos;
    v_clave text;
begin
    select * into e from crazy_equipos where id = _crazy_sesion(p_token);
    v_clave := regexp_replace(lower(e.nombre), '[^a-z0-9]', '', 'g');
    return (
      with mias as (
        select s.id, s.titulo, s.fecha, sr.rank, sr.kill_score, sr.total_score, sr.es_booyah
          from salas_resultados sr join entrenamientos_sesiones s on s.id = sr.sesion_id
         where regexp_replace(lower(sr.equipo_nombre), '[^a-z0-9]', '', 'g') = v_clave
      )
      select json_build_object(
        'resumen', (select json_build_object('entrenos', count(distinct id), 'salas', count(*),
                        'booyahs', count(*) filter (where es_booyah), 'kills', coalesce(sum(kill_score), 0),
                        'puntos', coalesce(sum(total_score), 0), 'top', round(avg(rank), 1)) from mias),
        'entrenos', (select coalesce(json_agg(x), '[]'::json) from (
                        select titulo, fecha, count(*) salas, sum(kill_score) kills, sum(total_score) puntos,
                               count(*) filter (where es_booyah) booyahs
                          from mias group by id, titulo, fecha order by fecha desc limit 10) x),
        'jugadores', (select coalesce(json_agg(x), '[]'::json) from (
                        select j->>'nick' nick, count(st.id) salas, coalesce(sum(st.kills), 0) kills,
                               coalesce(sum(st.dano), 0) dano, coalesce(sum(st.headshots), 0) headshots
                          from jsonb_array_elements(e.jugadores) with ordinality as t(j, n)
                          left join stats_jugadores st
                                 on st.portal = 'entrenamientos' and st.account_id::text = j->>'id'
                         group by t.n, j->>'nick' order by t.n) x))
    );
end $$;

-- Al aprobar, el logo de la inscripción pasa a la lista VIP
create or replace function public.admin_vip_estado(p_token uuid, p_id bigint, p_estado text)
returns json
language plpgsql security definer
set search_path = public
set statement_timeout = '15s'
as $$
declare r vip_registros; v_clave text;
begin
    perform _exigir_permiso(p_token, 'portal:entrenamientos');
    if p_estado not in ('PENDIENTE', 'APROBADO', 'RECHAZADO') then raise exception 'Estado inválido'; end if;
    select * into r from vip_registros where id = p_id;
    if not found then raise exception 'Ese registro no existe'; end if;
    update vip_registros set estado = p_estado where id = p_id;
    if p_estado = 'APROBADO' then
        v_clave := regexp_replace(lower(r.nombre), '[^a-z0-9]', '', 'g');
        update equipos_registrados set logo_url = r.logo_url
         where logo_url is null and r.logo_url is not null
           and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave;
        if not exists (select 1 from equipos_registrados
                        where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave) then
            insert into equipos_registrados (nombre, tag, logo_url) values (r.nombre, r.tag, r.logo_url);
        end if;
    end if;
    return json_build_object('ok', true);
end $$;

create or replace function public.crazy_activar(p_codigo text, p_usuario text, p_clave text, p_datos jsonb)
returns json
language plpgsql security definer
set search_path = public, extensions
as $$
declare
    v_cod text := upper(trim(coalesce(p_codigo, '')));
    u text := lower(trim(coalesce(p_usuario, '')));
    d jsonb;
    v_clave_nom text;
    v_vip bigint;
    v_id bigint;
    v_token uuid;
    propio boolean;
    reg vip_registros;
begin
    perform pg_sleep(0.4);
    perform 1 from vip_codigos where codigo = v_cod for update;
    if not _vip_codigo_ok(v_cod) then
        raise exception 'El código no es válido, ya se usó o venció. Pide uno nuevo al staff de Pumas.';
    end if;
    if u !~ '^[a-z0-9._-]{3,24}$' then
        raise exception 'Usuario: 3 a 24 letras, números, punto o guion (sin espacios)';
    end if;
    if length(coalesce(p_clave, '')) < 8 then raise exception 'La contraseña necesita al menos 8 caracteres'; end if;
    d := _crazy_limpiar(p_datos);
    if exists (select 1 from crazy_equipos where usuario = u) then raise exception 'Ese usuario ya existe, elige otro'; end if;
    v_clave_nom := regexp_replace(lower(d->>'nombre'), '[^a-z0-9]', '', 'g');
    if exists (select 1 from crazy_equipos where regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave_nom) then
        raise exception 'Ese equipo ya tiene usuario VIP. Pide ayuda al staff de Pumas.';
    end if;

    -- Si el equipo ya estaba en la lista VIP se enlaza; si no, queda PENDIENTE para el admin
    -- Un código de la inscripción pública solo activa su propio equipo
    select creado_por is null into propio from vip_codigos where codigo = v_cod;
    select * into reg from vip_registros
     where estado <> 'RECHAZADO' and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave_nom
     order by id limit 1;
    if propio and (reg.id is null or reg.codigo is distinct from v_cod) then
        raise exception 'Ese código es de otro equipo. Usa el nombre con el que te inscribiste.';
    end if;
    v_vip := reg.id;
    if v_vip is null then
        insert into vip_registros (nombre, tag, telefono, horarios, codigo, instagram)
        values (d->>'nombre', d->>'tag', d->>'telefono', '{}', v_cod, nullif(d->>'instagram', ''))
        returning id into v_vip;
    end if;

    insert into crazy_equipos (vip_id, usuario, clave, codigo, nombre, tag, pais, representante, telefono, instagram, logo, escuadra, jugadores)
    values (v_vip, u, crypt(p_clave, gen_salt('bf')), v_cod, d->>'nombre', d->>'tag', d->>'pais', d->>'representante',
            d->>'telefono', d->>'instagram', d->>'logo', d->>'escuadra', d->'jugadores')
    returning id into v_id;
    update vip_codigos set usos = usos + 1 where codigo = v_cod;
    insert into crazy_sesiones (equipo_id) values (v_id) returning token into v_token;
    return json_build_object('ok', true, 'token', v_token, 'equipo', _crazy_ficha(v_id));
end $$;

grant execute on function public.vip_inscribir(jsonb)              to anon, authenticated;
grant execute on function public.vip_mi_registro(text)             to anon, authenticated;
grant execute on function public.crazy_mis_metricas(uuid)          to anon, authenticated;
grant execute on function public.admin_vip_estado(uuid, bigint, text) to anon, authenticated;
grant execute on function public.crazy_activar(text, text, text, jsonb) to anon, authenticated;
