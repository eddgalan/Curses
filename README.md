# AI Radar

AI Radar es el proyecto práctico del curso avanzado de Codex. Organiza noticias de IA,
herramientas, papers, repositorios y lanzamientos para que quienes construyen productos con IA
puedan decidir qué vale la pena probar. Cada señal registra qué pasó, la fuente y su evidencia,
el impacto estimado, una acción sugerida y el estado de verificación. Confirmar un anuncio en su
fuente primaria y validar técnicamente lo anunciado son pasos distintos.

El repositorio implementa la investigación asistida por Codex, las capturas diarias en JSON,
la consulta local, una API con persistencia en Supabase y un dashboard en español. También
incluye la configuración documentada para desplegar en Vercel. Las recopilaciones semanales,
la programación de escrituras, la CLI independiente `airadar` y la integración con Dekk
siguen pendientes o forman parte de la visión del curso.

## Cómo funciona AI Radar

1. **Seleccionar fuentes.** Codex lee las filas activas de la tabla **AI Radar Resources** en
   Notion mediante MCP. Tras una lectura completa, actualiza `config/resources.json`. Si falla
   el acceso, el flujo usa la última caché válida disponible. Si carece de fuentes utilizables,
   recurre a la búsqueda web abierta y registra el origen de las fuentes utilizadas.
2. **Investigar y validar.** La skill `ai-radar-news` consulta fuentes oficiales, repositorios
   técnicos, comunidades y medios especializados. Puede distribuir esos grupos entre subagentes
   cuando la sesión permite delegar. Consolida coberturas del mismo evento y prioriza novedad,
   impacto, evidencia y utilidad práctica. Si se solicita guardar, crea o actualiza la captura
   `data/daily/YYYY-MM-DD.json` según el [contrato diario](docs/daily-signals-contract.md).
   La fecha del archivo indica cuándo se recopiló la información en `America/Mexico_City`;
   cada noticia conserva su propia fecha.
3. **Consultar o persistir.** El script de Python consulta las capturas locales y devuelve JSON.
   Para persistir un día en Supabase, el script de Node.js valida la captura y, con `--apply`,
   la envía a `POST /api/daily-snapshots`. La API guarda la revisión, las señales y sus fuentes
   en una sola transacción. Reenviar el mismo contenido recupera el recibo de la revisión existente.
4. **Mostrar el ranking.** La página `/` de Next.js lee desde el servidor la revisión más reciente
   de cada fecha en Supabase. El navegador recibe los campos del ranking para buscar y filtrar.
   En modo `fixtures`, el servidor usa las capturas JSON locales o incluidas en el despliegue.
   El ranking predeterminado ordena por impacto y fecha de la noticia.

### Servicios y herramientas

| Servicio o herramienta | Para qué se usa y cómo se conecta |
| --- | --- |
| **Codex CLI y app de escritorio** | Entornos de trabajo del curso. Codex aplica las reglas de `AGENTS.md`, ejecuta las skills, investiga en la web y usa conectores según los permisos de la sesión. El dashboard funciona por su cuenta como aplicación Next.js. |
| **Notion** | Catálogo editorial de fuentes. La tabla contiene el nombre, la categoría, la URL y el indicador de actividad de cada fuente. Codex la consulta mediante el conector o el servidor MCP oficial con OAuth. |
| **MCP (Model Context Protocol)** | Conecta Codex con herramientas externas. En el flujo diario da acceso al catálogo de Notion. El plugin de Supabase se usa para tareas de desarrollo, como comprobar el proyecto y revisar el estado de sus migraciones. |
| **Web y repositorios externos** | Aportan evidencia para las señales. Codex consulta anuncios, documentación, papers y publicaciones de repositorios como GitHub. |
| **Git y GitHub** | Versionan el código, el contrato, las skills y las capturas incluidas en el repositorio. GitHub contiene el historial del curso y los pull requests. Una rama revisada puede servir de origen para un despliegue de Vercel. |
| **Supabase (PostgreSQL)** | Conserva las revisiones en `ai_radar.runs`, las señales ordenadas en `ai_radar.signals` y sus fuentes en `ai_radar.sources`. Next.js se conecta desde el servidor al pooler de transacciones mediante TLS y un usuario de base de datos con permisos acotados. |
| **Vercel** | Plataforma prevista para alojar el dashboard y las rutas API de Next.js. Compila el repositorio y proporciona las variables de servidor del entorno de despliegue. La carga de las capturas en Supabase se ejecuta por separado. |
| **Next.js, React y Tailwind CSS** | Next.js App Router sirve la página y la API en Node.js. React implementa la interfaz, y Tailwind CSS se procesa con PostCSS. |
| **Node.js, npm, Ajv y Python** | Node.js 24 ejecuta la aplicación y los scripts. npm instala dependencias y ejecuta tareas. Ajv comprueba el esquema JSON. Python 3.9 o posterior ejecuta la consulta local y reutiliza el validador de Node.js. |
| **Herramientas de pruebas** | `node:test` y `unittest` cubren la validación, la API, el ranking y las consultas locales. La skill de frontend usa Playwright para verificar la interfaz cuando está disponible. |

