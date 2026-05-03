import nodemailer from 'nodemailer';

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  return transporter;
};

export const sendMail = async ({ to, subject, html, text }) => {
  const t = getTransporter();
  if (!t) {
    if (process.env.NODE_ENV !== 'test') console.warn('[mail] SMTP no configurado, email omitido');
    return null;
  }
  return t.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html
  });
};

export const sendVerificationCode = async (to, code) => {
  return sendMail({
    to,
    subject: 'Codigo de verificacion BildyApp',
    text: `Tu codigo de verificacion es: ${code}`,
    html: `<p>Tu codigo de verificacion es: <b>${code}</b></p>`
  });
};
