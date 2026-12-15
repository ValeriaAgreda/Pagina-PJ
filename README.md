# PJ Services

Sitio en React con un servidor Node.js y Express. Las cotizaciones se validan en el navegador y en el servidor con las mismas reglas de shared/quote.js. Nodemailer las envía a info@pjservices-srl.com por SMTP.

## Desarrollo local

Usa Node.js 22.12 o superior y npm desde la raíz del proyecto.

1. Ejecuta npm ci.
2. Si falta backend/.env, copia backend/.env.example a backend/.env y completa las credenciales SMTP.
3. Ejecuta npm run dev y abre http://localhost:5173. Vite redirige las solicitudes de /api al puerto 3000.

## Producción

Ejecuta npm run build y luego npm start. El servidor backend/src/server.js sirve frontend/dist y la API en el mismo puerto. Para Docker usa el archivo .env de la raíz y sigue [la guía de despliegue](DEPLOY_HOSTINGER.md).

- GET /api/health comprueba que el servidor responde.
- POST /api/quotes valida la solicitud y envía el correo. Las cotizaciones no se almacenan en el servidor.
