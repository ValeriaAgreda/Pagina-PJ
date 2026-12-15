import { normalizeField, fieldError } from '../../shared/quote.js';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"],
    },
  },
}));
app.use(cors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

const quoteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Has enviado varias solicitudes. Espera 15 minutos antes de intentarlo nuevamente.' },
});

const quoteFields = [
  ['name', 'Nombre'], ['company', 'Empresa'], ['phone', 'Teléfono'], ['email', 'Correo'],
  ['origin', 'Origen'], ['destination', 'Destino'], ['cargoType', 'Tipo de carga'],
  ['incoterm', 'Incoterm'], ['volume', 'Volumen'], ['weight', 'Peso'],
  ['estimatedDeliveryDate', 'Fecha estimada de entrega'],
];

const clean = (value) => String(value ?? '').trim();
const escapeHtml = (value) => clean(value).replace(/[&<>'"]/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
})[character]);

app.post('/api/quotes', quoteLimiter, async (req, res, next) => {
  try {
    if (clean(req.body.website)) {
      return res.status(201).json({ message: 'Solicitud enviada correctamente.' });
    }
    const quote = {};
    for (const [key, label] of quoteFields) {
      quote[key] = normalizeField(key, req.body[key]);
      const error = fieldError(key, quote[key]);
      if (error) return res.status(400).json({ message: label + ': ' + error });
    }

    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      throw new Error('Falta configurar SMTP_HOST, SMTP_USER o SMTP_PASS.');
    }
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT ?? 587),
      secure: Number(SMTP_PORT ?? 587) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    const rows = quoteFields.map(([key, label]) =>
      `<tr><th style="padding:8px 12px;text-align:left;background:#f4f6f8">${label}</th><td style="padding:8px 12px">${escapeHtml(quote[key])}</td></tr>`,
    ).join('');

    await transporter.sendMail({
      from: SMTP_FROM ?? SMTP_USER,
      to: 'info@pjservices-srl.com',
      replyTo: quote.email,
      subject: `Nueva solicitud de cotización — ${quote.company}`,
      text: quoteFields.map(([key, label]) => `${label}: ${quote[key]}`).join('\n'),
      html: `<h2>Nueva solicitud de cotización</h2><table style="border-collapse:collapse">${rows}</table>`,
    });
    return res.status(201).json({ message: 'Solicitud enviada correctamente.' });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Backend funcionando correctamente.' });
});

const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
app.use(express.static(frontendDist));
app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));

app.use((_req, res) => res.status(404).json({ message: 'Ruta no encontrada.' }));
app.use((error, _req, res, _next) => {
  console.error('Error procesando la solicitud:', error.message);
  res.status(500).json({ message: 'Error interno del servidor.' });
});
