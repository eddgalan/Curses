---
name: guardar-senales-airadar
description: Preview or save a validated AI Radar daily JSON snapshot to Supabase. Use when asked to guardar or persist a specific day of AI Radar signals in Supabase.
---

# Guardar señales diarias de AI Radar

Trabaja desde la raíz de AI Radar. Usa el archivo existente en `data/daily/YYYY-MM-DD.json`.

1. Ejecuta `npm run save-daily -- --day YYYY-MM-DD` para validar el archivo y obtener la fecha y el conteo. Si no se indicó una fecha, omite `--day` para usar el día actual en Ciudad de México. Si falta el archivo o es inválido, reporta el error y detén el envío.
2. Cuando el usuario haya pedido guardar en Supabase, ejecuta `npm run save-daily -- --day YYYY-MM-DD --apply` con la fecha de la vista previa. Usa `AIRADAR_API_URL` y `AIRADAR_WRITE_TOKEN` de la configuración del cliente. Mantén el token fuera del chat y de los archivos versionados.
3. Informa por separado el archivo local y el resultado en Supabase. Incluye el ID del recibo y si se creó una revisión o se recuperó una existente. Si la API no confirma el guardado, conserva el archivo y comunica el mismo comando de reintento.
