-- ============================================================
-- Migration : réinitialisation des finances (Super Admin uniquement)
-- Double vérification : mot de confirmation + code envoyé par email
-- Sauvegarde optionnelle avant suppression
-- ============================================================

-- 1. Codes de confirmation (lus/écrits uniquement côté serveur, service_role)
CREATE TABLE IF NOT EXISTS public.finance_reset_codes (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash  TEXT        NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts   INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.finance_reset_codes ENABLE ROW LEVEL SECURITY;
-- Aucune policy : inaccessible aux clients, seul le service_role y accède.

-- 2. Sauvegardes prises avant une réinitialisation
CREATE TABLE IF NOT EXISTS public.finance_backups (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by           UUID REFERENCES auth.users(id),
  options              JSONB NOT NULL DEFAULT '{}'::jsonb,
  donations            JSONB NOT NULL DEFAULT '[]'::jsonb,
  anonymous_donations  JSONB NOT NULL DEFAULT '[]'::jsonb,
  project_progress     JSONB NOT NULL DEFAULT '[]'::jsonb,
  manual_progress_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  donor_commitments    JSONB NOT NULL DEFAULT '[]'::jsonb
);
ALTER TABLE public.finance_backups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "finance_backups_super_read" ON public.finance_backups;
CREATE POLICY "finance_backups_super_read"
  ON public.finance_backups FOR SELECT
  USING (public.is_super_admin());

-- 3. Réinitialisation atomique (sauvegarde + suppressions dans une seule transaction)
CREATE OR REPLACE FUNCTION public.reset_finances(
  p_by              UUID,
  p_with_account    BOOLEAN,
  p_without_account BOOLEAN,
  p_reset_progress  BOOLEAN,
  p_commitments     BOOLEAN,
  p_backup          BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_backup UUID;
  v_d      INTEGER := 0;
  v_a      INTEGER := 0;
  v_c      INTEGER := 0;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_users WHERE id = p_by AND role = 'super_admin') THEN
    RAISE EXCEPTION 'Réservé au Super Admin';
  END IF;
  IF NOT (p_with_account OR p_without_account OR p_reset_progress OR p_commitments) THEN
    RAISE EXCEPTION 'Rien à réinitialiser';
  END IF;

  IF p_backup THEN
    INSERT INTO public.finance_backups
      (created_by, options, donations, anonymous_donations, project_progress, manual_progress_logs, donor_commitments)
    VALUES (
      p_by,
      jsonb_build_object(
        'with_account', p_with_account,
        'without_account', p_without_account,
        'reset_progress', p_reset_progress,
        'commitments', p_commitments
      ),
      CASE WHEN p_with_account
        THEN (SELECT COALESCE(jsonb_agg(to_jsonb(d)), '[]'::jsonb) FROM public.donations d)
        ELSE '[]'::jsonb END,
      CASE WHEN p_without_account
        THEN (SELECT COALESCE(jsonb_agg(to_jsonb(a)), '[]'::jsonb) FROM public.anonymous_donations a)
        ELSE '[]'::jsonb END,
      (SELECT COALESCE(jsonb_agg(to_jsonb(p)), '[]'::jsonb) FROM public.project_progress p),
      CASE WHEN p_reset_progress
        THEN (SELECT COALESCE(jsonb_agg(to_jsonb(l)), '[]'::jsonb) FROM public.manual_progress_logs l)
        ELSE '[]'::jsonb END,
      CASE WHEN p_commitments
        THEN (SELECT COALESCE(jsonb_agg(to_jsonb(c)), '[]'::jsonb) FROM public.donor_commitments c)
        ELSE '[]'::jsonb END
    )
    RETURNING id INTO v_backup;
  END IF;

  IF p_with_account THEN
    DELETE FROM public.donations WHERE TRUE;
    GET DIAGNOSTICS v_d = ROW_COUNT;
  END IF;

  IF p_without_account THEN
    DELETE FROM public.anonymous_donations WHERE TRUE;
    GET DIAGNOSTICS v_a = ROW_COUNT;
  END IF;

  IF p_commitments THEN
    DELETE FROM public.donor_commitments WHERE TRUE;
    GET DIAGNOSTICS v_c = ROW_COUNT;
  END IF;

  IF p_reset_progress THEN
    UPDATE public.project_progress SET
      total_collected       = 0,
      total_donations_count = 0,
      active_donors         = 0,
      milestone_25_at       = NULL,
      milestone_50_at       = NULL,
      milestone_75_at       = NULL,
      milestone_100_at      = NULL,
      updated_at            = NOW(),
      updated_by            = p_by
    WHERE TRUE;
    DELETE FROM public.manual_progress_logs WHERE TRUE;
  END IF;

  RETURN jsonb_build_object('backup_id', v_backup, 'donations', v_d, 'anonymous_donations', v_a, 'commitments', v_c);
END;
$$;

REVOKE ALL ON FUNCTION public.reset_finances(UUID, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_finances(UUID, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN) TO service_role;
