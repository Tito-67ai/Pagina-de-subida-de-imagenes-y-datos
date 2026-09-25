// ============================================================
// GALERÍA DINÁMICA
// - Todos los usuarios logueados ven las fotos subidas
// - Solo los administradores pueden subir y borrar fotos
// Las imágenes se guardan en Firebase Storage y los datos
// (título, fecha) en Firestore, colección "galeria".
// ============================================================

(function () {
  let db = null;
  let storage = null;
  let esAdmin = false;
  let yaPreparado = false;

  document.addEventListener("DOMContentLoaded", function () {
    // Solo actúa en la página de galería
    if (!document.getElementById("lista-galeria")) return;

    if (!window.firebase || firebase.apps.length === 0) {
      console.error("Firebase no está cargado. Revisá los <script> del HTML.");
      return;
    }

    db = firebase.firestore();
    storage = firebase.storage();

    const usuario = firebase.auth().currentUser;
    if (usuario) {
      prepararPagina(usuario);
    } else {
      document.addEventListener("sesion-iniciada", function (e) {
        esAdmin = e.detail.esAdmin;
        prepararPagina({ email: e.detail.email });
      });
    }
  });

  function prepararPagina(usuario) {
    if (yaPreparado) return;
    yaPreparado = true;

    esAdmin = window.esUsuarioAdmin(usuario.email);

    escucharFotos();

    if (esAdmin) {
      const zona = document.getElementById("zona-admin");
      if (zona) zona.style.display = "block";
      conectarFormulario();
    }
  }

  // ------------------- LISTA DE FOTOS -------------------

  function escucharFotos() {
    db.collection("galeria")
      .orderBy("fechaCreacion", "desc")
      .onSnapshot(function (snapshot) {
        const contenedor = document.getElementById("lista-galeria");
        if (!contenedor) return;

        contenedor.innerHTML = "";

        if (snapshot.empty) {
          contenedor.innerHTML =
            '<p class="sin-fotos">Todavía no hay fotos subidas.</p>';
          return;
        }

        snapshot.forEach(function (doc) {
          contenedor.appendChild(crearFoto(doc.id, doc.data()));
        });
      }, function (error) {
        console.error("Error al leer la galería:", error);
      });
  }

  function crearFoto(id, foto) {
    const col = document.createElement("div");
    col.className = "col-md-4 col-sm-6 col-foto";

    let subtitulo = "";
    if (foto.titulo || foto.fecha) {
      let texto = "";
      if (foto.titulo) texto += escapar(foto.titulo);
      if (foto.fecha) texto += (texto ? "<br>" : "") + '<span class="foto-fecha">📅 ' + escapar(foto.fecha) + "</span>";
      subtitulo = '<figcaption class="text-center small mt-1">' + texto + "</figcaption>";
    }

    col.innerHTML =
      "<figure class=\"mb-0\">" +
        '<a href="' + escapar(foto.imagenUrl) + '" target="_blank" rel="noopener">' +
          '<img src="' + escapar(foto.imagenUrl) + '" alt="' + escapar(foto.titulo || "Foto de la galería") + '">' +
        "</a>" +
        subtitulo +
      "</figure>";

    if (esAdmin) {
      const btnBorrar = document.createElement("button");
      btnBorrar.className = "btn-borrar";
      btnBorrar.textContent = "Eliminar";
      btnBorrar.setAttribute("aria-label", "Eliminar foto");
      btnBorrar.addEventListener("click", function () {
        borrarFoto(id, foto);
      });
      col.appendChild(btnBorrar);
    }

    return col;
  }

  function borrarFoto(id, foto) {
    if (!confirm("¿Seguro que querés eliminar esta foto" +
        (foto.titulo ? ' ("' + foto.titulo + '")' : "") + "?")) return;

    db.collection("galeria").doc(id).delete()
      .then(function () {
        if (foto.imagenPath && storage) {
          return storage.ref(foto.imagenPath).delete();
        }
      })
      .catch(function (error) {
        console.error("Error al borrar:", error);
        alert("No se pudo eliminar la foto: " + error.message);
      });
  }

  // ------------------- FORMULARIO DE SUBIDA (ADMIN) -------------------

  function conectarFormulario() {
    const form = document.getElementById("form-foto");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const titulo = document.getElementById("foto-titulo").value.trim();
      const fecha = document.getElementById("foto-fecha").value;
      const archivo = document.getElementById("foto-imagen").files[0];
      const mensaje = document.getElementById("mensaje-subida");

      if (!titulo || !archivo) {
        mostrarMensaje(mensaje, "Completá al menos el título y elegí una imagen.", true);
        return;
      }

      const usuario = firebase.auth().currentUser;
      if (!usuario) return;

      const boton = form.querySelector("button[type=submit]");
      boton.disabled = true;
      mostrarMensaje(mensaje, "Subiendo imagen...", false);

      // 1) Subir la imagen a Storage
      const ruta = "galeria/" + Date.now() + "_" + archivo.name.replace(/\s+/g, "_");

      storage.ref(ruta).put(archivo)
        .then(function () {
          // 2) Obtener la URL pública de la imagen
          return storage.ref(ruta).getDownloadURL();
        })
        .then(function (url) {
          // 3) Guardar los datos en Firestore
          return db.collection("galeria").add({
            titulo: titulo,
            fecha: fecha,
            imagenUrl: url,
            imagenPath: ruta,
            subidoPor: usuario.email,
            fechaCreacion: firebase.firestore.FieldValue.serverTimestamp()
          });
        })
        .then(function () {
          form.reset();
          mostrarMensaje(mensaje, "¡Foto subida con éxito!", false);
        })
        .catch(function (error) {
          console.error(error);
          mostrarMensaje(mensaje, "Error al subir: " + error.message, true);
        })
        .finally(function () {
          boton.disabled = false;
        });
    });
  }

  function mostrarMensaje(elemento, texto, esError) {
    if (!elemento) return;
    elemento.textContent = texto;
    elemento.className = esError ? "mensaje-error" : "mensaje-ok";
  }

  // Evita HTML inyectado en los textos
  function escapar(texto) {
    const div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
  }
})();