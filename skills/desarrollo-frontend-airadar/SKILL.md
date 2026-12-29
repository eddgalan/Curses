---
name: desarrollo-frontend-airadar
description: Implementa, modifica y verifica pantallas, componentes y flujos web de AI Radar con datos trazables y evidencia visual. Úsalo cuando el trabajo cambie la interfaz de AI Radar.
---

# Desarrollo frontend de AI Radar

Lee `AGENTS.md` y revisa la interfaz y los contratos de datos existentes. Antes de escribir código de Next.js, lee las guías pertinentes de la versión instalada según `AGENTS.md`. Reutiliza las rutas y componentes que cubran el flujo solicitado.

## Datos y estados

- Conecta el flujo a una API real compatible con el contrato del proyecto o usa fixtures declarados. Para cada flujo, registra el endpoint y el entorno que verificaste, o la ruta del fixture y cómo activarlo. Identifica el modo fixture en la interfaz cuando pueda confundirse con datos reales.
- Mantén los fixtures deterministas y con la misma forma que la respuesta real. Actívalos explícitamente. Un fallo de red o del servidor debe activar el estado de error y conservar el origen de datos configurado.
- En las vistas que cargan datos, implementa y verifica carga, éxito con datos, vacío y error. Si hay filtros, distingue la falta de datos de una búsqueda sin coincidencias. Si se puede recuperar el flujo, ofrece una acción como reintentar o limpiar los filtros. Una respuesta fallida debe mostrar error y una respuesta exitosa sin resultados debe mostrar vacío.

## Verificación en navegador

- Ejecuta la interfaz y comprueba el flujo principal y sus estados con Playwright cuando esté disponible. Verifica como mínimo un tamaño móvil y uno de escritorio. Comprueba que los controles sigan siendo utilizables, que el contenido sea legible y que no haya recortes, superposiciones ni desplazamiento horizontal involuntario.
- Recorre el flujo con el teclado. Comprueba orden de tabulación, foco visible, nombres accesibles, etiquetas de formularios, estructura semántica y contraste. Comprueba que las actualizaciones y los errores relevantes se anuncien a las tecnologías de asistencia cuando corresponda.
- Revisa la consola al cargar y al interactuar. Corrige los errores y advertencias del flujo normal, incluidas las excepciones sin capturar y los avisos de hidratación. En el escenario de error provocado, verifica que la respuesta fallida prevista se gestione y que no aparezcan errores inesperados.
- Guarda capturas reales del resultado en móvil y escritorio, y de los estados visuales que el cambio introduzca o modifique. Usa el entorno y los datos verificados para tomarlas. Adjunta o enlaza las capturas e indica ruta, estado, dimensiones y origen de datos.

Al entregar, indica qué flujos y estados comprobaste y el resultado de consola y accesibilidad. Si una comprobación o captura queda pendiente, identifica el bloqueo concreto y marca la validación como incompleta.
