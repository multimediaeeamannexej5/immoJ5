-- ============================================================
-- Migration : packs modifiables, prix figés, questions du robot
-- À appliquer AVANT de mettre en ligne la branche feat/packs-faq-emails
-- ============================================================

-- 1. Prix figé au moment où le donateur prend (ou change) son pack
ALTER TABLE public.donor_commitments
  ADD COLUMN IF NOT EXISTS monthly_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS total_cost     NUMERIC(12,2);

UPDATE public.donor_commitments c
SET monthly_amount = p.monthly_amount, total_cost = p.total_cost
FROM public.donation_packs p
WHERE p.id = c.pack_id AND (c.monthly_amount IS NULL OR c.total_cost IS NULL);

CREATE OR REPLACE FUNCTION public.lock_commitment_price()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.pack_id IS DISTINCT FROM OLD.pack_id THEN
    SELECT p.monthly_amount, p.total_cost
      INTO NEW.monthly_amount, NEW.total_cost
      FROM public.donation_packs p WHERE p.id = NEW.pack_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lock_commitment_price ON public.donor_commitments;
CREATE TRIGGER lock_commitment_price
  BEFORE INSERT OR UPDATE OF pack_id ON public.donor_commitments
  FOR EACH ROW EXECUTE FUNCTION public.lock_commitment_price();

-- 2. Statut « completed » : le site l'utilise, la base le refusait
ALTER TABLE public.donor_commitments DROP CONSTRAINT IF EXISTS donor_commitments_status_check;
ALTER TABLE public.donor_commitments ADD CONSTRAINT donor_commitments_status_check
  CHECK (status IN ('active', 'change_requested', 'inactive', 'completed'));

-- 3. Packs : création et modification par le Super Admin et le Trésorier.
--    Pas de suppression : on masque un pack.
DROP POLICY IF EXISTS "packs_super_write" ON public.donation_packs;
DROP POLICY IF EXISTS "packs_validator_insert" ON public.donation_packs;
DROP POLICY IF EXISTS "packs_validator_update" ON public.donation_packs;
CREATE POLICY "packs_validator_insert"
  ON public.donation_packs FOR INSERT
  WITH CHECK (public.can_validate_anonymous());
CREATE POLICY "packs_validator_update"
  ON public.donation_packs FOR UPDATE
  USING (public.can_validate_anonymous())
  WITH CHECK (public.can_validate_anonymous());

-- 4. Questions du robot (Super Admin et Responsable communication)
CREATE OR REPLACE FUNCTION public.can_edit_faq()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE id = auth.uid() AND role IN ('super_admin', 'communication_manager')
  );
$$;

CREATE TABLE IF NOT EXISTS public.faq_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_fr   TEXT NOT NULL,
  answer_fr     TEXT NOT NULL,
  link_label_fr TEXT,
  question_en   TEXT,
  answer_en     TEXT,
  link_label_en TEXT,
  link_url      TEXT CHECK (link_url IS NULL OR link_url ~ '^(/([^/\\]|$)|https://)'),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.faq_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "faq_public_read" ON public.faq_items;
DROP POLICY IF EXISTS "faq_editor_all" ON public.faq_items;
CREATE POLICY "faq_public_read" ON public.faq_items FOR SELECT USING (is_active);
CREATE POLICY "faq_editor_all" ON public.faq_items FOR ALL
  USING (public.can_edit_faq()) WITH CHECK (public.can_edit_faq());

INSERT INTO public.faq_items
  (sort_order, question_fr, answer_fr, link_label_fr, question_en, answer_en, link_label_en, link_url)
SELECT * FROM (VALUES
  (1, 'Comment faire un don ?',
      'Choisissez un montant ou un pack, effectuez le paiement, puis envoyez votre reçu sur le site.',
      'Faire un don',
      'How do I make a donation?',
      'Choose an amount or a pack, make the payment, then upload your receipt on the site.',
      'Donate', '/donate'),
  (2, 'Où trouver le RIB ?',
      'Sur la page de don, choisissez « Virement bancaire » : le RIB s’affiche avec un bouton pour le copier.',
      'Voir le RIB',
      'Where can I find the bank details?',
      'On the donation page, choose the bank transfer option: the account number appears with a copy button.',
      'See bank details', '/donate'),
  (3, 'Puis-je donner sans créer de compte ?',
      'Oui. Votre nom et votre contact sont facultatifs, seul le reçu de paiement est obligatoire.',
      'Donner sans compte',
      'Can I donate without an account?',
      'Yes. Your name and contact details are optional; only the payment receipt is required.',
      'Donate without an account', '/donate'),
  (4, 'Quand mon don est-il validé ?',
      'L’équipe vérifie votre reçu avant de valider le don. Si vous avez un compte, vous recevez un email à la validation.',
      'Voir mes dons',
      'When is my donation confirmed?',
      'The team checks your receipt before confirming the donation. If you have an account, you receive an email once it is confirmed.',
      'See my donations', '/dashboard'),
  (5, 'Comment changer de pack ?',
      'Faites la demande depuis votre espace donateur. L’équipe l’accepte ou la refuse, et vous êtes prévenu par email.',
      'Mon espace donateur',
      'How do I change my pack?',
      'Send a request from your donor area. The team accepts or declines it, and you are told by email.',
      'My donor area', '/dashboard'),
  (6, 'Je n’ai pas trouvé ma réponse',
      'Écrivez à l’équipe avec le formulaire de contact.',
      'Nous contacter',
      'I can’t find my answer',
      'Write to the team using the contact form.',
      'Contact us', '/contact')
) AS v
WHERE NOT EXISTS (SELECT 1 FROM public.faq_items);
