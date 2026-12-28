-- Catálogo base de servicios (idempotente).
-- Las sucursales, productos y promociones reales se dan de alta desde el panel de administración.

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
