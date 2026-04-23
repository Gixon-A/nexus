
## Instalación

```bash
npm install
npm install chart.js
npm install hbs

```

## Ejecutar en desarrollo

```bash
npm run start:dev
```

## Rutas principales

- `GET /` → redirige a `/login` o `/home`
- `GET /login` → formulario de login
- `POST /auth/attempt` → login desde formulario
- `POST /auth/login` → login JSON
- `GET /auth/me` → usuario autenticado
- `GET /home` → página protegida
- `GET /logout` → cerrar sesión

