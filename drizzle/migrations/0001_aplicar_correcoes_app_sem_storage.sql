-- Correções da app (27/12/2026).
-- Compatível com as versões da app já instaladas: as funções e tabelas existentes
-- mantêm os mesmos nomes, parâmetros e campos de resposta.

-- =========================================================
-- 1. Os 3 dias grátis passam a contar também no servidor
-- =========================================================
CREATE OR REPLACE FUNCTION public.has_premium_access(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    -- cada pessoa só pode perguntar por si; o servidor e os admins podem por qualquer uma
    (auth.uid() IS NULL OR auth.uid() = _user_id OR public.has_role(auth.uid(), 'admin'::public.app_role))
    AND (
      public.has_active_subscription(_user_id)
      OR public.has_role(_user_id, 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.user_id = _user_id
          AND p.created_at > now() - interval '3 days'
      )
    );
$$;
REVOKE ALL ON FUNCTION public.has_premium_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_premium_access(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Premium trainings readable by subscribers and admins" ON public.trainings;
DROP POLICY IF EXISTS "Premium trainings readable with premium access" ON public.trainings;
CREATE POLICY "Premium trainings readable with premium access"
  ON public.trainings FOR SELECT TO authenticated
  USING (is_published AND is_premium AND public.has_premium_access((SELECT auth.uid())));

-- Lista de treinos para mostrar na app, incluindo os bloqueados.
-- Não devolve vídeos nem exercícios: isso continua protegido.
CREATE OR REPLACE FUNCTION public.get_training_catalog()
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  level public.experience_level,
  duration_minutes integer,
  xp_reward integer,
  training_group public.training_group,
  category_slug text,
  category_name text,
  category_icon text,
  category_color_token text,
  warmup_subcategory_id uuid,
  stretching_subcategory_id uuid,
  thumbnail_url text,
  drill_count integer,
  is_premium boolean,
  locked boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH me AS (SELECT public.has_premium_access(auth.uid()) AS premium)
  SELECT
    t.id, t.title, t.description, t.level, t.duration_minutes, t.xp_reward, t.training_group,
    c.slug, c.name, c.icon, c.color_token,
    t.warmup_subcategory_id, t.stretching_subcategory_id, t.thumbnail_url,
    CASE WHEN jsonb_typeof(t.drills) = 'array' THEN jsonb_array_length(t.drills) ELSE 0 END,
    t.is_premium,
    t.is_premium AND NOT me.premium
  FROM public.trainings t
  CROSS JOIN me
  LEFT JOIN public.categories c ON c.id = t.category_id
  WHERE t.is_published AND auth.uid() IS NOT NULL
  ORDER BY t.training_group, t.level, t.title;
$$;
REVOKE ALL ON FUNCTION public.get_training_catalog() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_training_catalog() TO authenticated;

-- A data de registo decide os dias grátis, por isso ninguém a pode mudar.
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Caminho de confiança: complete_session liga esta opção só durante a sua atualização
  IF COALESCE(current_setting('app.allow_privileged_profile_update', true), '') = 'true' THEN
    RETURN NEW;
  END IF;

  IF public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.total_xp := 0;
    NEW.current_level := 1;
    NEW.current_streak := 0;
    NEW.longest_streak := 0;
    NEW.freeze_tokens := 1;
    NEW.last_training_date := NULL;
    NEW.created_at := now();
    RETURN NEW;
  END IF;

  IF NEW.total_xp IS DISTINCT FROM OLD.total_xp
     OR NEW.current_level IS DISTINCT FROM OLD.current_level
     OR NEW.current_streak IS DISTINCT FROM OLD.current_streak
     OR NEW.longest_streak IS DISTINCT FROM OLD.longest_streak
     OR NEW.freeze_tokens IS DISTINCT FROM OLD.freeze_tokens
     OR NEW.last_training_date IS DISTINCT FROM OLD.last_training_date
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot directly modify XP/streak/level columns. Use complete_session RPC.';
  END IF;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_profile_privileged_columns_trg ON public.profiles;
CREATE TRIGGER protect_profile_privileged_columns_trg
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- =========================================================
-- 2. Subscrições: ordem dos avisos e problemas de pagamento
-- =========================================================
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS last_event_at timestamptz,
  ADD COLUMN IF NOT EXISTS billing_issue_at timestamptz;

-- =========================================================
-- 3. O nome nunca é tirado do email
-- =========================================================
CREATE OR REPLACE FUNCTION public.public_name_from_metadata(_meta jsonb)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  _name text;
BEGIN
  -- 1.º: o nome que a pessoa escreveu ao registar-se
  _name := NULLIF(btrim(COALESCE(_meta ->> 'display_name', '')), '');
  -- 2.º: só o primeiro nome da conta Google/Apple
  IF _name IS NULL THEN
    _name := NULLIF(split_part(btrim(COALESCE(
      NULLIF(btrim(COALESCE(_meta ->> 'given_name', '')), ''),
      NULLIF(btrim(COALESCE(_meta ->> 'full_name', '')), ''),
      _meta ->> 'name',
      ''
    )), ' ', 1), '');
  END IF;
  -- nunca um email; sem nome, a app mostra "Guarda-redes" e pede um
  IF _name IS NULL OR position('@' IN _name) > 0 THEN
    RETURN NULL;
  END IF;
  RETURN left(_name, 40);
END;
$$;
REVOKE ALL ON FUNCTION public.public_name_from_metadata(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, public.public_name_from_metadata(COALESCE(NEW.raw_user_meta_data, '{}'::jsonb)));
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Contas existentes que ficaram com o início do email como nome
UPDATE public.profiles p
SET display_name = public.public_name_from_metadata(COALESCE(u.raw_user_meta_data, '{}'::jsonb))
FROM auth.users u
WHERE u.id = p.user_id
  AND lower(btrim(p.display_name)) = lower(split_part(u.email, '@', 1))
  AND NULLIF(btrim(COALESCE(u.raw_user_meta_data ->> 'display_name', '')), '') IS NULL;

UPDATE public.profiles SET display_name = left(btrim(display_name), 40) WHERE char_length(display_name) > 40;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_display_name_max_length;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_display_name_max_length CHECK (display_name IS NULL OR char_length(display_name) <= 40);

-- =========================================================
-- 4. Nível, sequência e ranking
-- =========================================================
-- Mesma conta que levelFromXp em src/lib/gamification.ts
CREATE OR REPLACE FUNCTION public.level_from_xp(_xp integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT GREATEST(1, floor((1 + sqrt(1 + 8 * GREATEST(COALESCE(_xp, 0), 0)::numeric / 100)) / 2)::integer);
$$;
REVOKE ALL ON FUNCTION public.level_from_xp(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.level_from_xp(integer) TO authenticated, service_role;

UPDATE public.profiles
SET current_level = public.level_from_xp(total_xp)
WHERE current_level IS DISTINCT FROM public.level_from_xp(total_xp);

CREATE OR REPLACE FUNCTION public.get_leaderboard(_limit integer DEFAULT 50)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  avatar_url text,
  total_xp integer,
  current_streak integer,
  current_level integer,
  experience_level public.experience_level
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.user_id,
    p.display_name,
    p.avatar_url,
    p.total_xp,
    -- a sequência acaba quando se falha um dia (ou dois, com a proteção)
    CASE
      WHEN p.last_training_date >= (now() AT TIME ZONE 'UTC')::date - 1 THEN p.current_streak
      WHEN p.last_training_date = (now() AT TIME ZONE 'UTC')::date - 2 AND p.freeze_tokens > 0 THEN p.current_streak
      ELSE 0
    END,
    public.level_from_xp(p.total_xp),
    p.experience_level
  FROM public.profiles p
  ORDER BY p.total_xp DESC, p.created_at
  LIMIT LEAST(GREATEST(COALESCE(_limit, 50), 1), 100);
$$;
REVOKE EXECUTE ON FUNCTION public.get_leaderboard(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(integer) TO authenticated;

-- =========================================================
-- 5. Objetivos: dão mesmo o XP prometido
-- =========================================================
CREATE TABLE IF NOT EXISTS public.goal_rewards (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id uuid NOT NULL REFERENCES public.goal_templates(id) ON DELETE CASCADE,
  last_rewarded_at timestamptz NOT NULL DEFAULT now(),
  times integer NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, template_id)
);
ALTER TABLE public.goal_rewards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.goal_rewards FROM anon, authenticated;
GRANT SELECT ON public.goal_rewards TO authenticated;
GRANT ALL ON public.goal_rewards TO service_role;
DROP POLICY IF EXISTS "Users read own goal rewards" ON public.goal_rewards;
CREATE POLICY "Users read own goal rewards"
  ON public.goal_rewards FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Agora que dão XP, a data de ativação é sempre a do servidor
CREATE OR REPLACE FUNCTION public.guard_user_goal_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.started_at := now();
    NEW.completed_at := NULL;
    NEW.current_value := 0;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_user_goal_insert() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_user_goal_insert_trg ON public.user_goals;
CREATE TRIGGER guard_user_goal_insert_trg
BEFORE INSERT ON public.user_goals
FOR EACH ROW EXECUTE FUNCTION public.guard_user_goal_insert();
DROP POLICY IF EXISTS "Users can update their own goals" ON public.user_goals;

-- Mesmas regras que src/lib/goalProgress.ts: só conta o que foi feito depois de ativar
CREATE OR REPLACE FUNCTION public.goal_progress(_user uuid, _metric text, _period text, _started_at timestamptz)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _cutoff timestamptz := _started_at;
  _today date := (now() AT TIME ZONE 'UTC')::date;
  _result integer := 0;
BEGIN
  IF _period = 'daily' THEN
    _cutoff := GREATEST(_started_at, date_trunc('day', now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon');
  ELSIF _period = 'weekly' THEN
    _cutoff := GREATEST(_started_at, now() - interval '7 days');
  ELSIF _period = 'monthly' THEN
    _cutoff := GREATEST(_started_at, now() - interval '30 days');
  END IF;

  IF _metric = 'streak' THEN
    WITH days AS (
      SELECT DISTINCT (s.completed_at AT TIME ZONE 'UTC')::date AS d
      FROM public.completed_sessions s
      WHERE s.user_id = _user AND s.xp_earned > 0
        AND s.completed_at > _started_at AND s.completed_at >= _cutoff
    ), runs AS (
      SELECT d, d + (row_number() OVER (ORDER BY d DESC))::integer AS run FROM days
    )
    SELECT count(*)::integer INTO _result
    FROM runs
    WHERE run = (SELECT run FROM runs WHERE d >= _today - 1 ORDER BY d DESC LIMIT 1);
  ELSE
    SELECT CASE _metric
             WHEN 'sessions' THEN count(*)
             WHEN 'xp' THEN COALESCE(sum(s.xp_earned), 0)
             WHEN 'minutes' THEN COALESCE(sum(s.duration_minutes), 0)
             ELSE 0
           END::integer
    INTO _result
    FROM public.completed_sessions s
    WHERE s.user_id = _user AND s.xp_earned > 0
      AND s.completed_at > _started_at AND s.completed_at >= _cutoff;
  END IF;

  RETURN COALESCE(_result, 0);
END;
$$;
REVOKE ALL ON FUNCTION public.goal_progress(uuid, text, text, timestamptz) FROM PUBLIC, anon, authenticated;

-- Dá o XP dos objetivos acabados de cumprir. O prémio repete-se no máximo uma vez por período.
CREATE OR REPLACE FUNCTION public.settle_goals(_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _goal record;
  _progress integer;
  _rewarded integer;
  _today date := (now() AT TIME ZONE 'UTC')::date;
  _done jsonb := '[]'::jsonb;
BEGIN
  FOR _goal IN
    SELECT ug.id, ug.template_id, ug.started_at, t.title, t.metric_type, t.period, t.target_value, t.xp_reward
    FROM public.user_goals ug
    JOIN public.goal_templates t ON t.id = ug.template_id
    WHERE ug.user_id = _user
  LOOP
    _progress := public.goal_progress(_user, _goal.metric_type, _goal.period, _goal.started_at);
    UPDATE public.user_goals SET current_value = LEAST(_progress, _goal.target_value) WHERE id = _goal.id;

    IF _progress >= _goal.target_value THEN
      UPDATE public.user_goals SET completed_at = COALESCE(completed_at, now()) WHERE id = _goal.id;

      INSERT INTO public.goal_rewards AS r (user_id, template_id)
      VALUES (_user, _goal.template_id)
      ON CONFLICT (user_id, template_id) DO UPDATE
        SET last_rewarded_at = now(), times = r.times + 1
        WHERE (_goal.period = 'daily'   AND (r.last_rewarded_at AT TIME ZONE 'UTC')::date <= _today - 1)
           OR (_goal.period = 'weekly'  AND (r.last_rewarded_at AT TIME ZONE 'UTC')::date <= _today - 7)
           OR (_goal.period = 'monthly' AND (r.last_rewarded_at AT TIME ZONE 'UTC')::date <= _today - 30);
      GET DIAGNOSTICS _rewarded = ROW_COUNT;

      IF _rewarded > 0 THEN
        _done := _done || jsonb_build_object('title', _goal.title, 'xp', GREATEST(_goal.xp_reward, 0));
      END IF;
    END IF;
  END LOOP;
  RETURN _done;
END;
$$;
REVOKE ALL ON FUNCTION public.settle_goals(uuid) FROM PUBLIC, anon, authenticated;

-- =========================================================
-- 6. Desafio da semana: há sempre um e o progresso conta
-- =========================================================
ALTER TABLE public.weekly_challenges ADD COLUMN IF NOT EXISTS training_group public.training_group;
CREATE UNIQUE INDEX IF NOT EXISTS weekly_challenges_week_start_key ON public.weekly_challenges (week_start);

CREATE OR REPLACE FUNCTION public.ensure_weekly_challenge()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _today date := (now() AT TIME ZONE 'UTC')::date;
  _start date := date_trunc('week', now() AT TIME ZONE 'UTC')::date;
  _id uuid;
BEGIN
  SELECT id INTO _id FROM public.weekly_challenges
  WHERE week_start <= _today AND week_end >= _today
  ORDER BY week_start DESC LIMIT 1;
  IF _id IS NOT NULL THEN RETURN _id; END IF;

  INSERT INTO public.weekly_challenges (title, description, training_group, target_count, xp_bonus, week_start, week_end)
  SELECT v.title, v.description, v.grp::public.training_group, v.target, 100, _start, _start + 6
  FROM (VALUES
    (0, 'Semana em forma', 'Completa 3 treinos à tua escolha até domingo.', NULL, 3),
    (1, 'Semana da força', 'Completa 2 treinos físicos até domingo.', 'fisico', 2),
    (2, 'Aquecimento em dia', 'Completa 3 aquecimentos até domingo.', 'aquecimento', 3),
    (3, 'Corpo solto', 'Completa 3 sessões de alongamentos até domingo.', 'alongamento', 3)
  ) AS v(n, title, description, grp, target)
  WHERE v.n = ((_start - DATE '2026-12-28') / 7 % 4 + 4) % 4
  ON CONFLICT (week_start) DO NOTHING
  RETURNING id INTO _id;

  IF _id IS NULL THEN
    SELECT id INTO _id FROM public.weekly_challenges WHERE week_start = _start;
  ELSE
    -- Uma vez por semana, quando nasce o desafio: apaga registos de uso com mais de 12 meses.
    DELETE FROM public.usage_events WHERE created_at < now() - interval '12 months';
  END IF;
  RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_weekly_challenge() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.weekly_challenge_count(_user uuid, _challenge_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)::integer
  FROM public.completed_sessions s
  JOIN public.trainings t ON t.id = s.training_id
  JOIN public.weekly_challenges c ON c.id = _challenge_id
  WHERE s.user_id = _user AND s.xp_earned > 0
    AND (s.completed_at AT TIME ZONE 'UTC')::date BETWEEN c.week_start AND c.week_end
    AND (c.category_id IS NULL OR t.category_id = c.category_id)
    AND (c.training_group IS NULL OR t.training_group = c.training_group);
$$;
REVOKE ALL ON FUNCTION public.weekly_challenge_count(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_weekly_challenge()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user uuid := auth.uid();
  _c public.weekly_challenges;
BEGIN
  IF _user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  SELECT * INTO _c FROM public.weekly_challenges WHERE id = public.ensure_weekly_challenge();
  IF _c.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', _c.id,
    'title', _c.title,
    'description', _c.description,
    'training_group', _c.training_group,
    'target_count', _c.target_count,
    'xp_bonus', _c.xp_bonus,
    'week_end', _c.week_end,
    'current_count', LEAST(public.weekly_challenge_count(_user, _c.id), _c.target_count),
    'completed', EXISTS (
      SELECT 1 FROM public.user_challenge_progress p
      WHERE p.user_id = _user AND p.challenge_id = _c.id AND p.completed_at IS NOT NULL
    )
  );
END;
$$;
REVOKE ALL ON FUNCTION public.get_weekly_challenge() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_weekly_challenge() TO authenticated;

-- =========================================================
-- 7. Medalhas: passam a ser atribuídas pelo servidor
-- =========================================================
CREATE OR REPLACE FUNCTION public.award_eligible_badges(_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _badge record;
  _profile record;
  _stat numeric;
  _need numeric;
  _new jsonb := '[]'::jsonb;
BEGIN
  SELECT total_xp, current_streak, longest_streak INTO _profile FROM public.profiles WHERE user_id = _user;
  IF NOT FOUND THEN RETURN _new; END IF;

  FOR _badge IN
    SELECT b.id, b.slug, b.name, b.requirement_type, b.requirement_value
    FROM public.badges b
    WHERE NOT EXISTS (SELECT 1 FROM public.user_badges ub WHERE ub.user_id = _user AND ub.badge_id = b.id)
  LOOP
    _need := _badge.requirement_value;
    _stat := NULL;

    IF _badge.requirement_type IN ('sessions_count', 'completed_sessions') THEN
      SELECT count(*) INTO _stat FROM public.completed_sessions WHERE user_id = _user AND xp_earned > 0;
    ELSIF _badge.requirement_type IN ('streak_days', 'longest_streak') THEN
      _stat := _profile.longest_streak;
    ELSIF _badge.requirement_type = 'current_streak' THEN
      _stat := _profile.current_streak;
    ELSIF _badge.requirement_type IN ('level_reached', 'current_level') THEN
      _stat := public.level_from_xp(_profile.total_xp);
    ELSIF _badge.requirement_type = 'total_xp' THEN
      _stat := _profile.total_xp;
    ELSIF _badge.requirement_type = 'completed_goals' THEN
      SELECT COALESCE(sum(times), 0) INTO _stat FROM public.goal_rewards WHERE user_id = _user;
    ELSIF _badge.requirement_type = 'all_categories' THEN
      -- "todas" = todas as categorias que já têm treinos publicados
      SELECT LEAST(_need, GREATEST(3, count(DISTINCT category_id))) INTO _need
      FROM public.trainings WHERE is_published AND category_id IS NOT NULL;
      SELECT count(DISTINCT t.category_id) INTO _stat
      FROM public.completed_sessions s JOIN public.trainings t ON t.id = s.training_id
      WHERE s.user_id = _user AND s.xp_earned > 0;
    ELSIF left(_badge.requirement_type, 9) = 'category_' THEN
      SELECT count(*) INTO _stat
      FROM public.completed_sessions s
      JOIN public.trainings t ON t.id = s.training_id
      JOIN public.categories c ON c.id = t.category_id
      WHERE s.user_id = _user AND s.xp_earned > 0 AND c.slug = substr(_badge.requirement_type, 10);
    END IF;

    IF _stat IS NOT NULL AND _stat >= _need THEN
      INSERT INTO public.user_badges (user_id, badge_id) VALUES (_user, _badge.id) ON CONFLICT DO NOTHING;
      _new := _new || jsonb_build_object('slug', _badge.slug, 'name', _badge.name);
    END IF;
  END LOOP;
  RETURN _new;
END;
$$;
REVOKE ALL ON FUNCTION public.award_eligible_badges(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.award_badge(_badge_slug text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM jsonb_array_elements(public.award_eligible_badges(auth.uid())) AS b
    WHERE b ->> 'slug' = _badge_slug
  );
END;
$$;
REVOKE ALL ON FUNCTION public.award_badge(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_badge(text) TO authenticated;

-- =========================================================
-- 8. Terminar um treino
-- =========================================================
CREATE OR REPLACE FUNCTION public.complete_session(
  _training_id uuid,
  _rating integer DEFAULT NULL,
  _notes text DEFAULT NULL,
  _skill_scores jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user uuid := auth.uid();
  _training record;
  _profile record;
  _today date := (now() AT TIME ZONE 'UTC')::date;
  _diff integer;
  _new_streak integer;
  _new_freeze integer;
  _session_xp integer;
  _bonus_xp integer := 0;
  _new_total_xp integer;
  _new_longest integer;
  _session_id uuid;
  _score jsonb;
  _goals jsonb;
  _badges jsonb;
  _challenge public.weekly_challenges;
  _challenge_count integer;
  _challenge_new boolean := false;
BEGIN
  IF _user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF _rating IS NOT NULL AND (_rating < 1 OR _rating > 5) THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5';
  END IF;
  IF _notes IS NOT NULL AND length(_notes) > 500 THEN
    RAISE EXCEPTION 'Notes too long';
  END IF;

  SELECT id, xp_reward, duration_minutes, is_premium, is_published
    INTO _training
    FROM public.trainings
    WHERE id = _training_id;
  IF _training.id IS NULL OR NOT _training.is_published THEN
    RAISE EXCEPTION 'Training not available';
  END IF;
  IF _training.is_premium AND NOT public.has_premium_access(_user) THEN
    RAISE EXCEPTION 'Subscription required for this training';
  END IF;

  -- Bloqueia a linha do perfil: dois pedidos ao mesmo tempo não contam a dobrar
  SELECT total_xp, current_streak, longest_streak, freeze_tokens, last_training_date
    INTO _profile
    FROM public.profiles
    WHERE user_id = _user
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  _new_freeze := _profile.freeze_tokens;
  IF _profile.last_training_date IS NULL THEN
    _new_streak := 1;
  ELSE
    _diff := _today - _profile.last_training_date;
    IF _diff <= 0 THEN
      _new_streak := GREATEST(_profile.current_streak, 1);
    ELSIF _diff = 1 THEN
      _new_streak := _profile.current_streak + 1;
    ELSIF _diff = 2 AND _profile.freeze_tokens > 0 THEN
      _new_streak := _profile.current_streak + 1;
      _new_freeze := _profile.freeze_tokens - 1;
    ELSE
      _new_streak := 1;
    END IF;
  END IF;
  _new_longest := GREATEST(_profile.longest_streak, _new_streak);

  -- Cada treino só dá XP uma vez por dia. Repetir fica registado, mas com 0 XP.
  _session_xp := CASE
    WHEN EXISTS (
      SELECT 1 FROM public.completed_sessions s
      WHERE s.user_id = _user AND s.training_id = _training.id
        AND (s.completed_at AT TIME ZONE 'UTC')::date = _today
    ) THEN 0
    ELSE _training.xp_reward
  END;

  INSERT INTO public.completed_sessions
    (user_id, training_id, notes, rating, duration_minutes, xp_earned)
  VALUES
    (_user, _training.id, _notes, _rating, _training.duration_minutes, _session_xp)
  RETURNING id INTO _session_id;

  IF jsonb_typeof(_skill_scores) = 'array' THEN
    FOR _score IN SELECT * FROM jsonb_array_elements(_skill_scores) LOOP
      IF (_score->>'category_id') IS NOT NULL
         AND (_score->>'score') IS NOT NULL
         AND (_score->>'score')::int BETWEEN 0 AND 10 THEN
        INSERT INTO public.skill_scores (user_id, session_id, category_id, score)
        VALUES (_user, _session_id, (_score->>'category_id')::uuid, (_score->>'score')::int);
      END IF;
    END LOOP;
  END IF;

  -- Desafio da semana
  SELECT * INTO _challenge FROM public.weekly_challenges WHERE id = public.ensure_weekly_challenge();
  IF _challenge.id IS NOT NULL THEN
    _challenge_count := public.weekly_challenge_count(_user, _challenge.id);
    INSERT INTO public.user_challenge_progress AS p (user_id, challenge_id, current_count)
    VALUES (_user, _challenge.id, _challenge_count)
    ON CONFLICT (user_id, challenge_id) DO UPDATE SET current_count = EXCLUDED.current_count;

    UPDATE public.user_challenge_progress
    SET completed_at = now()
    WHERE user_id = _user AND challenge_id = _challenge.id
      AND completed_at IS NULL AND _challenge_count >= _challenge.target_count;
    _challenge_new := FOUND;
    IF _challenge_new THEN
      _bonus_xp := _bonus_xp + GREATEST(_challenge.xp_bonus, 0);
    END IF;
  END IF;

  -- Objetivos
  _goals := public.settle_goals(_user);
  _bonus_xp := _bonus_xp + COALESCE((SELECT sum((g ->> 'xp')::integer) FROM jsonb_array_elements(_goals) AS g), 0)::integer;

  _new_total_xp := _profile.total_xp + _session_xp + _bonus_xp;

  PERFORM set_config('app.allow_privileged_profile_update', 'true', true);
  UPDATE public.profiles
  SET total_xp = _new_total_xp,
      current_level = public.level_from_xp(_new_total_xp),
      current_streak = _new_streak,
      longest_streak = _new_longest,
      freeze_tokens = _new_freeze,
      last_training_date = GREATEST(_today, _profile.last_training_date),
      updated_at = now()
  WHERE user_id = _user;
  PERFORM set_config('app.allow_privileged_profile_update', 'false', true);

  _badges := public.award_eligible_badges(_user);

  RETURN jsonb_build_object(
    'session_id', _session_id,
    'xp_earned', _session_xp,
    'bonus_xp', _bonus_xp,
    'total_xp', _new_total_xp,
    'level', public.level_from_xp(_new_total_xp),
    'level_up', public.level_from_xp(_new_total_xp) > public.level_from_xp(_profile.total_xp),
    'current_streak', _new_streak,
    'longest_streak', _new_longest,
    'freeze_tokens', _new_freeze,
    'new_badges', _badges,
    'completed_goals', _goals,
    'challenge', CASE WHEN _challenge.id IS NULL THEN NULL ELSE jsonb_build_object(
      'title', _challenge.title,
      'current_count', LEAST(_challenge_count, _challenge.target_count),
      'target_count', _challenge.target_count,
      'xp_bonus', _challenge.xp_bonus,
      'just_completed', _challenge_new
    ) END
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.complete_session(uuid, integer, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_session(uuid, integer, text, jsonb) TO authenticated;

-- Quem já treinou recebe as medalhas a que tem direito
DO $$
DECLARE _u uuid;
BEGIN
  FOR _u IN SELECT DISTINCT user_id FROM public.completed_sessions LOOP
    PERFORM public.award_eligible_badges(_u);
  END LOOP;
END $$;

-- =========================================================
-- 9. Traduções guardadas uma vez para toda a gente
-- =========================================================
CREATE TABLE IF NOT EXISTS public.content_translations (
  target_lang text NOT NULL CHECK (target_lang IN ('pt', 'en')),
  source_hash text NOT NULL,
  source_text text NOT NULL,
  translated_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (target_lang, source_hash)
);
ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY;
-- Só o servidor (função translate-content) lê e escreve aqui.
REVOKE ALL ON public.content_translations FROM anon, authenticated;
GRANT ALL ON public.content_translations TO service_role;

-- =========================================================
-- 10. Medir o uso: quem abre, começa e acaba treinos
-- =========================================================
CREATE TABLE IF NOT EXISTS public.usage_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  event text NOT NULL CHECK (event IN ('training_open', 'drill_start', 'drill_done', 'training_done', 'paywall_open')),
  training_id uuid REFERENCES public.trainings(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS usage_events_created_at_idx ON public.usage_events (created_at);
ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.usage_events FROM anon, authenticated;
GRANT INSERT (event, training_id) ON public.usage_events TO authenticated;
GRANT ALL ON public.usage_events TO service_role;
DROP POLICY IF EXISTS "Users log own usage" ON public.usage_events;
CREATE POLICY "Users log own usage"
  ON public.usage_events FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.get_usage_summary(_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _since timestamptz := now() - make_interval(days => LEAST(GREATEST(COALESCE(_days, 30), 1), 365));
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  RETURN jsonb_build_object(
    'signups', (SELECT count(*) FROM public.profiles WHERE created_at >= _since),
    'opened', (SELECT count(DISTINCT user_id) FROM public.usage_events WHERE event = 'training_open' AND created_at >= _since),
    'started', (SELECT count(DISTINCT user_id) FROM public.usage_events WHERE event = 'drill_start' AND created_at >= _since),
    'drill_done', (SELECT count(DISTINCT user_id) FROM public.usage_events WHERE event = 'drill_done' AND created_at >= _since),
    'finished', (SELECT count(DISTINCT user_id) FROM public.completed_sessions WHERE completed_at >= _since),
    'sessions', (SELECT count(*) FROM public.completed_sessions WHERE completed_at >= _since),
    'paywall', (SELECT count(DISTINCT user_id) FROM public.usage_events WHERE event = 'paywall_open' AND created_at >= _since),
    'top', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('title', x.title, 'opened', x.opened, 'finished', x.finished) ORDER BY x.opened DESC, x.title)
      FROM (
        SELECT t.title,
          (SELECT count(*) FROM public.usage_events e WHERE e.training_id = t.id AND e.event = 'training_open' AND e.created_at >= _since) AS opened,
          (SELECT count(*) FROM public.completed_sessions s WHERE s.training_id = t.id AND s.completed_at >= _since) AS finished
        FROM public.trainings t
        ORDER BY 2 DESC, 3 DESC, 1
        LIMIT 5
      ) x
      WHERE x.opened > 0 OR x.finished > 0
    ), '[]'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.get_usage_summary(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_usage_summary(integer) TO authenticated;

