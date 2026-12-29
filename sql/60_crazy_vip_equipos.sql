-- =====================================================================
--  PUMAS GAMING · 60 · Registro VIP de Crazy Pumas con cuenta de equipo
--  Requiere 19, 22, 54. Se puede correr las veces que quieras.
--
--  · /entrenamientos/registro-vip.html: canjea un código VIP (los mismos
--    de Admin → Registrar VIP → Códigos) y crea el usuario del equipo
--  · Con ese usuario se cambian logo, fotos, roster y datos
--  · El registro llega a vip_registros (PENDIENTE) para aprobarlo en el admin
--  · crazy_obs(): datos de los equipos APROBADOS para la transmisión
--    (nunca entrega representante ni teléfono)
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.crazy_equipos (
    id            bigint generated always as identity primary key,
    vip_id        bigint references public.vip_registros(id) on delete set null,
    usuario       text not null unique,
    clave         text not null,
    codigo        text not null,
    nombre        text not null,
    tag           text not null,
    pais          text,
    representante text not null,
    telefono      text not null,                 -- dato personal: solo equipo y staff
    instagram     text,
    logo          text,                          -- imagen en base64 (data:image/…)
    escuadra      text,
    jugadores     jsonb not null default '[]',   -- [{nick,id,rol,foto}]
    fallos        int not null default 0,
    bloqueado     timestamptz,
    creado        timestamptz not null default now(),
    actualizado   timestamptz not null default now()
);
create unique index if not exists crazy_equipos_nombre
    on public.crazy_equipos (regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g'));
alter table public.crazy_equipos enable row level security;   -- sin políticas: solo vía funciones

create table if not exists public.crazy_sesiones (
    token     uuid primary key default gen_random_uuid(),
    equipo_id bigint not null references public.crazy_equipos(id) on delete cascade,
    vence     timestamptz not null default now() + interval '12 hours'
);
alter table public.crazy_sesiones enable row level security;

-- Imagen vacía o data URL de imagen dentro del límite
create or replace function public._crazy_img(p text, p_max int)
returns text language plpgsql immutable
set search_path = public
as $$
begin
    if coalesce(p, '') = '' then return null; end if;
    if length(p) > p_max or p !~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$' then
        raise exception 'Una de las imágenes no es válida o pesa demasiado';
    end if;
    return p;
end $$;

-- Revisa y limpia los datos que llegan del formulario
create or replace function public._crazy_limpiar(p jsonb)
returns jsonb language plpgsql immutable
set search_path = public
as $$
declare
    j jsonb;
    lista jsonb := '[]';
    v_nick text; v_id text; v_rol text;
    titulares int := 0;
    suplentes int := 0;
    v_nom text := upper(left(trim(coalesce(p->>'nombre', '')), 40));
    v_tag text := upper(left(trim(coalesce(p->>'tag', '')), 8));
    v_rep text := left(trim(coalesce(p->>'representante', '')), 60);
    v_tel text := left(trim(coalesce(p->>'telefono', '')), 30);
begin
    if length(regexp_replace(lower(v_nom), '[^a-z0-9]', '', 'g')) < 2 or v_tag = '' or v_rep = ''
       or length(regexp_replace(v_tel, '[^0-9]', '', 'g')) < 7 then
        raise exception 'Completa nombre del equipo, tag, representante y un WhatsApp válido';
    end if;
    if jsonb_typeof(p->'jugadores') is distinct from 'array' or jsonb_array_length(p->'jugadores') > 6 then
        raise exception 'El roster admite 4 titulares y hasta 2 suplentes';
    end if;
    for j in select * from jsonb_array_elements(p->'jugadores') loop
        v_nick := left(trim(coalesce(j->>'nick', '')), 24);
        v_id   := trim(coalesce(j->>'id', ''));
        v_rol  := case when j->>'rol' = 'suplente' then 'suplente' else 'titular' end;
        if v_nick = '' or v_id !~ '^[0-9]{6,14}$' then
            raise exception 'Cada jugador necesita su nick y su ID de Free Fire (solo números)';
        end if;
        if v_rol = 'titular' then titulares := titulares + 1; else suplentes := suplentes + 1; end if;
        lista := lista || jsonb_build_object('nick', v_nick, 'id', v_id, 'rol', v_rol,
            'foto', case when v_rol = 'titular' then _crazy_img(j->>'foto', 220000) end);
    end loop;
    if titulares <> 4 or suplentes > 2 then
        raise exception 'El roster necesita 4 titulares y máximo 2 suplentes';
    end if;
    return jsonb_build_object(
        'nombre', v_nom, 'tag', v_tag, 'representante', v_rep, 'telefono', v_tel,
        'pais', left(trim(coalesce(p->>'pais', '')), 30),
        'instagram', left(ltrim(trim(coalesce(p->>'instagram', '')), '@'), 40),
        'logo', _crazy_img(p->>'logo', 160000),
        'escuadra', _crazy_img(p->>'escuadra', 360000),
        'jugadores', lista);
end $$;

revoke execute on function public._crazy_img(text, int) from public, anon, authenticated;
revoke execute on function public._crazy_limpiar(jsonb) from public, anon, authenticated;

-- Lo que ve el propio equipo (y el staff): todo menos la clave
create or replace function public._crazy_ficha(p_id bigint)
returns json language sql stable security definer
set search_path = public
as $$
    select ((to_jsonb(e) - 'clave' - 'fallos' - 'bloqueado' - 'codigo')
           || jsonb_build_object('estado', coalesce(v.estado, 'PENDIENTE')))::json
      from crazy_equipos e left join vip_registros v on v.id = e.vip_id
     where e.id = p_id;
$$;
revoke execute on function public._crazy_ficha(bigint) from public, anon, authenticated;

create or replace function public._crazy_sesion(p_token uuid)
returns bigint language plpgsql stable security definer
set search_path = public
as $$
declare v bigint;
begin
    select equipo_id into v from crazy_sesiones where token = p_token and vence > now();
    if v is null then raise exception 'Tu sesión venció. Vuelve a entrar.'; end if;
    return v;
end $$;
revoke execute on function public._crazy_sesion(uuid) from public, anon, authenticated;

-- Canjear código y crear el usuario VIP del equipo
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
    select id into v_vip from vip_registros
     where estado <> 'RECHAZADO' and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave_nom
     order by id limit 1;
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

-- Entrar. Devuelve ok=false (sin lanzar error) para que el contador de fallos quede guardado
create or replace function public.crazy_entrar(p_usuario text, p_clave text)
returns json
language plpgsql security definer
set search_path = public, extensions
as $$
declare
    e crazy_equipos;
    v_token uuid;
begin
    perform pg_sleep(0.4);
    select * into e from crazy_equipos where usuario = lower(trim(coalesce(p_usuario, ''))) for update;
    if found and e.bloqueado > now() then
        return json_build_object('ok', false, 'error', 'Demasiados intentos. Espera 10 minutos.');
    end if;
    if e.id is null or e.clave <> crypt(coalesce(p_clave, ''), e.clave) then
        if e.id is not null then
            update crazy_equipos set fallos = case when fallos >= 4 then 0 else fallos + 1 end,
                   bloqueado = case when fallos >= 4 then now() + interval '10 minutes' end
             where id = e.id;
        end if;
        return json_build_object('ok', false, 'error', 'Usuario o contraseña incorrectos');
    end if;
    update crazy_equipos set fallos = 0, bloqueado = null where id = e.id;
    delete from crazy_sesiones where vence < now();
    insert into crazy_sesiones (equipo_id) values (e.id) returning token into v_token;
    return json_build_object('ok', true, 'token', v_token, 'equipo', _crazy_ficha(e.id));
end $$;

create or replace function public.crazy_mi_equipo(p_token uuid)
returns json
language plpgsql security definer stable
set search_path = public
as $$
begin
    return _crazy_ficha(_crazy_sesion(p_token));
end $$;

-- Cambiar datos, logo, fotos y roster. Con el equipo APROBADO el nombre ya no cambia
create or replace function public.crazy_guardar(p_token uuid, p_datos jsonb)
returns json
language plpgsql security definer
set search_path = public
as $$
declare
    v_id bigint := _crazy_sesion(p_token);
    d jsonb := _crazy_limpiar(p_datos);
    e crazy_equipos;
    v_estado text;
    v_clave_nom text := regexp_replace(lower(d->>'nombre'), '[^a-z0-9]', '', 'g');
begin
    select * into e from crazy_equipos where id = v_id for update;
    select estado into v_estado from vip_registros where id = e.vip_id;
    if v_clave_nom <> regexp_replace(lower(e.nombre), '[^a-z0-9]', '', 'g') then
        if v_estado = 'APROBADO' then raise exception 'El nombre de un equipo aprobado solo lo cambia el staff'; end if;
        if exists (select 1 from vip_registros where id is distinct from e.vip_id and estado <> 'RECHAZADO'
                    and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave_nom)
           or exists (select 1 from crazy_equipos where id <> v_id
                    and regexp_replace(lower(nombre), '[^a-z0-9]', '', 'g') = v_clave_nom) then
            raise exception 'Ese nombre ya está registrado';
        end if;
    end if;
    update crazy_equipos
       set nombre = d->>'nombre', tag = d->>'tag', pais = d->>'pais', representante = d->>'representante',
           telefono = d->>'telefono', instagram = d->>'instagram', logo = d->>'logo', escuadra = d->>'escuadra',
           jugadores = d->'jugadores', actualizado = now()
     where id = v_id;
    -- La lista VIP solo se toca mientras el registro sigue pendiente
    update vip_registros
       set nombre = d->>'nombre', tag = d->>'tag', telefono = d->>'telefono', instagram = nullif(d->>'instagram', '')
     where id = e.vip_id and estado = 'PENDIENTE';
    return json_build_object('ok', true, 'equipo', _crazy_ficha(v_id));
end $$;

create or replace function public.crazy_salir(p_token uuid)
returns void
language sql security definer
set search_path = public
as $$ delete from crazy_sesiones where token = p_token; $$;

-- Transmisión (OBS): solo equipos aprobados y sin datos de contacto
create or replace function public.crazy_obs()
returns json
language sql security definer stable
set search_path = public
as $$
    select coalesce(json_agg(json_build_object(
               'nombre', e.nombre, 'tag', e.tag, 'logo', e.logo, 'escuadra', e.escuadra,
               'jugadores', e.jugadores) order by e.nombre), '[]'::json)
      from crazy_equipos e join vip_registros v on v.id = e.vip_id
     where v.estado = 'APROBADO';
$$;

-- Staff de Pumas
create or replace function public.admin_crazy_equipos(p_token uuid)
returns json
language plpgsql security definer stable
set search_path = public
as $$
begin
    perform _exigir_permiso(p_token, 'portal:entrenamientos');
    return (select coalesce(json_agg(_crazy_ficha(id) order by creado desc), '[]'::json) from crazy_equipos);
end $$;

create or replace function public.admin_crazy_clave(p_token uuid, p_id bigint, p_clave text)
returns json
language plpgsql security definer
set search_path = public, extensions
as $$
begin
    perform _exigir_permiso(p_token, 'portal:entrenamientos');
    if length(coalesce(p_clave, '')) < 8 then raise exception 'La contraseña necesita al menos 8 caracteres'; end if;
    update crazy_equipos set clave = crypt(p_clave, gen_salt('bf')), fallos = 0, bloqueado = null where id = p_id;
    delete from crazy_sesiones where equipo_id = p_id;
    return json_build_object('ok', true);
end $$;

create or replace function public.admin_crazy_borrar(p_token uuid, p_id bigint)
returns json
language plpgsql security definer
set search_path = public
as $$
begin
    perform _exigir_permiso(p_token, 'portal:entrenamientos');
    delete from crazy_equipos where id = p_id;
    return json_build_object('ok', true);
end $$;

grant execute on function public.crazy_activar(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.crazy_entrar(text, text)               to anon, authenticated;
grant execute on function public.crazy_mi_equipo(uuid)                  to anon, authenticated;
grant execute on function public.crazy_guardar(uuid, jsonb)             to anon, authenticated;
grant execute on function public.crazy_salir(uuid)                      to anon, authenticated;
grant execute on function public.crazy_obs()                            to anon, authenticated;
grant execute on function public.admin_crazy_equipos(uuid)              to anon, authenticated;
grant execute on function public.admin_crazy_clave(uuid, bigint, text)  to anon, authenticated;
grant execute on function public.admin_crazy_borrar(uuid, bigint)       to anon, authenticated;