[Catálogo de fuentes de Notion](https://app.notion.com/p/43e7760b19598130abdffc2ba0af3cfa) ·
[Conexión de Notion con Codex](docs/notion-mcp.md) ·
[Configuración de Supabase](#development-setup) · [Configuración de Vercel](#vercel-configuration)

## Cómo se desarrolló el proyecto con Codex

El curso empezó por definir el producto y las reglas en [`AGENTS.md`](AGENTS.md).
Luego se estructuró la captura diaria, se creó la skill de investigación, se añadió una consulta
local para reutilizar datos guardados y se practicó la investigación con subagentes. Los siguientes
ejercicios trataron objetivos persistentes y modo rápido, conectaron Notion mediante MCP,
añadieron persistencia relacional en Supabase y construyeron el dashboard con la app de Codex.
Después se preparó la configuración de Vercel. El historial de Git registra explícitamente
`/goal` y `/fast` en el commit `87bc8bf` y `/mcp` en `bb93e3b`.

### Comandos de la sesión de Codex

Escribe los comandos con `/` en el cuadro de conversación de Codex. En la CLI interactiva,
`codex` abre la sesión y `/` muestra los comandos disponibles. La app de escritorio puede
ofrecer controles equivalentes. La disponibilidad depende del cliente, la versión, el modelo
y la configuración de la cuenta.

| Comando | Qué hace y cómo se aplica en AI Radar |
| --- | --- |
| `/plan [petición]` | Activa el modo de planificación. Ejemplo — `/plan Diseña la persistencia diaria y define cómo comprobar los reintentos`. |
| `/model` | Elige el modelo y, cuando esté disponible, el esfuerzo de razonamiento. Sirve para ajustar la sesión a una tarea como revisar la arquitectura o editar documentación. |
| `/goal <objetivo>` | Fija una meta persistente para el hilo. Incluye un criterio observable, por ejemplo `/goal Implementa la validación diaria y termina cuando pase npm test`. En la CLI, `/goal` muestra la meta y `/goal edit`, `/goal pause`, `/goal resume` y `/goal clear` permiten gestionarla. |
| `/fast` | Activa o desactiva el nivel de servicio rápido cuando el modelo lo ofrece. Ajusta la velocidad de la sesión. |
| `/skills` | Muestra las skills disponibles para seleccionar una. También puedes escribir `$ai-radar-query` en la petición. |
| `/permissions` | Abre el selector de permisos de la sesión. En AI Radar sirve para revisar los límites antes de editar archivos o usar herramientas externas. |
| `/mcp` | Lista las herramientas MCP disponibles. `/mcp verbose` muestra detalles de los servidores. Consulta la guía de Notion para autorizar el conector. |
| `/init` | Genera un borrador de `AGENTS.md` en un proyecto que comienza. AI Radar ya incluye sus instrucciones versionadas. |
| `/status` y `/compact` | Inspecciona la configuración y el contexto disponible con `/status`. Usa `/compact` para resumir una conversación larga y liberar espacio de contexto. |
| `/subagents` | Permite inspeccionar o cambiar al hilo de un subagente existente en clientes compatibles. La investigación por grupos de fuentes puede aprovechar esa delegación. |
| `/diff` y `/review` | Muestra los cambios del árbol de trabajo o pide una revisión de código antes de integrar una modificación. |

[Referencia oficial de comandos de Codex CLI](https://developers.openai.com/codex/cli/slash-commands)

### Skills de AI Radar

Una skill es un flujo reutilizable definido en un archivo `SKILL.md`, con un nombre, una
descripción que orienta cuándo aplicarla e instrucciones para la tarea. Si la sesión la tiene
cargada, Codex puede activarla por la descripción de la tarea o mediante una mención con `$`.
Este repositorio versiona sus definiciones en `skills/`. Para que Codex las descubra desde
una copia nueva del repositorio, puedes enlazar sus carpetas desde `.agents/skills/` o referir
a Codex al `SKILL.md` correspondiente en la petición.

| Skill | Cuándo usarla |
| --- | --- |
| [`ai-radar-news`](skills/ai-radar-news/SKILL.md) | Investigar novedades, verificar fuentes y crear una captura diaria si se solicita guardarla. |
| [`ai-radar-query`](skills/ai-radar-query/SKILL.md) | Consultar señales ya guardadas por fecha, cantidad y orden mediante el script local de Python. |
| [`guardar-senales-airadar`](skills/guardar-senales-airadar/SKILL.md) | Validar una captura existente, mostrar el conteo y persistirla en Supabase cuando se pide el guardado. |
| [`desarrollo-frontend-airadar`](skills/desarrollo-frontend-airadar/SKILL.md) | Desarrollar y comprobar la interfaz con datos trazables, estados de carga y error, accesibilidad y evidencia visual. |

La skill local `guardar-semanales-airadar` describe un flujo futuro. La versión del
repositorio documentada aquí todavía carece del script `save-weekly` que requiere esa skill.
[Documentación oficial de skills](https://developers.openai.com/codex/skills)

### Permisos y credenciales

- **Permisos de Codex.** El sandbox determina qué archivos, procesos y conexiones puede usar
  la sesión. La política de aprobación controla cuándo se puede solicitar una excepción y
  quién la revisa. `/permissions` muestra las opciones disponibles y `/status` ayuda a
  confirmar la configuración activa. La lectura, la edición en el espacio de trabajo y
  el acceso a la red dependen del perfil efectivo.
- **Permisos de Notion.** OAuth autoriza la cuenta y el espacio de trabajo. Para leer las
  fuentes, esa cuenta también debe tener acceso a la tabla **AI Radar Resources**.
- **Permisos de la API y de Supabase.** Los clientes presentan `AIRADAR_WRITE_TOKEN` en las
  cuatro rutas API protegidas, incluidas las de lectura. El servidor autentica por separado
  su conexión a Postgres con el rol restringido. El dashboard público presenta los campos
  del ranking. Guarda los secretos en la configuración del entorno o en `.env.local`.
- **Permisos de despliegue.** Usa las variables del entorno correspondiente en Vercel.
  Preview y producción deben contar con credenciales propias cuando ambos tengan acceso a
  la API. La configuración de infraestructura y las pruebas remotas siguen el procedimiento
  de autorización del proyecto.

[Documentación oficial de permisos de Codex](https://developers.openai.com/codex/agent-approvals-security) ·
[Plantilla de variables de entorno](.env.example)

### Comandos del repositorio y de integración

Ejecuta los comandos locales desde la raíz con Node.js 24. La consulta y las pruebas de
Python requieren Python 3.9 o posterior.

| Comando de terminal | Para qué sirve |
| --- | --- |
| `npm ci` | Instala las dependencias fijadas en `package-lock.json`. |
| `AIRADAR_RANKING_MODE=fixtures npm run dev` | Inicia el dashboard local con las capturas del repositorio. Abre `http://localhost:3000/`. Con las variables de Supabase configuradas, `npm run dev` usa la base de datos por defecto. |
| `python3 scripts/query-signals.py --day 2026-10-22 --limit 3 --sort impact --order desc` | Consulta hasta tres señales del día indicado y ordena por impacto descendente. |
| `npm run save-daily -- --day 2026-12-22` | Valida la captura y muestra su fecha y conteo en local. Añade `--apply` para enviarla a la API configurada en `AIRADAR_API_URL`, con el token del entorno, cuando se haya solicitado persistirla. |
| `npm test` | Ejecuta las pruebas Node.js del repositorio mediante `node --test`. |
| `python3 -m unittest discover -s tests -p 'test_*.py'` | Ejecuta las pruebas del script de consulta local. |
| `npm run build` y `npm start` | Compila Next.js con webpack e inicia localmente el resultado de producción, en ese orden. |
| `codex mcp list` | Lista los servidores MCP configurados en la CLI. |
| `codex mcp add notion --url https://mcp.notion.com/mcp` | Registra el servidor MCP oficial de Notion si todavía falta en la configuración. |
| `codex mcp login notion` | Inicia el flujo OAuth para el servidor registrado. |

[Guía de autorización y verificación de Notion](docs/notion-mcp.md)

## Referencia técnica

## Problem

The pace of artificial intelligence generates too much noise:

- repeated launches across multiple sources,
- repos that seem important but have no adoption,
- demos without sufficient documentation,
- papers without practical examples,
- tools with real impact mixed with marketing.

AI Radar should help separate noise from useful signals.

## Target Product

By the end of the course, AI Radar should be able to:

- collect AI news from selected sources,
- normalize news, repos, papers, and products,
- detect duplicates and similar news,
- group signals by topic,
- rank by novelty, impact, evidence, and actionability,
- generate practical guides to decide what to try,
- expose results in a dashboard,
- save traces of decisions and validations,
- deploy with controlled infrastructure.

## Daily Research Snapshots

`data/daily/` holds local snapshots under the [daily contract](docs/daily-signals-contract.md).
The checked-in examples include 2026-10-22 and 2026-12-22. `lib/` contains the shared
Draft 2020-12 validator, daily persistence logic, and API handler. `scripts/` holds the local
commands, `app/api/` holds the Next.js route, `supabase/migrations/` holds the database
migration, and `tests/` holds the Node and Python checks.

Install dependencies with Node.js 24. The read-only query command also uses Python 3.9 or later.

```bash
npm ci
python3 scripts/query-signals.py --day 2026-10-22 --limit 3 --sort impact --order desc
npm run save-daily -- --day 2026-12-22
```

Both commands validate the snapshot against the full contract and check the filename against
its capture date. They default to today in `America/Mexico_City`. A missing date fails with a JSON
error. The query can read another directory via `--data-dir PATH`. It sorts before applying the
limit, preserving ties in file order. `--sort` accepts `news_date` (default), `impact`, `title`, or
`original`. `--order` accepts `asc` or `desc` (default). Impact ranks
`high > medium_high > medium > low`. The default limit is 5. The query outputs the complete
selected signals with totals and query parameters.

The `ai-radar-query` skill reads local snapshots. The `ai-radar-news` skill collects fresh
research and saves it locally. It reads the active sources in Notion and caches the last complete
read in `config/resources.json`. The skill reports which sources it used when Notion is unavailable.
[AI Radar Resources](https://app.notion.com/p/43e7760b19598130abdffc2ba0af3cfa)

See the [Notion MCP setup and verification guide](docs/notion-mcp.md) to authorize Codex,
check live source access, or troubleshoot an authentication loop.

## Daily Persistence

`npm run save-daily -- --day YYYY-MM-DD` prints the capture date and signal count without network
access. For an explicitly requested Supabase save, add `--apply` to submit that snapshot through the
API. The [guardar-senales-airadar skill](skills/guardar-senales-airadar/SKILL.md) follows this
workflow. If the API receipt is missing, keep the local snapshot and retry with the same file and
date.

`POST /api/daily-snapshots` accepts a complete daily snapshot and requires
`Authorization: Bearer <token>`. It returns `{ id, created, date, signal_count }` with `201` for a
new revision or `200` for an identical retry. The fingerprint ignores `saved_at` and object key
order, and preserves signal order. A change in content or signal order creates a new revision.
Each revision is stored in `ai_radar.runs`, its ordered signals in `ai_radar.signals`, and
each signal's sources in `ai_radar.sources`. The transaction commits all three together.
Errors return `401` for invalid
credentials, `400` for malformed JSON, `422` for contract violations, or `503` when storage fails.

### Radar API

All three routes use the same `Authorization: Bearer <AIRADAR_WRITE_TOKEN>` header as the
snapshot write endpoint.

- `POST /api/radar/import-daily` takes `{"date":"2026-12-22"}`. It validates the deployed
  `data/daily/YYYY-MM-DD.json` file and returns the same receipt and `201` or `200` status as
  the snapshot write endpoint. A missing file returns `404` and an invalid file returns `422`.
  A deployment can import files that were included in its build.
- `GET /api/radar/signals?date=2026-12-22&count=5&corder=desc&status=primary_source_confirmed&tag=models`
  returns `{ signals }`, with `run_id`, capture `date`, `position`, and the full `signal` in each
  result. Filters are optional. The query uses the revision with the latest `saved_at` for each
  capture date. `count` defaults to 5 and accepts 1 to 100. `corder` accepts `asc` or `desc`
  (default) for news date. `status` filters verification and `tag` matches an optional tag exactly.
- `GET /api/radar/runs?date=2026-12-22` returns `{ runs }` with metadata and signal counts for
  every revision on that date. Omit `date` to list all revisions, newest capture date first.

### Ranking dashboard

The Spanish-language dashboard is available at `/`. The Next.js page in `app/` reads the
latest saved revision for each capture date from `ai_radar.runs`, `ai_radar.signals`, and
`ai_radar.sources` on the server. The browser receives the ranking fields used by the dashboard.
Search matches signal titles and tags. Filters use the capture date and the reference URL's
domain. The capture count and summary reflect all filtered results before pagination. The default order is impact descending,
then news date descending, with eight signals per page.

Use Node.js 24 and run the dashboard locally from the repository root.

```bash
npm ci
AIRADAR_RANKING_MODE=fixtures npm run dev
```

Open `http://localhost:3000/`. Fixture mode reads and validates the dated files in
`data/daily/` and is labeled in the dashboard. To use Supabase, run `npm run dev` with
`SUPABASE_DATABASE_URL` and `SUPABASE_DATABASE_CA` set as described below and leave
`AIRADAR_RANKING_MODE` unset or set it to `supabase`. The dashboard shows an error with a retry
action if the configured source fails.

The development and build scripts use Next.js with webpack to process Tailwind CSS through
PostCSS.

### Development setup

1. Use the existing Supabase project `My Org / ai-radar` (ref `vxfjwkmbihmvzenjjbfq`).
   Verify the project ref and run `SELECT 1` with the Supabase plugin before changing the database.
   Check the database history and apply pending migrations in `supabase/migrations/` in order.
   Keep `ai_radar` outside the Supabase Data API's exposed schemas.
2. In an approved Postgres admin session, create the API login with
   `CREATE ROLE ai_radar_api LOGIN INHERIT IN ROLE ai_radar_writer;` and set its generated
   password interactively with `\password ai_radar_api` in `psql`. The inherited role grants
   select and insert on the three daily tables.
3. Set `SUPABASE_DATABASE_URL` to the shared transaction pooler's URL (port 6543) with username
   `ai_radar_api.<project-ref>`. Set `SUPABASE_DATABASE_CA` to the PEM certificate from Supabase
   Database Settings. It also accepts a single line with literal `\n` separators. The server
   validates TLS and disables prepared statements. Set `AIRADAR_WRITE_TOKEN` to a generated secret.
   Run `npm run dev` to start
   the local server. Set `AIRADAR_API_URL=http://localhost:3000` and the same
   `AIRADAR_WRITE_TOKEN` for the local caller. Remote API URLs use HTTPS. See
   [the environment template](.env.example). Use environment variables or a local `.env.local`
   file for values. Vercel Preview and its secrets require separate approval.
   For Data API checks, use the project URL in `SUPABASE_URL` and its publishable key in
   `SUPABASE_API_KEY`. The Next.js write route connects through `SUPABASE_DATABASE_URL`.
4. After approval for a remote test, submit a synthetic snapshot through the API and verify the
   revision and signal count in Supabase. Retry in parallel to verify the UUID and row count.
   Send changed content to verify a second revision, then simulate a signal insertion failure
   and check that the transaction leaves no partial rows.

Run the local checks from the repository root.

```bash
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
npm run build
```

### Vercel configuration

Use the **Next.js** preset, the repository root, and **Node.js 24.x**. Set the install command
to `npm ci` and the build command to `npm run build` (`next build --webpack`). Leave the output
directory on the framework default. For a Git deployment, use the `codex` branch or the branch
that contains the reviewed AI Radar commit.

Set these server-side variables in the Vercel project's **Production** environment.

| Variable | Value |
| --- | --- |
| `SUPABASE_DATABASE_URL` | Secret. Supabase transaction pooler URL on port `6543` with the restricted `ai_radar_api.<project-ref>` login described above. |
| `SUPABASE_DATABASE_CA` | Supabase database CA in PEM format. Vercel can store it with real line breaks or as one line with literal `\n` separators. |
| `AIRADAR_WRITE_TOKEN` | Secret. Generated bearer token for all four API routes, including the two GET routes. Give the same environment-specific token to authorized callers. |
| `AIRADAR_RANKING_MODE` | Optional. Leave unset or set to `supabase` for live data. Use `fixtures` to display the snapshots included in the build. |

Keep credentials out of Git and `NEXT_PUBLIC_` variables. Use separate database credentials and
tokens for any Preview environment that needs API access. Set `AIRADAR_API_URL` in the calling
script or automation. `SUPABASE_URL` and `SUPABASE_API_KEY` are for separate Data API checks.

The dashboard at `/` serves ranking fields without authentication, so confirm those fields are
intended for public access. Verify both Supabase migrations and the restricted login before
releasing. Once an authorized deployment is available, check that `/` displays live data and
that the API rejects unauthenticated requests and accepts an authenticated read. Snapshots in
`data/daily/` are packaged with the build. Loading them into Supabase is a separate import.

## Pending Work

Weekly collections remain planned. Historical imports, scheduled writes, and production promotion
require separate approval.

## Target Stack

The stack should be kept simple so the course focus is Codex, not the framework.

- Frontend: HTML, CSS, TailwindCSS and JavaScript.
- Domain: reusable JavaScript modules.
- CLI: `airadar` for internal project commands.
- Local automation: Node.js scripts.
- Agent-friendly project: Dekk when there are commands that both humans and agents should use.
- API: Next.js App Router on the Node.js runtime, with Vercel Preview planned.
- Local data: fixtures and snapshots before connecting external services.
- Database: Supabase when the local contract is already working.
- QA: `node:test` for domain and Playwright when there's a visual interface.
- Final demo: programmatic video with project evidence.

## Initial Rules For Codex

Before implementing, Codex must distinguish:

- product vision,
- current state of the repository,
- technical decisions made,
- pending decisions,
- security boundaries.

Codex must not invent files, commands, services, or integrations as if they already existed.
