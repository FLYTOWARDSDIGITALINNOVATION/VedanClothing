vb# Backend configuration

Forgot-password emails require SMTP settings in `backend/.env`:

| Variable | Description |
| --- | --- |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP port (465 for implicit TLS, or 587 for STARTTLS) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password or provider app password |
| `SMTP_FROM` | Optional sender address; defaults to `SMTP_USER` |
| `FRONTEND_URL` | Frontend origin, for example `http://localhost:3000` |

The emailed reset link expires after 30 minutes and can be used once. If SMTP is not configured, the forgot-password form displays an explicit configuration error.

## Free WhatsApp cart sharing

Set the store's WhatsApp number in **Admin → Store Settings**, including the country code (digits only, for example `919876543210`). The cart's **Order via WhatsApp** button opens a pre-filled message with item details, prices, and image links. The customer reviews and sends it in WhatsApp; this click-to-chat flow does not use the paid WhatsApp Business API.
