// ============================================================
// MODO DEMO / OFFLINE
// ============================================================
// Este archivo simula Firebase (Auth, Firestore y Storage) con
// localStorage para que el sitio funcione SIN Internet y SIN
// haber configurado Firebase todavía.
//
// Cómo decide:
//   - Si el SDK real de Firebase se cargó POR CDN y la config
//     de firebase-config.js fue completada -> usa FIREBASE REAL
//     (y no hace nada acá, porque firebase-config.js ya inicializó).
//   - Si el CDN está bloqueado, o la config sigue con "PEGA_TU_..."
//     -> se activa el MODO DEMO con datos guardados en el navegador.
//
// Los datos demo viven en localStorage (claves fatima_demo_*):
//   - Usuarios creados en el login de registro
//   - Un admin de prueba: el primer email de ADMIN_EMAILS / admin123
//   - Proyectos y fotos (las imágenes subidas se guardan en base64)
//
// Cuando configures Firebase real, este modo se apaga solo.
// ============================================================

(function () {
  const configValida =
    typeof firebaseConfig !== "undefined" &&
    firebaseConfig.apiKey &&
    String(firebaseConfig.apiKey).indexOf("PEGA_") !== 0;

  const sdkReal =
    typeof window.firebase !== "undefined" &&
    typeof window.firebase.initializeApp === "function";

  // Modo real: ya inicializado en firebase-config.js, no intervenir
  if (sdkReal && configValida) return;

  // ===================== MODO DEMO =====================
  window.MODO_DEMO = true;

  var CLAVE_USUARIOS = "fatima_demo_usuarios";
  var CLAVE_SESION = "fatima_demo_sesion";
  var CLAVE_IMAGENES = "fatima_demo_imagenes";

  function leer(clave, porDefecto) {
    try {
      var valor = localStorage.getItem(clave);
      return valor ? JSON.parse(valor) : porDefecto;
    } catch (e) { return porDefecto; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {
      console.error("localStorage lleno o bloqueado:", e);
    }
  }
  var usuarios = function () { return leer(CLAVE_USUARIOS, []); };

  // Una clave por colección: fatima_demo_proyectos, fatima_demo_galeria, ...
  function leerColeccion(nombre) { return leer("fatima_demo_" + nombre, []); }
  function guardarColeccion(nombre, valor) { guardar("fatima_demo_" + nombre, valor); }

  // ---- Datos de ejemplo, la primera vez ----
  var adminEmail = (typeof ADMIN_EMAILS !== "undefined" && ADMIN_EMAILS.length)
    ? ADMIN_EMAILS[0] : "admin@fatima.edu.ar";

  var listaUsuarios = usuarios();
  if (!listaUsuarios.some(function (u) { return u.email === adminEmail; })) {
    listaUsuarios.push({ email: adminEmail, password: "admin123" });
    guardar(CLAVE_USUARIOS, listaUsuarios);
  }

  if (leerColeccion("proyectos").length === 0) {
    var ejemplos = [
      { id: "demo-1", nombre: "Proyecto de Robótica", fecha: "2024-05-30",
        datos: "6° TC - Taller de robótica",
        descripcion: "Prototipo de robot seguidor de línea construido con placas Arduino.",
        imagenUrl: "ImagenesAudiosVideos/2024-05-30.jpg",
        imagenPath: "demo-1", subidoPor: adminEmail, fechaCreacion: "2024-05-30T00:00:00Z" },
      { id: "demo-2", nombre: "Feria de Ciencias - Biología", fecha: "2024-05-13",
        datos: "5° TME",
        descripcion: "Stand de ciencias con experimentos de biología.",
        imagenUrl: "ImagenesAudiosVideos/2024-05-13.jpg",
        imagenPath: "demo-2", subidoPor: adminEmail, fechaCreacion: "2024-05-13T00:00:00Z" },
      { id: "demo-3", nombre: "Feria de Ciencias - Presentación", fecha: "2023-05-30",
        datos: "Toda la escuela",
        descripcion: "Alumnos presentando sus trabajos en la Feria de Ciencias.",
        imagenUrl: "ImagenesAudiosVideos/fatima1.jpg",
        imagenPath: "demo-3", subidoPor: adminEmail, fechaCreacion: "2023-05-30T00:00:00Z" }
    ];
    guardarColeccion("proyectos", ejemplos);
  }

  if (leerColeccion("galeria").length === 0) {
    var fotos = [
      { id: "demo-g1", titulo: "Feria de Ciencias 2024", fecha: "2024-05-30",
        imagenUrl: "ImagenesAudiosVideos/2024-05-30.jpg", imagenPath: "demo-g1",
        subidoPor: adminEmail, fechaCreacion: "2024-05-30T00:00:00Z" },
      { id: "demo-g2", titulo: "Stand de Biología", fecha: "2024-05-13",
        imagenUrl: "ImagenesAudiosVideos/2024-05-13.jpg", imagenPath: "demo-g2",
        subidoPor: adminEmail, fechaCreacion: "2024-05-13T00:00:00Z" },
      { id: "demo-g3", titulo: "Alumnos de la escuela", fecha: "2023-10-13",
        imagenUrl: "ImagenesAudiosVideos/20231013_180619.jpg", imagenPath: "demo-g3",
        subidoPor: adminEmail, fechaCreacion: "2023-10-13T00:00:00Z" },
      { id: "demo-g4", titulo: "Actividades del instituto", fecha: "2023-10-13",
        imagenUrl: "ImagenesAudiosVideos/20231013_180755.jpg", imagenPath: "demo-g4",
        subidoPor: adminEmail, fechaCreacion: "2023-10-13T01:00:00Z" },
      { id: "demo-g5", titulo: "Jornada institucional", fecha: "2024-06-27",
        imagenUrl: "ImagenesAudiosVideos/2024-06-27.jpg", imagenPath: "demo-g5",
        subidoPor: adminEmail, fechaCreacion: "2024-06-27T00:00:00Z" }
    ];
    guardarColeccion("galeria", fotos);
  }

  // ---- Auth (simulada) ----
  var listenersSesion = [];

  function usuarioActual() {
    var email = localStorage.getItem(CLAVE_SESION);
    if (!email) return null;
    var encontrado = usuarios().filter(function (u) { return u.email === email; })[0];
    return encontrado ? { email: encontrado.email, uid: "demo-" + email } : null;
  }
  function emitirSesion() {
    listenersSesion.forEach(function (cb) { try { cb(usuarioActual()); } catch (e) {} });
  }
  function esEmailValido(email) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  }

  var mockAuth = {
    currentUser: null,
    onAuthStateChanged: function (cb) {
      listenersSesion.push(cb);
      cb(usuarioActual());
      return function () {};
    },
    signInWithEmailAndPassword: function (email, password) {
      email = (email || "").toLowerCase();
      var usuariosLista = usuarios();
      var existe = usuariosLista.some(function (u) { return u.email === email; });
      var ok = usuariosLista.some(function (u) {
        return u.email === email && u.password === password;
      });
      if (!ok) {
        var codigo = existe ? "auth/wrong-password" : "auth/user-not-found";
        return Promise.reject({ code: codigo, message: "Credenciales inválidas (modo demo)" });
      }
      localStorage.setItem(CLAVE_SESION, email);
      mockAuth.currentUser = usuarioActual();
      emitirSesion();
      return Promise.resolve(usuarioActual());
    },
    createUserWithEmailAndPassword: function (email, password) {
      email = (email || "").toLowerCase();
      if (!esEmailValido(email)) return Promise.reject({ code: "auth/invalid-email" });
      if (usuarios().some(function (u) { return u.email === email; })) {
        return Promise.reject({ code: "auth/email-already-in-use" });
      }
      if (!password || password.length < 6) {
        return Promise.reject({ code: "auth/weak-password" });
      }
      var lista = usuarios();
      lista.push({ email: email, password: password });
      guardar(CLAVE_USUARIOS, lista);
      localStorage.setItem(CLAVE_SESION, email);
      mockAuth.currentUser = usuarioActual();
      emitirSesion();
      return Promise.resolve(usuarioActual());
    },
    signOut: function () {
      localStorage.removeItem(CLAVE_SESION);
      mockAuth.currentUser = null;
      emitirSesion();
      return Promise.resolve();
    }
  };

  // ---- Firestore (simulada) ----
  function serverTimestamp() { return new Date().toISOString(); }

  function mockFirestore() {
    var listenersSnapshot = [];

    return {
      collection: function (nombre) {
        var clave = "fatima_demo_" + nombre;
        var datosColeccion = function () { return leer(clave, []); };
        var reemplazar = function (nuevoArr) { guardar(clave, nuevoArr); };

        function crearSnapshot() {
          var filas = datosColeccion().slice().sort(function (a, b) {
            return String(b.fechaCreacion || "").localeCompare(String(a.fechaCreacion || ""));
          });
          var docs = filas.map(function (doc) {
            return { id: doc.id, data: function () { return JSON.parse(JSON.stringify(doc)); } };
          });
          return {
            empty: docs.length === 0,
            forEach: function (fn) { docs.forEach(fn); }
          };
        }
        function emitirSnapshot() {
          listenersSnapshot.forEach(function (cb) { try { cb(crearSnapshot()); } catch (e) {} });
        }
        function onSnapshot(cb) {
          listenersSnapshot.push(cb);
          cb(crearSnapshot());
          return function () {}; // unsubscribe
        }

        return {
          orderBy: function () { return { onSnapshot: onSnapshot }; },
          add: function (datos) {
            var copia = JSON.parse(JSON.stringify(datos));
            copia.id = "d" + Date.now() + Math.floor(Math.random() * 1000);
            reemplazar(datosColeccion().concat(copia));
            emitirSnapshot();
            return Promise.resolve();
          },
          doc: function (id) {
            return {
              delete: function () {
                reemplazar(datosColeccion().filter(function (doc) { return doc.id !== id; }));
                emitirSnapshot();
                return Promise.resolve();
              }
            };
          }
        };
      }
    };
  }
  mockFirestore.FieldValue = { serverTimestamp: serverTimestamp };

  // ---- Storage (simulada, imágenes en base64) ----
  var mockStorage = {
    ref: function (ruta) {
      return {
        put: function (archivo) {
          return new Promise(function (resolver, rechazar) {
            if (typeof FileReader === "undefined") {
              rechazar(new Error("Tu navegador no soporta FileReader"));
              return;
            }
            var lector = new FileReader();
            lector.onload = function () {
              var mapa = leer(CLAVE_IMAGENES, {});
              mapa[ruta] = String(lector.result);
              guardar(CLAVE_IMAGENES, mapa);
              resolver();
            };
            lector.onerror = function () {
              rechazar(new Error("No se pudo leer la imagen"));
            };
            lector.readAsDataURL(archivo);
          });
        },
        getDownloadURL: function () {
          var url = leer(CLAVE_IMAGENES, {})[ruta];
          return url ? Promise.resolve(url)
                     : Promise.reject({ code: "storage/object-not-found" });
        },
        delete: function () {
          var mapa = leer(CLAVE_IMAGENES, {});
          if (mapa[ruta]) { delete mapa[ruta]; guardar(CLAVE_IMAGENES, mapa); }
          return Promise.resolve();
        }
      };
    }
  };

  // ---- API pública (misma forma que Firebase compat) ----
  window.firebase = {
    apps: [{}],
    initializeApp: function () { return {}; },
    auth: function () { return mockAuth; },
    firestore: mockFirestore,
    storage: function () { return mockStorage; }
  };

  console.info("Modo demo activo (sin Firebase). Usuario admin: " + adminEmail + " / admin123");
})();