-- Fixture temporal para reverificar el fallback punteado de SPEC 19 tras el ajuste visual
-- (se elimina en 034_cleanup_spec19_fallback_recheck.sql).
INSERT INTO public.posts (id, author_id, room_id, type, body, published_at)
VALUES (
  '55555555-5555-4555-8555-555555555592',
  '9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411',
  NULL,
  'photo',
  'SPEC19-FALLBACK recheck sin firma',
  now()
);

INSERT INTO public.post_photos (post_id, url, position, width, height)
VALUES (
  '55555555-5555-4555-8555-555555555592',
  '00000000-0000-0000-0000-000000000000/spec19-no-signable.webp',
  0,
  120,
  90
);
