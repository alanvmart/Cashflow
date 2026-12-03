# 💸 CashFlow — Telegram Mini App

Simulador moderno de **inversiones y libertad financiera** inspirado en *CashFlow 101* y *Padre Rico, Padre Pobre*, diseñado con estética de juego móvil y web (*obsidian mint*, botones táctiles 3D, ciclos macroeconómicos, bolsa con `OK4U` y splits, préstamos con tasa variable, activos trampa, IQ Financiero y Mentor «Padre Rico»).

## 🧱 Arquitectura del Monorepo

- `packages/shared` — Motor puro del juego en TypeScript (profesiones, bolsa, oportunidades, activos trampa, 25+ eventos estilo Kiyosaki, ciclos macro, préstamos variables e IQ Financiero) + tests con Vitest.
- `apps/server` — Backend con **Hono + grammY + SQLite nativo (`node:sqlite`)**, validación criptográfica HMAC-SHA256 de `initData` de Telegram, modo dev local y entrega estática de la Mini App en producción.
- `apps/web` — Frontend Mini App con **React 19 + Vite + Tailwind CSS v4 + Framer Motion** (navegación móvil con dock inferior + centro de mando de 2 columnas en escritorio).

---

## 🍓 Despliegue en Raspberry Pi con Docker + Cloudflared

La imagen está basada en `node:22-alpine` (compatible nativamente con **ARM64** en Raspberry Pi sin compilar módulos nativos) e incluye un volumen persistente de Docker (`cashflow_data`) para la base SQLite.

### 1. Clonar el repositorio en la Raspberry Pi
```bash
git clone https://github.com/alanvmart/Cashflow.git
cd Cashflow
```

### 2. Configurar variables de entorno
```bash
cp .env.example .env
nano .env
```
Completa al menos:
```env
BOT_TOKEN=123456:ABC-tu-token-de-botfather
WEBAPP_URL=https://cashflow.tudominio.com
PORT=3001
DEV_AUTH_BYPASS=false
DATABASE_PATH=/app/data/cashflow.db
```

### 3. Levantar con Docker Compose

- **Opción A — Si ya tienes `cloudflared` corriendo en tu Raspberry Pi (host/systemd):**
  ```bash
  docker compose up -d --build
  ```
  Luego apunta tu Public Hostname en Cloudflare Zero Trust (`cashflow.tudominio.com`) hacia `http://localhost:3001` (o `http://127.0.0.1:3001`).

- **Opción B — Si quieres correr `cloudflared` dentro del mismo `docker-compose.yml`:**
  Agrega tu `CLOUDFLARE_TUNNEL_TOKEN=...` en `.env` y ejecuta:
  ```bash
  docker compose --profile tunnel up -d --build
  ```
  *(En este caso apunta el Public Hostname en Cloudflare hacia `http://cashflow:3001`.)*

### 4. Verificar y actualizar
```bash
# Ver logs
docker compose logs -f cashflow

# Comprobar salud
curl http://localhost:3001/api/health

# Actualizar tras hacer cambios en GitHub
git pull && docker compose up -d --build
```

---

## 💻 Desarrollo local (sin Docker ni Telegram)

```bash
pnpm install
pnpm dev
```
- Mini App Web: `http://localhost:5173`
- API Backend: `http://localhost:3001`

### Scripts útiles
- `pnpm dev` — Desarrollo fullstack con recarga en caliente
- `pnpm build` — Compila `shared`, `server` y `web`
- `pnpm test` — Ejecuta los tests unitarios del motor del juego
- `pnpm typecheck` — Verifica tipos en todo el monorepo
