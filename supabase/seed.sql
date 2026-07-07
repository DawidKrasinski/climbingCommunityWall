-- ============================================================================
-- Professional seed dataset for LOCAL development (run by `supabase db reset`).
-- Creates a realistic, interconnected world: users (incl. a moderator and a
-- banned spammer), atlas data, partner requests, live chats, confirmed climbs,
-- reviews, certifications, events, training and a block relationship.
-- All demo accounts use the password:  password123
-- ============================================================================

-- ── Demo auth users ─────────────────────────────────────────────────────────
insert into auth.users
  (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
   confirmation_token, email_change, email_change_token_new, recovery_token,
   raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000','11111111-1111-1111-1111-111111111111','authenticated','authenticated','marek@example.com',  crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Marek Kowalski"}', now() - interval '400 days', now()),
  ('00000000-0000-0000-0000-000000000000','22222222-2222-2222-2222-222222222222','authenticated','authenticated','anna@example.com',   crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Anna Wiśniewska"}', now() - interval '500 days', now()),
  ('00000000-0000-0000-0000-000000000000','33333333-3333-3333-3333-333333333333','authenticated','authenticated','tomasz@example.com', crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Tomasz Nowak"}', now() - interval '200 days', now()),
  ('00000000-0000-0000-0000-000000000000','44444444-4444-4444-4444-444444444444','authenticated','authenticated','klaudia@example.com',crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Klaudia Zając"}', now() - interval '90 days', now()),
  ('00000000-0000-0000-0000-000000000000','55555555-5555-5555-5555-555555555555','authenticated','authenticated','bartek@example.com', crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Bartek Lewandowski"}', now() - interval '150 days', now()),
  ('00000000-0000-0000-0000-000000000000','66666666-6666-6666-6666-666666666666','authenticated','authenticated','ewa@example.com',    crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Ewa Mazur"}', now() - interval '300 days', now()),
  ('00000000-0000-0000-0000-000000000000','77777777-7777-7777-7777-777777777777','authenticated','authenticated','jakub@example.com',  crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Jakub Wójcik"}', now() - interval '30 days', now()),
  ('00000000-0000-0000-0000-000000000000','88888888-8888-8888-8888-888888888888','authenticated','authenticated','spam@example.com',   crypt('password123', gen_salt('bf', 10)), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"name":"Spam Bot"}', now() - interval '2 days', now())
on conflict (id) do nothing;

insert into auth.identities
  (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
       'email', now(), now(), now()
from auth.users u
where u.id in (
  '11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333','44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555','66666666-6666-6666-6666-666666666666',
  '77777777-7777-7777-7777-777777777777','88888888-8888-8888-8888-888888888888')
on conflict do nothing;

-- ── Profiles (enrich the auto-created rows) ─────────────────────────────────
update public.profiles set location='Kraków, PL', verified=true, onboarded=true, experience_level='advanced', role='user',
  avatar_color='linear-gradient(135deg,#f07030,#e05020)', grades='{"sport":"7b+","boulder":"V8","trad":"6b"}'::jsonb,
  bio='Sport & trad. Frankenjura regular.' where id='11111111-1111-1111-1111-111111111111';
update public.profiles set location='Warszawa, PL', verified=true, onboarded=true, experience_level='expert', role='moderator',
  avatar_color='linear-gradient(135deg,#3b82f6,#1d4ed8)', grades='{"sport":"7c","boulder":"V9"}'::jsonb,
  bio='PZA instructor. Always up for a project.' where id='22222222-2222-2222-2222-222222222222';
update public.profiles set location='Wrocław, PL', verified=true, onboarded=true, experience_level='intermediate',
  avatar_color='linear-gradient(135deg,#22c55e,#16a34a)', grades='{"sport":"6c+","boulder":"V6","trad":"5+"}'::jsonb
  where id='33333333-3333-3333-3333-333333333333';
update public.profiles set location='Gdańsk, PL', verified=false, onboarded=true, experience_level='intermediate',
  avatar_color='linear-gradient(135deg,#a855f7,#7e22ce)', grades='{"sport":"7a","boulder":"V7"}'::jsonb
  where id='44444444-4444-4444-4444-444444444444';
update public.profiles set location='Poznań, PL', verified=true, onboarded=true, experience_level='advanced',
  avatar_color='linear-gradient(135deg,#06b6d4,#0e7490)', grades='{"sport":"7a+","boulder":"V7"}'::jsonb,
  bio='Weekend warrior, multipitch lover.' where id='55555555-5555-5555-5555-555555555555';
update public.profiles set location='Katowice, PL', verified=true, onboarded=true, experience_level='expert',
  avatar_color='linear-gradient(135deg,#f59e0b,#b45309)', grades='{"sport":"8a","boulder":"V10"}'::jsonb,
  bio='Comp climber & coach.' where id='66666666-6666-6666-6666-666666666666';
update public.profiles set location='Łódź, PL', verified=false, onboarded=true, experience_level='beginner',
  avatar_color='linear-gradient(135deg,#ec4899,#be185d)', grades='{"sport":"5c"}'::jsonb,
  bio='Just started this year!' where id='77777777-7777-7777-7777-777777777777';
update public.profiles set location='Unknown', verified=false, onboarded=true, banned=true, flagged=true, role='user',
  avatar_color='linear-gradient(135deg,#64748b,#334155)' where id='88888888-8888-8888-8888-888888888888';

-- ── Atlas ───────────────────────────────────────────────────────────────────
insert into public.areas (id, created_by, name, country, types, verification, latitude, longitude) values
  ('a0000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Frankenjura','DE','{sport,trad}','verified', 49.78, 11.32),
  ('a0000000-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','Kalymnos','GR','{sport}','verified', 36.95, 26.98),
  ('a0000000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','Jura Krakowsko-Częstochowska','PL','{sport,trad}','community', 50.20, 19.75),
  ('a0000000-0000-0000-0000-000000000004','66666666-6666-6666-6666-666666666666','Fontainebleau','FR','{boulder}','verified', 48.40, 2.70)
on conflict do nothing;

insert into public.routes (area_id, created_by, name, grade, length_m, route_type, stars, verification) values
  ('a0000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Action Directe','9a',15,'sport',5,'verified'),
  ('a0000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','Sautanz','7c',18,'sport',4,'community'),
  ('a0000000-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','Grande Grotta','7b',35,'sport',5,'verified'),
  ('a0000000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','Mgła nad Jurą','7a',30,'sport',4,'community'),
  ('a0000000-0000-0000-0000-000000000004','66666666-6666-6666-6666-666666666666','La Marie Rose','V4',null,'boulder',4,'verified')
on conflict do nothing;

-- ── Partner requests ─────────────────────────────────────────────────────────
insert into public.partner_requests
  (author_id, title, area_id, location_text, climbing_type, grade_min, grade_max, date, has_gear, group_size, notes) values
  ('11111111-1111-1111-1111-111111111111','Frankenjura this weekend','a0000000-0000-0000-0000-000000000001','Frankenjura, DE','sport','6c','7b', current_date + 3, true, 2, 'Full rack, can drive. I know the Teufelsmühle sector.'),
  ('22222222-2222-2222-2222-222222222222','Hard projecting day',null,'Jura Krakowska','sport','7a','7c', current_date + 1, true, 2, 'Intensive session, ~6 hours, start 8:00.'),
  ('33333333-3333-3333-3333-333333333333','Evening bouldering',null,'Boulderhalle Wrocław','boulder','V5','V8', current_date, false, 4, 'After-work session 18:30–21:00.'),
  ('55555555-5555-5555-5555-555555555555','Multipitch in the Tatras','a0000000-0000-0000-0000-000000000003','Tatry','trad','5','6b', current_date + 10, true, 1, 'Looking for an experienced second.'),
  ('66666666-6666-6666-6666-666666666666','Font bouldering trip','a0000000-0000-0000-0000-000000000004','Fontainebleau, FR','boulder','V4','V9', current_date + 20, false, 3, '4 days, apartment booked, 1-2 spots left.')
on conflict do nothing;

-- ── Posts ─────────────────────────────────────────────────────────────────--
insert into public.posts (author_id, content, location_text, grade) values
  ('22222222-2222-2222-2222-222222222222','First 8a today after 3 months of work. Project closed!','Centrum Wspinaczkowe Kraków','8a'),
  ('33333333-3333-3333-3333-333333333333','Anyone climbed in Sokoliki recently? How is the rock after the rain?',null,null),
  ('11111111-1111-1111-1111-111111111111','Added a new route "Mgła nad Jurą" in the Rzędkowice sector – 7a, 30m. Recommended!','Rzędkowice, Jura','7a'),
  ('66666666-6666-6666-6666-666666666666','Coaching tip: silent feet drills changed my footwork. Try it for a week.',null,null)
on conflict do nothing;

-- ── Conversations + messages (existing chats / "friends") ───────────────────
insert into public.conversations (id, partner_request_id, created_by, created_at) values
  ('c0c00000-0000-0000-0000-000000000001', null, '11111111-1111-1111-1111-111111111111', now() - interval '5 days'),
  ('c0c00000-0000-0000-0000-000000000002', null, '11111111-1111-1111-1111-111111111111', now() - interval '2 days'),
  ('c0c00000-0000-0000-0000-000000000003', null, '66666666-6666-6666-6666-666666666666', now() - interval '1 day')
on conflict do nothing;

insert into public.conversation_participants (conversation_id, user_id, last_read_at) values
  ('c0c00000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111', now()),
  ('c0c00000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222', now() - interval '1 hour'),
  ('c0c00000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111', now()),
  ('c0c00000-0000-0000-0000-000000000002','33333333-3333-3333-3333-333333333333', now() - interval '3 hours'),
  ('c0c00000-0000-0000-0000-000000000003','66666666-6666-6666-6666-666666666666', now()),
  ('c0c00000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111', now())
on conflict do nothing;

insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('c0c00000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','Hey! Are you free for Frankenjura this weekend?', now() - interval '5 days'),
  ('c0c00000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Yes! Do you know the Teufelsmühle sector?', now() - interval '5 days' + interval '4 min'),
  ('c0c00000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','Been there 3 times. Are you on 7a+?', now() - interval '5 days' + interval '8 min'),
  ('c0c00000-0000-0000-0000-000000000002','33333333-3333-3333-3333-333333333333','Up for bouldering tonight?', now() - interval '2 days'),
  ('c0c00000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Sure, 18:30 works.', now() - interval '2 days' + interval '10 min'),
  ('c0c00000-0000-0000-0000-000000000003','66666666-6666-6666-6666-666666666666','Got 2 spots left for Font. Interested?', now() - interval '1 day'),
  ('c0c00000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','Count me in!', now() - interval '23 hours')
on conflict do nothing;

-- ── Confirmed climbs (drive history, trust & enable reviews) ────────────────
insert into public.climbs (id, logged_by, title, area_id, location_text, climbing_type, grade, date, notes) values
  ('c1100000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Frankenjura day','a0000000-0000-0000-0000-000000000001','Frankenjura','sport','7a', current_date - 14, 'Great day, sent the project.'),
  ('c1100000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Evening bouldering',null,'Boulderhalle Wrocław','boulder','V6', current_date - 7, null),
  ('c1100000-0000-0000-0000-000000000003','66666666-6666-6666-6666-666666666666','Font session','a0000000-0000-0000-0000-000000000004','Fontainebleau','boulder','V8', current_date - 30, null)
on conflict do nothing;

-- participants (all confirmed -> climbs become "confirmed" via trigger)
insert into public.climb_participants (climb_id, user_id, confirmed, confirmed_at) values
  ('c1100000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111', true, now()),
  ('c1100000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222', true, now()),
  ('c1100000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111', true, now()),
  ('c1100000-0000-0000-0000-000000000002','33333333-3333-3333-3333-333333333333', true, now()),
  ('c1100000-0000-0000-0000-000000000003','66666666-6666-6666-6666-666666666666', true, now()),
  ('c1100000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111', true, now())
on conflict do nothing;

-- ── Reviews (gated by the confirmed climbs above) ───────────────────────────
insert into public.reviews (reviewer_id, reviewee_id, climb_id, rating, tags, comment) values
  ('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','c1100000-0000-0000-0000-000000000001',5,'{"Safe Partner","Good Communication","Reliable"}','Excellent partner, highly recommend!'),
  ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','c1100000-0000-0000-0000-000000000001',5,'{"Experienced","Safe Partner"}','Very professional and safe.'),
  ('33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111','c1100000-0000-0000-0000-000000000002',5,'{"Punctual","Recommended"}','On time and motivating.'),
  ('11111111-1111-1111-1111-111111111111','66666666-6666-6666-6666-666666666666','c1100000-0000-0000-0000-000000000003',5,'{"Experienced","Good Communication"}','Learned a lot, great host.'),
  ('66666666-6666-6666-6666-666666666666','11111111-1111-1111-1111-111111111111','c1100000-0000-0000-0000-000000000003',4,'{"Reliable","Safe Partner"}','Solid all-rounder.')
on conflict do nothing;

-- ── Certifications ──────────────────────────────────────────────────────────
insert into public.certifications (user_id, title, issuer, verification) values
  ('11111111-1111-1111-1111-111111111111','Rock climbing course','PZA','verified'),
  ('11111111-1111-1111-1111-111111111111','Winter course','PZA','community'),
  ('22222222-2222-2222-2222-222222222222','PZA Instructor','PZA','verified'),
  ('66666666-6666-6666-6666-666666666666','Competition coach','IFSC','verified')
on conflict do nothing;

-- ── Events ───────────────────────────────────────────────────────────────--
insert into public.events (organizer_id, title, kind, area_id, location_text, date, description) values
  ('66666666-6666-6666-6666-666666666666','Font bouldering meetup','meetup','a0000000-0000-0000-0000-000000000004','Fontainebleau, FR', current_date + 20, 'Group bouldering trip, all levels.'),
  ('22222222-2222-2222-2222-222222222222','Belay & safety workshop','workshop',null,'Centrum Wspinaczkowe Kraków', current_date + 7, 'Hands-on belay refresher with an instructor.'),
  ('11111111-1111-1111-1111-111111111111','Jura autumn competition','competition','a0000000-0000-0000-0000-000000000003','Jura', current_date + 40, 'Friendly local comp.')
on conflict do nothing;

-- ── Training ────────────────────────────────────────────────────────────────
insert into public.training_sessions (user_id, title, category, date, notes) values
  ('11111111-1111-1111-1111-111111111111','Hangboard repeaters','hangboard', current_date - 3, '7/3 protocol, +5kg'),
  ('11111111-1111-1111-1111-111111111111','Endurance laps','endurance', current_date - 1, '4x4s on the wall'),
  ('66666666-6666-6666-6666-666666666666','Campus board','campus', current_date - 5, '1-5-9 ladders')
on conflict do nothing;

-- ── A block relationship (moderation demo) ──────────────────────────────────
insert into public.blocks (blocker_id, blocked_id) values
  ('44444444-4444-4444-4444-444444444444','88888888-8888-8888-8888-888888888888')
on conflict do nothing;

-- ── Recompute trust for everyone (after all activity is in place) ───────────
select public.recompute_trust_score(id) from public.profiles;
