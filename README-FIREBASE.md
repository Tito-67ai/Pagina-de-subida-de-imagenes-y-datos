# Guía de instalación: Login y Proyectos con Firebase

## Qué se agregó

| Archivo | Para qué sirve |
|---|---|
| `js/firebase-config.js` | Configuración de Firebase + lista de emails administradores |
| `js/demo-firebase.js` | Modo demo offline (simula Firebase sin internet) |
| `js/auth.js` | Protege todas las páginas (si no hay sesión, manda al login) y agrega "Cerrar sesión" al menú |
| `js/proyectos.js` | Muestra los proyectos guardados y permite al admin subir/borrar |
| `js/galeria.js` | Galería dinámica: fotos con título/fecha, subir y borrar como admin |
| `InstitutoFatimaLogin.html` | Página de inicio de sesión y registro |
| `vendor/bootstrap/` | Bootstrap 5.3 descargado local (funciona sin internet) |
| `css/fatima-tema.css` | Tema marrón institucional para Bootstrap |

**Cómo funciona:**
- Cualquier página abre el login si no iniciaste sesión.
- Los usuarios normales ven todo el sitio.
- Los emails que estén en la lista `ADMIN_EMAILS` (en `js/firebase-config.js`) ven además el formulario para subir proyectos en la página **Proyectos**, con nombre, fecha, datos, descripción e imagen. También pueden borrar proyectos.

---

## ⚡ Modo demo (sin Firebase todavía) — podés empezar YA

Mientras no configures Firebase (o si estás en un lugar donde Firebase está
bloqueado), el sitio usa automáticamente un **modo demo** que guarda los datos
en el navegador (localStorage):

- **Admin de prueba:** el primer email de `ADMIN_EMAILS` con contraseña `admin123`
  (por defecto `admin@fatima.edu.ar` / `admin123`).
- Los usuarios que registres quedan guardados en ese navegador.
- Los proyectos que subas (imagen + datos) también quedan guardados localmente.
- Al abrir el login verás un cartel amarillo indicando que estás en modo demo.

> El modo demo se apaga solo cuando completás la configuración real de Firebase.

---

## Paso 1 para modo real — Crear el proyecto en Firebase (una sola vez)

1. Entrá a https://console.firebase.google.com con una cuenta de Google.
2. **Agregar proyecto** → ponle un nombre (ej: `instituto-fatima`) → podés desactivar Google Analytics → **Crear**.
3. Dentro del proyecto, tocá el ícono **</> (Web)** para agregar una Web App.
   - Nombre: `pagina-fatima` → **Registrar app**.
   - Te muestra un objeto `firebaseConfig`. **Copialo.**

## Paso 2 — Pegar la configuración

Abrí `tupete/js/firebase-config.js` y reemplazá los valores de ejemplo por los tuyos:

```js
const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

Y en `ADMIN_EMAILS` poné el email del administrador (el tuyo):

```js
const ADMIN_EMAILS = [
  "tuteo@fatima.edu.ar"
];
```

## Paso 3 — Habilitar Authentication

1. Menú lateral: **Authentication** → **Comencemos**.
2. Pestaña **Sign-in method** → habilitá **Email/Password** → Guardar.
3. Pestaña **Users** → **Add user**: creá acá las cuentas
   (ej: el email del admin y los de los alumnos, con su contraseña).

> Los usuarios también pueden registrarse solos desde la página de login
> ("Registrate acá"), pero el rol de **admin** solo lo tienen los emails
> que pongas en `ADMIN_EMAILS`.

## Paso 4 — Crear Firestore Database

1. Menú lateral: **Firestore Database** → **Crear base de datos**.
2. Elegí ubicación (la sugerida está bien) → modo **producción** → Crear.
3. Pestaña **Rules**, reemplazá todo por esto y publicá:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email in ['admin@fatima.edu.ar'];
    }
  }
}
```

> Reemplazá `admin@fatima.edu.ar` por el email de tu admin (el que pusiste en `ADMIN_EMAILS`).

## Paso 5 — Crear Storage

1. Menú lateral: **Storage** → **Comencemos** → aceptar las reglas por defecto.
2. Pestaña **Rules**, dejalas así:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.auth.token.email in ['admin@fatima.edu.ar'];
    }
  }
}
```

> Se agregó `firebase-rules.txt` en la carpeta del proyecto con ambas reglas
> listas para copiar y pegar.

## Paso 6 — Probar

Las imágenes usan rutas relativas, así que con cualquier servidor anda:

- **Con VS Code:** instalá la extensión **Live Server** y abrí la carpeta del
  proyecto (`tupete`) → clic derecho sobre `InstitutoFatima.html` →
  *Open with Live Server*.
- O con Python: `python -m http.server 5500` desde la carpeta `tupete`
  y entrar a `http://localhost:5500/InstitutoFatima.html`.

Flujo de prueba:
1. Abrís cualquier página → te redirige al login.
2. Iniciás sesión con el usuario admin creado en el Paso 3.
3. En **Proyectos** aparece el formulario "Subir nuevo proyecto".
4. Completás nombre, fecha, datos, descripción, elegís una imagen → **Guardar proyecto**.
5. El proyecto aparece en la grilla para todos los usuarios logueados.

## Notas de seguridad y consejos

- La protección es a nivel de Firebase: sin sesión no se puede leer la base de
  datos ni subir archivos (las reglas de los pasos 4 y 5).
- Ocultar un botón con CSS/JS no es seguridad real; la seguridad real son las
  reglas de Firestore/Storage, que ya exigen estar logueado.
- Si querés más admins, agregá sus emails a `ADMIN_EMAILS`.
- **Importante:** los datos del modo demo (usuarios, proyectos e imágenes) viven
  solo en ese navegador y NO se transfieren a Firebase. Cuando configures el modo
  real vas a empezar con los proyectos que subiste desde la consola de Firebase.
- Los archivos CSS viejos (`InstitutoFatima*.css`) se eliminaron: el estilo ahora
  está centralizado en `css/fatima-tema.css` + Bootstrap.
- Tuve que hacer un fix importante: antes **nunca se llamaba a
  `firebase.initializeApp()`**, así que Firebase ni siquiera arrancaba. Ahora
  `firebase-config.js` lo hace automáticamente cuando la configuración es real.
