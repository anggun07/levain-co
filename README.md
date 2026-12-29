# Levain & Co

Sistem pemesanan menu berbasis QR Code untuk Levain & Co.

## Struktur

- `frontend/` — Next.js App Router, TypeScript, komponen UI, dan typed API client.
- `backend/` — Laravel API dengan pemisahan Controller, Service, Model, dan Request.

## Menjalankan project

```bash
cd backend
composer install
php artisan migrate --seed
php artisan serve

cd ../frontend
npm install
npm run dev
```

