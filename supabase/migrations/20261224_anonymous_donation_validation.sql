-- ============================================================
-- Migration : dons sans compte + paiements enregistrés par l'équipe
-- Validation : super_admin et treasurer uniquement
-- Enregistrement d'un paiement : finance_manager (et super_admin)
-- ============================================================

-- 1. Colonnes de suivi de la validation
ALTER TABLE public.anonymous_donations
  ADD COLUMN IF NOT EXISTS validated_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS validated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_notes  TEXT,
  ADD COLUMN IF NOT EXISTS updated_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS recorded_by  UUID REFERENCES auth.users(id);  -- rempli si saisi par l'équipe

-- 2. Qui peut valider un don sans compte
CREATE OR REPLACE FUNCTION public.can_validate_anonymous()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE id = auth.uid() AND role IN ('super_admin', 'treasurer')
  );
$$;

-- 3. RLS : la mise à jour est réservée à ces deux rôles
--    (avant : n'importe quel admin pouvait modifier la ligne)
DROP POLICY IF EXISTS "allow_admin_update" ON public.anonymous_donations;
CREATE POLICY "allow_admin_update"
  ON public.anonymous_donations FOR UPDATE
  USING (public.can_validate_anonymous())
  WITH CHECK (public.can_validate_anonymous());

-- 3b. Dons des donateurs inscrits : validation réservée aux mêmes rôles
--     (avant : tout admin, y compris finance_manager, pouvait modifier)
DROP POLICY IF EXISTS "donations_admin_update" ON public.donations;
CREATE POLICY "donations_admin_update"
  ON public.donations FOR UPDATE
  USING (public.can_validate_anonymous())
  WITH CHECK (public.can_validate_anonymous());

-- 4. Barre de progression : compter les dons sans compte validés
CREATE OR REPLACE FUNCTION public.sync_project_progress_anonymous()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_id UUID;
BEGIN
  SELECT id INTO v_id FROM public.project_progress LIMIT 1;
  IF v_id IS NULL THEN RETURN NEW; END IF;

  IF NEW.status = 'validated' AND (OLD.status IS DISTINCT FROM 'validated') THEN
    UPDATE public.project_progress SET
      total_collected       = total_collected + NEW.amount,
      total_donations_count = total_donations_count + 1,
      updated_at            = NOW()
    WHERE id = v_id;
  ELSIF OLD.status = 'validated' AND NEW.status IS DISTINCT FROM 'validated' THEN
    UPDATE public.project_progress SET
      total_collected       = GREATEST(0, total_collected - OLD.amount),
      total_donations_count = GREATEST(0, total_donations_count - 1),
      updated_at            = NOW()
    WHERE id = v_id;
  END IF;

  UPDATE public.project_progress SET
    milestone_25_at  = CASE WHEN total_collected >= total_goal*0.25 AND milestone_25_at  IS NULL THEN NOW() ELSE milestone_25_at  END,
    milestone_50_at  = CASE WHEN total_collected >= total_goal*0.50 AND milestone_50_at  IS NULL THEN NOW() ELSE milestone_50_at  END,
    milestone_75_at  = CASE WHEN total_collected >= total_goal*0.75 AND milestone_75_at  IS NULL THEN NOW() ELSE milestone_75_at  END,
    milestone_100_at = CASE WHEN total_collected >= total_goal      AND milestone_100_at IS NULL THEN NOW() ELSE milestone_100_at END
  WHERE id = v_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_anonymous_donation_validated ON public.anonymous_donations;
CREATE TRIGGER on_anonymous_donation_validated
  AFTER UPDATE OF status ON public.anonymous_donations
  FOR EACH ROW EXECUTE FUNCTION public.sync_project_progress_anonymous();
