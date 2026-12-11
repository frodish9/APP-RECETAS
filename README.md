# RecetaLink

**Tu recetario personal y editorial para guardar recetas de Instagram, TikTok, YouTube, Facebook, X, Pinterest y blogs de cocina — sin cuentas, sin contraseñas y listo para cocinar en el móvil o en el ordenador.**

---

## ¿Qué puedes hacer con RecetaLink?

- **Importar enlaces en segundos:** pega el enlace de cualquier reel, vídeo o blog de cocina. RecetaLink detecta automáticamente de qué red social viene y extrae ingredientes, cantidades, pasos y tiempos.
- **3 ejemplos de prueba rápida en 1 clic:** prueba la app nada más abrirla sin buscar enlaces.
- **Asistente anti-bloqueo:** si Instagram o Facebook piden iniciar sesión para leer una publicación, la app te abre una cajita sencilla donde solo tienes que copiar y pegar la descripción del post.
- **Funciona gratis y sin claves (API keys):** trae un motor culinario propio integrado. Si algún día quieres potenciarlo con **Google Gemini** u **OpenAI**, puedes introducir tu clave desde el botón **Ajustes** (⚙️) dentro de la propia app, sin tocar código.
- **Cocina paso a paso sin distracciones:**
  - Cambia el número de raciones (`−` / `+`) y las cantidades se recalculan automáticamente con fracciones limpias (`½`, `¼`, `1 ½`).
  - Marca los ingredientes que ya tienes preparados.
  - Temporizadores integrados en cada paso con aviso sonoro.
  - **Modo Cocina a pantalla completa** con letra grande y pantalla siempre encendida en el móvil.
  - Edita cualquier receta o crea tus recetas familiares desde cero.
- **Lista de la compra inteligente:** agrupa los ingredientes por pasillos del supermercado, suma cantidades repetidas y te deja copiar la lista en 1 clic lista para pegar en **WhatsApp**.
- **Tus recetas siempre tuyas:** todo se guarda automáticamente en tu navegador y puedes descargar o restaurar una **copia de seguridad `.json`** cuando quieras.
- **Instalable en tu móvil (PWA):** puedes añadirla a la pantalla de inicio de tu iPhone o Android como si fuera una app de la tienda.

---

## Cómo arrancarla en tu ordenador (sin saber programar)

Solo necesitas instalar un programa gratuito llamado **Node.js** una única vez.

### Paso 1 — Instalar Node.js
1. Entra en [https://nodejs.org](https://nodejs.org) y descarga la versión recomendada (**LTS**).
2. Instálala pulsando «Siguiente» hasta terminar (como cualquier otro programa).

### Paso 2 — Descargar RecetaLink
1. En la página de este repositorio en GitHub, pulsa el botón verde **Code** y elige **Download ZIP**.
2. Descomprime la carpeta en tu ordenador (por ejemplo, en el Escritorio).

### Paso 3 — Abrir y encender la app
1. Abre la carpeta que descomprimiste:
   - **En Windows:** haz clic derecho dentro de la carpeta y elige **Abrir en Terminal**.
   - **En Mac:** abre la app **Terminal**, escribe `cd ` (con un espacio al final), arrastra la carpeta dentro de la ventana y pulsa Enter.
2. Escribe este comando la primera vez para instalar todo lo necesario y pulsa **Enter**:
   ```bash
   npm install
   ```
3. Cuando termine (tarda unos 30 segundos), arranca RecetaLink escribiendo:
   ```bash
   npm run dev
   ```
4. Abre tu navegador (Chrome, Safari o Edge) y entra en:
   ```text
   http://localhost:5173
   ```

¡Listo! Ya puedes importar recetas, cocinar y usar tu lista de la compra.

---

## Cómo subirla a Internet gratis para usarla siempre desde tu móvil

### Opción 1 (Recomendada): Vercel (gratis, instantánea y siempre despierta)
1. Entra en [https://vercel.com](https://vercel.com) con tu cuenta de **GitHub**.
2. Pulsa **Add New…** → **Project**.
3. Busca tu repositorio **APP-RECETAS** y pulsa **Import**.
4. No hace falta cambiar ningún ajuste (ya incluye `vercel.json` y los endpoints `/api/*` configurados). Pulsa **Deploy**.
5. En 1 minuto tendrás tu enlace `https://...vercel.app` siempre activo.

### Opción 2: Render (plan gratuito)
1. Entra en [https://render.com](https://render.com) con tu cuenta de **GitHub**.
2. Pulsa **New +** → **Web Service** y selecciona **APP-RECETAS**.
3. Rellena únicamente estos dos campos:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Elige el plan **Free** y pulsa **Create Web Service**.

### Instalarla en tu móvil como app (PWA)
- **En Android (Chrome):** abre tu enlace, pulsa el botón **Instalar app** arriba a la derecha (o el menú `⋮` → *Añadir a la pantalla de inicio*).
- **En iPhone (Safari):** abre tu enlace, pulsa el botón **Compartir** (cuadrado con flecha hacia arriba) y toca **Añadir a pantalla de inicio**.

---

## Opciones avanzadas (totalmente opcionales)

- **Activar Google Gemini u OpenAI:** no hace falta tocar ningún archivo. Pulsa el icono de engranaje **⚙️ Ajustes** dentro de la app, elige el proveedor y pega tu API key.
- **Mejorar vídeos con `yt-dlp`:** si ejecutas la app en tu ordenador o servidor y tienes instalado `yt-dlp`, RecetaLink lo usará automáticamente cuando haga falta leer metadatos de vídeos.
- **Variables de entorno en servidor:** puedes copiar `.env.example` como `.env` si deseas guardar claves en el servidor (nunca subas `.env` a GitHub).
- **Base de datos en la nube (futuro):** el archivo `supabase/schema.sql` incluye un esquema completo con políticas de seguridad RLS por si algún día decides añadir cuentas de usuario en Supabase.

---

## Comandos útiles de verificación

```bash
npm run typecheck   # Comprueba que no haya errores de tipos
npm test            # Ejecuta los tests automáticos con Vitest
npm run build       # Compila la app lista para subir a Internet
npm start           # Arranca la versión compilada de producción
```
