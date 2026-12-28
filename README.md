# Open DayCare

UI de la guardería Sala Soles construida con Next.js (App Router) a partir de los mockups de `references/`. Usa datos ficticios: no hay autenticación ni base de datos.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19
- TypeScript
- Tailwind CSS v4 (vía `@tailwindcss/turbopack`)
- Fuentes Fredoka y Nunito con `next/font/google`

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Sirve el build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Typecheck (no hay script para esto) |

## Rutas

| Ruta | Pantalla |
| --- | --- |
| `/` | Feed (home) |
| `/kids` | Directorio de niños |
| `/kids/[id]` | Perfil de un niño |

Pendientes: avisos, mi cuenta, login, crear publicación y detalle de publicación.

## Estructura

- `app/` — rutas y estilos globales (`app/(app)/` es el shell con sidebar)
- `components/ui/` — shell compartido (sidebar, top bar, drawer, íconos)
- `components/home/`, `components/kids/` — piezas de cada pantalla
- `data/mock.ts` — todos los datos ficticios
- `references/` — mockups y capturas de diseño (fuente de verdad visual)
- `specs/` — specs de cada feature

No hay tests ni CI.

## Invitaciones y activación (SPEC 14)

Para probar el flujo real de invitación y activación de padres:

- En Supabase Auth: proveedor **Email** habilitado y **Confirm email** desactivado (para que `signUp` devuelva sesión inmediata).
- En `.env.local` (gitignored), además de las variables de Supabase:
  - `RESEND_API_KEY`: clave de Resend.
  - `RESEND_FROM_EMAIL`: remitente, p. ej. `OpenDayCare <onboarding@resend.dev>` para pruebas.
  - `APP_URL`: origen usado en el enlace del correo, p. ej. `http://localhost:3000`.
- Con `onboarding@resend.dev` Resend solo entrega a la dirección dueña de la cuenta; para otros destinatarios se requiere un dominio verificado. Ninguna de estas variables lleva `NEXT_PUBLIC_`.
