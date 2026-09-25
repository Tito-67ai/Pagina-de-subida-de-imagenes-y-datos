// ============================================================
// CONFIGURACIÓN DE FIREBASE
// ============================================================
// Pasos (solo se hace una vez):
//   1) Entrar a https://console.firebase.google.com y crear un proyecto
//   2) En la página del proyecto: agregar una "Web App" (ícono </>)
//      y copiar acá abajo el objeto "firebaseConfig" que te muestra
//   3) Menú Authentication -> Sign-in method -> habilitar "Email/Password"
//   4) Menú Firestore Database -> Crear base de datos
//   5) Menú Storage -> Crear almacenamiento
//   6) En Authentication -> Users -> "Add user": crear acá los usuarios
//      (por ejemplo el del admin y los de los alumnos)
// ============================================================

const firebaseConfig = {
  apiKey: "PEGA_TU_API_KEY",
  authDomain: "PEGA_TU_AUTH_DOMAIN",
  projectId: "PEGA_TU_PROJECT_ID",
  storageBucket: "PEGA_TU_STORAGE_BUCKET",
  messagingSenderId: "PEGA_TU_MESSAGING_SENDER_ID",
  appId: "PEGA_TU_APP_ID"
};

// Emails con rol de administrador:
// son los únicos que pueden subir y borrar proyectos.
// Deben coincidir EXACTAMENTE con usuarios creados en Firebase Authentication.
const ADMIN_EMAILS = [
  "admin@fatima.edu.ar"
];

// ============================================================
// INICIALIZACIÓN AUTOMÁTICA
// Solo se activa cuando el archivo fue configurado de verdad
// (no quedaron los valores de ejemplo "PEGA_TU_...").
// ============================================================
(function () {
  const estaConfigurado =
    typeof firebaseConfig !== "undefined" &&
    firebaseConfig.apiKey &&
    String(firebaseConfig.apiKey).indexOf("PEGA_") !== 0;

  if (estaConfigurado && typeof firebase !== "undefined" &&
      typeof firebase.initializeApp === "function" && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
})();
