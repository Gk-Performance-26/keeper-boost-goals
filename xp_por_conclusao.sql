-- O XP volta a contar em cada conclusão, sem limite por dia.
-- É a mesma função de antes; só muda a conta de _session_xp.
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

  -- Cada treino terminado dá XP, mesmo que seja repetido no mesmo dia.
  _session_xp := _training.xp_reward;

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
