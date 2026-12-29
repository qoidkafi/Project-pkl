insert into public.app_documents (collection_path, id, data)
values
  ('schools', 'sch-1', '{"id":"sch-1","name":"SMK Negeri 1 Bojonegoro","address":"Jl. Panglima Polim No. 49"}'),
  ('schools', 'sch-2', '{"id":"sch-2","name":"Universitas Bojonegoro (UNIGORO)","address":"Jl. Lettu Suyitno No. 2"}'),
  ('schools', 'sch-3', '{"id":"sch-3","name":"SMK Negeri 2 Bojonegoro","address":"Jl. Pattimura No. 3"}'),
  ('units', 'unit-aplikasi', '{"id":"unit-aplikasi","name":"Bidang Aplikasi & Informatika","isActive":true}'),
  ('units', 'unit-ikp', '{"id":"unit-ikp","name":"Bidang Informasi & Komunikasi Publik","isActive":true}'),
  ('units', 'unit-infra', '{"id":"unit-infra","name":"Bidang Infrastruktur & Keamanan TI","isActive":true}'),
  ('internship_periods', 'per-2026-g2', '{"id":"per-2026-g2","name":"Periode Gelombang II — Okt–Des 2026","startDate":"2026-10-05","endDate":"2026-12-30","status":"active","timezone":"Asia/Jakarta","workdays":[1,2,3,4,5],"workStartTime":"07:30","workEndTime":"15:30"}'),
  ('internship_periods', 'per-2026-g1', '{"id":"per-2026-g1","name":"Periode Gelombang I — Jul–Sep 2026","startDate":"2026-07-01","endDate":"2026-09-30","status":"closed","timezone":"Asia/Jakarta","workdays":[1,2,3,4,5],"workStartTime":"07:30","workEndTime":"15:30"}')
on conflict (collection_path, id) do nothing;
