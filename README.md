# 🏠 Family Tracker

Seguimiento de hábitos diarios para toda la familia.

## Despliegue rápido en Vercel

### Prerrequisitos
- [Node.js](https://nodejs.org/) v18+ instalado
- Cuenta en [GitHub](https://github.com)
- Cuenta en [Vercel](https://vercel.com) (gratis, puedes entrar con GitHub)

### Paso 1 — Preparar el proyecto local

```bash
# Descomprime el ZIP y entra a la carpeta
cd family-tracker

# Instala dependencias
npm install

# Prueba en local (opcional)
npm run dev
# Abre http://localhost:3000
```

### Paso 2 — Subir a GitHub

```bash
# Inicializa Git
git init
git add .
git commit -m "Family Tracker v1"

# Crea un repo en github.com/new (nombre: family-tracker)
# Luego conecta y sube:
git remote add origin https://github.com/TU_USUARIO/family-tracker.git
git branch -M main
git push -u origin main
```

### Paso 3 — Deploy en Vercel

1. Ve a [vercel.com/new](https://vercel.com/new)
2. Selecciona **Import Git Repository**
3. Elige el repo `family-tracker`
4. Vercel detecta Next.js automáticamente — haz clic en **Deploy**
5. En ~60 segundos tendrás tu URL: `family-tracker-xxxxx.vercel.app`

### Paso 4 — Dominio personalizado (opcional)

En el dashboard de Vercel → Settings → Domains → agrega tu dominio.

---

## Notas técnicas

- Los datos se guardan en `localStorage` del navegador de cada dispositivo
- No requiere base de datos ni backend
- Funciona offline después de la primera carga
- Responsive: se adapta a celular y desktop

## Stack

- Next.js 14 (App Router)
- React 18
- Recharts (gráficas)
- TypeScript
