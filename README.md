# 🛒 K&A Market

🚀 **K&A Market** es un **e-commerce fullstack**  desarrollado como proyecto de portafolio personal, con una visión clara de producto escalable y monetizable en el futuro.
Incluye una experiencia completa de compra para usuarios finales y un dashboard administrativo para la gestión del negocio.

🌍 **Demo en producción:**  
👉 https://kya-market.vercel.app/

---

🚀 Descripción del proyecto

K&A Market simula una tienda online moderna, enfocada en buenas prácticas de desarrollo frontend y backend, optimización de rendimiento y una arquitectura preparada para crecer.

El proyecto está pensado no solo como demostración técnica, sino como una base sólida para un producto real, con integraciones clave como pagos en línea, manejo de imágenes en la nube y análisis de ventas.

## ✨ Características principales

 Usuario

- 🔐 Autenticación de usuarios
- ⭐ Sistema de reviews
- 📲 Carrito de compras
- 💳 Pasarela de pagos con Stripe
- 🔍 Filtros por categoría
- 📱 Diseño responsive
- 🚫 Manejo de estados nulos
- ✔ Optimización de imágenes
- 🔎 Búsqueda por nombre

Dashboard Admin

- 🛍️ CRUD de productos
- 📊 Dashboard administrativo con gráficas
- 📈 Visualización de métricas y ventas

---

## 🧰 Tecnologías utilizadas

### Frontend
<p align="left">
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind" />
</p>

- Next.js
- React
- TypeScript
- Tailwind CSS

---

### Backend
<p align="left">
  <img src="https://skillicons.dev/icons?i=nodejs,mongodb,prisma" />
</p>

- Prisma ORM
- MongoDB
- API Routes (Next.js)

---

### Servicios y herramientas
<p align="left">
  <img src="https://skillicons.dev/icons?i=stripe,vercel,git,github" />
</p>

- Stripe (pagos)
- Cloudinary (gestión de imágenes)
- Git + Conventional Commits
- Deploy en Vercel
- Arquitectura preparada para escalar

---

✔ Buenas prácticas aplicadas

- Tipado estricto con TypeScript
- Eliminación de React.FC para un tipado más explícito
- Componentes reutilizables y desacoplados
- Commits semánticos (feat, fix, refactor, chore)
- Manejo seguro de datos nulos
- Optimización de carga de imágenes
- Código legible y mantenible

---

📦 Instalación y uso local
# Clonar repositorio
git clone https://github.com/Rob-Dev007/kya-market.git

# Entrar al proyecto
cd kya-market

# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev

###Configura tus variables de entorno (.env) para:

-MongoDB
-Stripe
-Cloudinary

---

## 🧪 Calidad

### Tests

```bash
npm test                  # unitarios: funciones puras y wrappers, sin base de datos
npm run test:integration  # integración contra un MongoDB efímero (mongodb-memory-server)
npm run test:all          # ambos
npm run test:coverage     # con cobertura
```

Los tests de integración levantan un replica set de MongoDB en memoria y crean los índices con `prisma db push`. No necesitan ninguna base de datos ni variable de entorno. La primera ejecución descarga el binario de `mongod` (unos 100 MB) a `~/.cache/mongodb-binaries`.

Los tests van junto al código: `*.test.ts` para los unitarios y `*.int.test.ts` para los de integración.

### CI

En cada PR y en cada push a `main`, GitHub Actions ejecuta tres jobs en paralelo:

- lint, typecheck y tests unitarios
- tests de integración
- build de producción, sin secretos

La versión de Node sale de `.nvmrc`.

### Monitorización de errores (Sentry)

Sentry está desactivado mientras no se defina el DSN. Para activarlo, configura en Vercel:

| Variable | Para qué |
| --- | --- |
| `NEXT_PUBLIC_SENTRY_DSN` | Activa el envío de errores desde el navegador y el servidor. No es secreta. |
| `SENTRY_AUTH_TOKEN` | Sube los source maps en el build. Es secreta: configúrala solo en el entorno de build. |
| `SENTRY_ORG`, `SENTRY_PROJECT` | Indican a qué proyecto se suben los source maps. |

No se envían cookies, cabeceras de autenticación, firmas de Stripe, IPs ni emails. Del usuario solo se envía el id.

---

📌 Convención de commits

Este proyecto sigue Conventional Commits, por ejemplo:

- feat(cart): agrega lógica de carrito de compras
- fix(product-card): gestiona datos nulos y agrega imagen fallback
- refactor(null-data): remueve React.FC y mejora espaciado en título
- chore(favicon): actualiza favicon del proyecto

Esto facilita el mantenimiento, escalabilidad y trabajo en equipo.

---

🎯 Objetivo del proyecto

Este proyecto fue desarrollado con énfasis en:

- ✅ Buenas prácticas de React y Next.js
- 🧩 Componentes reutilizables
- 🧠 Manejo correcto de estados nulos
- ⚙️ Tipado estricto con TypeScript
- 🧹 Código limpio y mantenible
- 📝 Commits semánticos (Conventional Commits)

---

## 👨‍💻 Autor

**Roberto Antonio Paredes Camacho**  
Desarrollador Web Fullstack

- 🌐 Portafolio: *(próximamente)*
- 💼 LinkedIn: *(opcional)*
- 🐙 GitHub: https://github.com/Rob-Dev007

---

## 🖼️ Capturas de pantalla

### 🏠 Home
![Home](./public/screenshots/kya-market-home.png)

### 📦 Página de producto
![Producto](./public/screenshots/kya-market-product.png)

### 🛒 Carrito
![Carrito](./public/screenshots/kya-market-shopping-cart.png)

### 🛠️ Dashboard Admin
![Dashboard](./public/screenshots/kya-market-dashboard-admin.png)

---

## Notas técnicas

- Next.js fue actualizado para garantizar compatibilidad con el entorno de deploy.

---

⭐ Si este proyecto te resulta interesante, no dudes en dejar una estrella.
