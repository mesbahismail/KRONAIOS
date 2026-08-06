-- Allow rest-time daily challenges (separate from work/focus goals).
alter table public.daily_challenges
	drop constraint if exists daily_challenges_challenge_type_check;

alter table public.daily_challenges
	add constraint daily_challenges_challenge_type_check
	check (challenge_type in ('tasks', 'focus_minutes', 'rest_minutes'));
