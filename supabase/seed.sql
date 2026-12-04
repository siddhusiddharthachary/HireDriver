insert into public.pilot_zones (name, city, active, sort_order) values
  ('HITEC City', 'Hyderabad', true, 10),
  ('Madhapur', 'Hyderabad', true, 20),
  ('Kondapur', 'Hyderabad', true, 30),
  ('Gachibowli', 'Hyderabad', true, 40),
  ('Financial District', 'Hyderabad', true, 50),
  ('Jubilee Hills', 'Hyderabad', true, 60)
on conflict (city, name) do update set active = true, sort_order = excluded.sort_order;
