-- ==============================================================================
-- Migration: Fix current_user_role & current_user_tenant_id email fallback
-- Agar konsisten dengan get_my_profile() dan get_auth_users() yang mencocokkan
-- public.anggota via (id = auth.uid() OR user_id = auth.uid() OR LOWER(email) = LOWER(auth.email)).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_role TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RETURN 'anon';
  END IF;

  -- 1. Prioritaskan raw_app_meta_data (tidak dapat diubah oleh klien via auth.updateUser)
  SELECT
    LOWER(TRIM(COALESCE(raw_app_meta_data->>'role', ''))),
    LOWER(TRIM(COALESCE(email, '')))
  INTO v_role, v_email
  FROM auth.users
  WHERE id = v_uid
  LIMIT 1;

  IF v_role IS NOT NULL AND v_role <> '' THEN
    RETURN v_role;
  END IF;

  -- 2. Fallback ke tabel anggota + roles (via id, user_id, atau email terverifikasi)
  SELECT LOWER(TRIM(COALESCE(r.code, a.role, 'anggota')))
  INTO v_role
  FROM public.anggota a
  LEFT JOIN public.roles r ON r.id = a.role_id
  WHERE a.id = v_uid
     OR a.user_id = v_uid
     OR (v_email <> '' AND LOWER(TRIM(COALESCE(a.email, ''))) = v_email)
  ORDER BY (a.id = v_uid OR a.user_id = v_uid) DESC
  LIMIT 1;

  RETURN COALESCE(NULLIF(v_role, ''), 'anggota');
END;
$$;

CREATE OR REPLACE FUNCTION public.current_user_tenant_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_tid_text TEXT;
  v_tid UUID;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT
    raw_app_meta_data->>'tenant_id',
    LOWER(TRIM(COALESCE(email, '')))
  INTO v_tid_text, v_email
  FROM auth.users
  WHERE id = v_uid
  LIMIT 1;

  IF v_tid_text IS NOT NULL AND v_tid_text ~ '^[0-9a-fA-F-]{36}$' THEN
    RETURN v_tid_text::uuid;
  END IF;

  SELECT a.tenant_id
  INTO v_tid
  FROM public.anggota a
  WHERE a.id = v_uid
     OR a.user_id = v_uid
     OR (v_email <> '' AND LOWER(TRIM(COALESCE(a.email, ''))) = v_email)
  ORDER BY (a.id = v_uid OR a.user_id = v_uid) DESC
  LIMIT 1;

  RETURN v_tid;
END;
$$;

-- Backfill user_id pada public.anggota yang masih NULL jika email cocok dengan auth.users
UPDATE public.anggota a
SET user_id = u.id
FROM auth.users u
WHERE a.user_id IS NULL
  AND u.deleted_at IS NULL
  AND a.email IS NOT NULL
  AND u.email IS NOT NULL
  AND LOWER(TRIM(a.email)) = LOWER(TRIM(u.email));
