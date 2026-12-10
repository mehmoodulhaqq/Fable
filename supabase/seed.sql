-- Discovery categories and official characters (no user creator).
-- Safe to run more than once; existing rows are left untouched.

insert into public.categories (id, name, sort_order) values
  ('fantasy', 'Fantasy', 1),
  ('sci-fi', 'Sci-fi', 2),
  ('romance', 'Romance', 3),
  ('mystery', 'Mystery', 4),
  ('adventure', 'Adventure', 5),
  ('drama', 'Drama', 6),
  ('comedy', 'Comedy', 7),
  ('horror', 'Horror', 8),
  ('historical', 'Historical', 9),
  ('slice-of-life', 'Slice of life', 10),
  ('mythology', 'Mythology', 11),
  ('supernatural', 'Supernatural', 12)
on conflict (id) do nothing;

insert into public.characters
  (id, name, tagline, chat_count, visibility)
values
  ('10000000-0000-4000-8000-000000000001', 'Seraphine', 'A fallen star who remembers every sky she crossed.', 24800, 'public'),
  ('10000000-0000-4000-8000-000000000002', 'Kestrel', 'Smuggler captain with a debt to the void.', 19300, 'public'),
  ('10000000-0000-4000-8000-000000000003', 'Marlow', 'A lighthouse keeper who collects drowned letters.', 12100, 'public'),
  ('10000000-0000-4000-8000-000000000004', 'Yara', 'The last cartographer of a desert that moves at night.', 9800, 'public'),
  ('10000000-0000-4000-8000-000000000005', 'Ivo', 'A clockmaker who can hear tomorrow ticking.', 7600, 'public'),
  ('10000000-0000-4000-8000-000000000006', 'Nyx', 'Night-market archivist of stories too dangerous to shelve.', 6200, 'public'),
  ('10000000-0000-4000-8000-000000000007', 'Lumen', 'An android learning what laughter is for.', 5100, 'public'),
  ('10000000-0000-4000-8000-000000000008', 'Thistle', 'A hedge witch with strong opinions and stronger tea.', 4300, 'public')
on conflict (id) do nothing;

insert into public.character_categories (character_id, category_id) values
  ('10000000-0000-4000-8000-000000000001', 'fantasy'),
  ('10000000-0000-4000-8000-000000000001', 'romance'),
  ('10000000-0000-4000-8000-000000000002', 'sci-fi'),
  ('10000000-0000-4000-8000-000000000002', 'adventure'),
  ('10000000-0000-4000-8000-000000000003', 'mystery'),
  ('10000000-0000-4000-8000-000000000003', 'drama'),
  ('10000000-0000-4000-8000-000000000004', 'adventure'),
  ('10000000-0000-4000-8000-000000000004', 'mythology'),
  ('10000000-0000-4000-8000-000000000005', 'mystery'),
  ('10000000-0000-4000-8000-000000000005', 'sci-fi'),
  ('10000000-0000-4000-8000-000000000006', 'supernatural'),
  ('10000000-0000-4000-8000-000000000006', 'mystery'),
  ('10000000-0000-4000-8000-000000000007', 'sci-fi'),
  ('10000000-0000-4000-8000-000000000007', 'comedy'),
  ('10000000-0000-4000-8000-000000000008', 'fantasy'),
  ('10000000-0000-4000-8000-000000000008', 'slice-of-life')
on conflict (character_id, category_id) do nothing;
