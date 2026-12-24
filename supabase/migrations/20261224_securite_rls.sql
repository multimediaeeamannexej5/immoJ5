-- ============================================================
-- Migration : corrections de sécurité (audit du 24/12/2026)
-- À appliquer AVANT de mettre en ligne le code de la branche
-- feat/notifications-et-securite (la 2FA lit la colonne attempts).
-- ============================================================

-- 1. 2FA : compteur d'essais (limite à 5 par code)
ALTER TABLE public.two_factor_codes
  ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;

-- 2. Dons : les donateurs ne peuvent plus insérer eux-mêmes une ligne
--    (ils pouvaient créer un don déjà « validé »). Le site passe par le serveur.
DROP POLICY IF EXISTS "donations_user_insert" ON public.donations;

-- 3. Dons sans compte : plus d'insertion directe ouverte à tous
--    (n'importe qui pouvait créer un don « validé » via l'API publique).
DROP POLICY IF EXISTS "allow_anon_insert" ON public.anonymous_donations;

-- 4. Engagements : un donateur ne modifie plus son engagement directement
--    (il pouvait changer de pack sans approbation ou se mettre « terminé »).
DROP POLICY IF EXISTS "commitment_insert" ON public.donor_commitments;
DROP POLICY IF EXISTS "commitment_update" ON public.donor_commitments;
DROP POLICY IF EXISTS "commitment_delete" ON public.donor_commitments;
CREATE POLICY "commitment_update"
  ON public.donor_commitments FOR UPDATE
  USING (public.can_validate_anonymous())
  WITH CHECK (public.can_validate_anonymous());
CREATE POLICY "commitment_delete"
  ON public.donor_commitments FOR DELETE
  USING (public.can_validate_anonymous());

-- 5. Témoignages : un donateur ne peut pas publier le sien sans modération
DROP POLICY IF EXISTS "testi_user_insert" ON public.testimonials;
CREATE POLICY "testi_user_insert"
  ON public.testimonials FOR INSERT
  WITH CHECK (auth.uid() = user_id AND is_approved = false);

-- 6. Progression : seuls le Trésorier et le Super Admin la modifient
DROP POLICY IF EXISTS "progress_admin_update" ON public.project_progress;
CREATE POLICY "progress_admin_update"
  ON public.project_progress FOR UPDATE
  USING (public.can_validate_anonymous())
  WITH CHECK (public.can_validate_anonymous());

DROP POLICY IF EXISTS "logs_admin_all" ON public.manual_progress_logs;
CREATE POLICY "logs_validator_write"
  ON public.manual_progress_logs FOR INSERT
  WITH CHECK (public.can_validate_anonymous());

-- 7. Packs proposés : modifiables par le Super Admin uniquement
DROP POLICY IF EXISTS "packs_admin_write" ON public.donation_packs;
CREATE POLICY "packs_super_write"
  ON public.donation_packs FOR ALL
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 8. Actualités : pas le Responsable financier
CREATE OR REPLACE FUNCTION public.can_edit_news()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE id = auth.uid() AND role IN ('super_admin', 'treasurer', 'communication_manager')
  );
$$;
DROP POLICY IF EXISTS "news_admin_all" ON public.news_posts;
CREATE POLICY "news_editor_all"
  ON public.news_posts FOR ALL
  USING (public.can_edit_news())
  WITH CHECK (public.can_edit_news());

-- 9. Profils donateurs : tous les admins les lisent, seul le Super Admin les modifie
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_select"
  ON public.profiles FOR SELECT
  USING (public.is_admin());
CREATE POLICY "profiles_super_write"
  ON public.profiles FOR UPDATE
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
CREATE POLICY "profiles_super_delete"
  ON public.profiles FOR DELETE
  USING (public.is_super_admin());

-- 10. Reçus de paiement : bucket privé. Ils restent visibles dans l'admin via
--     /api/proof (téléchargement côté serveur), mais plus par simple lien.
UPDATE storage.buckets SET public = false WHERE id = 'donation-proofs';
