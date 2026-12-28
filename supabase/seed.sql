-- Datos iniciales de operacion (idempotente)

INSERT INTO public.branches (name, address, phone, lat, lng, manager_name, is_active)
SELECT v.name, v.address, v.phone, v.lat, v.lng, v.manager_name, TRUE
FROM (VALUES
  ('Sucursal Centro', 'Av. Insurgentes Sur #1204, Del Valle, Benito Juárez, CDMX', '+52 55 1234 5678', 19.3824, -99.1762, 'Por asignar'),
  ('Sucursal Norte', 'Plaza Satélite Local 45, Naucalpan de Juárez, Estado de México', '+52 55 9876 5432', 19.5101, -99.2341, 'Por asignar')
) AS v(name, address, phone, lat, lng, manager_name)
WHERE NOT EXISTS (SELECT 1 FROM public.branches b WHERE b.name = v.name);

INSERT INTO public.services_catalog (title, description, category, duration_minutes, required_role, base_price, has_tax, tax_rate, is_active, icon)
SELECT v.title, v.description, v.category::public.service_type, v.duration_minutes, v.required_role::public.user_role, v.base_price, TRUE, 16.00, TRUE, v.icon
FROM (VALUES
  ('Consulta médica general', 'Revisión clínica completa de tu mascota con médico veterinario.', 'consultation', 30, 'vet', 450.00, '🩺'),
  ('Vacuna y refuerzo', 'Aplicación de vacuna con registro en el carnet digital.', 'vaccine', 20, 'vet', 350.00, '💉'),
  ('Desparasitación', 'Desparasitación interna y externa según peso de la mascota.', 'de-worming', 20, 'vet', 250.00, '💊'),
  ('Estética y baño completo', 'Baño, corte de pelo, limpieza de oídos y uñas.', 'grooming', 60, 'groomer', 500.00, '✂️'),
  ('Cirugía menor', 'Procedimiento quirúrgico menor con valoración previa.', 'surgery', 90, 'vet', 1500.00, '🏥')
) AS v(title, description, category, duration_minutes, required_role, base_price, icon)
WHERE NOT EXISTS (SELECT 1 FROM public.services_catalog sc WHERE sc.title = v.title);

INSERT INTO public.products (branch_id, name, description, category, price, cost_price, has_tax, tax_rate, stock, image_url, is_active)
SELECT b.id, v.name, v.description, v.category, v.price, v.cost_price, TRUE, 16.00, v.stock, v.image_url, TRUE
FROM (
  SELECT id FROM public.branches ORDER BY created_at LIMIT 1
) b
CROSS JOIN (VALUES
  ('Alimento Pro Plan Adulto Raza Grande 3kg', 'Nutrición completa para perros adultos de raza grande.', 'Alimentos', 650.00, 480.00, 25, 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&q=80&w=600'),
  ('Desparasitante Simparica Trio (10-20kg)', 'Protección contra pulgas, garrapatas y parásitos internos.', 'Medicamentos', 420.00, 310.00, 18, 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=600'),
  ('Shampoo dermatológico 250ml', 'Shampoo medicado para piel sensible.', 'Higiene', 240.00, 150.00, 20, 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&q=80&w=600'),
  ('Juguete interactivo Kong Classic L', 'Juguete resistente para entretenimiento y ansiedad.', 'Accesorios', 310.00, 190.00, 15, 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&q=80&w=600')
) AS v(name, description, category, price, cost_price, stock, image_url)
WHERE EXISTS (SELECT 1 FROM public.branches)
  AND NOT EXISTS (SELECT 1 FROM public.products p WHERE p.name = v.name AND p.branch_id = b.id);

INSERT INTO public.promotional_banners (branch_id, title, description, image_url, target_service_category, discount_percentage, is_active)
SELECT NULL, v.title, v.description, v.image_url, v.target_service_category::public.service_type, v.discount_percentage, TRUE
FROM (VALUES
  ('20% OFF en estética y baño', 'Este fin de semana para perros y gatos. Agenda tu servicio a domicilio o en sucursal.', 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=80&w=800', 'grooming', 20),
  ('Cuidado dental preventivo', 'Valoración dental con descuento especial para mascotas mayores de 3 años.', 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&q=80&w=800', 'consultation', 15)
) AS v(title, description, image_url, target_service_category, discount_percentage)
WHERE NOT EXISTS (SELECT 1 FROM public.promotional_banners pb WHERE pb.title = v.title);
