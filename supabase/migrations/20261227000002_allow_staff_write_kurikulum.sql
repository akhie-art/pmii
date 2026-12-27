-- ==============================================================================
-- Migration: Allow all staff (termasuk pengurus / pengurus_komisariat / ketua_komisariat)
-- untuk INSERT & UPDATE pada tabel public.kurikulum, sesuai akses menu /pengurus/materi.
-- ==============================================================================

DROP POLICY IF EXISTS "kurikulum_cabang_or_instruktur_write" ON public.kurikulum;
DROP POLICY IF EXISTS "kurikulum_cabang_or_instruktur_update" ON public.kurikulum;
DROP POLICY IF EXISTS "kurikulum_staff_insert" ON public.kurikulum;
DROP POLICY IF EXISTS "kurikulum_staff_update" ON public.kurikulum;

CREATE POLICY "kurikulum_staff_insert" ON public.kurikulum
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

CREATE POLICY "kurikulum_staff_update" ON public.kurikulum
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());
