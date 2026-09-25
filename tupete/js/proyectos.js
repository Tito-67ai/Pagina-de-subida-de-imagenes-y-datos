// ============================================================
// PROYECTOS DINÁMICOS
// - Todos los usuarios logueados ven la lista de proyectos
// - Solo los administradores pueden subir y borrar proyectos
// Las imágenes se guardan en Firebase Storage y los datos
// (nombre, fecha, datos, descripción) en Firestore.
// ============================================================

(function () {
  let db = null;
  let storage = null;
  let esAdmin = false;
  let yaPreparado = false;

  document.addEventListener("DOMContentLoaded", function () {
    // Solo actúa en la página de proyectos
    if (!document.getElementById("lista-proyectos")) return;

    if (!window.firebase || firebase.apps.length === 0) {
      console.error("Firebase no está cargado. Revisá los <script> del HTML.");
      return;
    }

    db = firebase.firestore();
    storage = firebase.storage();

    // Si la sesión ya está resuelta, preparar; si no, esperar el evento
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

    escucharProyectos();

    if (esAdmin) {
      const zona = document.getElementById("zona-admin");
      if (zona) zona.style.display = "block";
      conectarFormulario();
    }
  }

  // ------------------- LISTA DE PROYECTOS -------------------

  function escucharProyectos() {
    db.collection("proyectos")
      .orderBy("fechaCreacion", "desc")
      .onSnapshot(function (snapshot) {
        const contenedor = document.getElementById("lista-proyectos");
        if (!contenedor) return;

        contenedor.innerHTML = "";

        if (snapshot.empty) {
          contenedor.innerHTML =
            '<p class="sin-proyectos">Todavía no hay proyectos subidos.</p>';
          return;
        }

        snapshot.forEach(function (doc) {
          contenedor.appendChild(crearTarjeta(doc.id, doc.data()));
        });
      }, function (error) {
        console.error("Error al leer proyectos:", error);
      });
  }

  function crearTarjeta(id, proyecto) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-proyecto";

    let htmlImagen = "";
    if (proyecto.imagenUrl) {
      htmlImagen = '<img src="' + proyecto.imagenUrl + '" alt="' + escapar(proyecto.nombre) + '">';
    }

    tarjeta.innerHTML =
      htmlImagen +
      '<div class="tarjeta-cuerpo">' +
        '<h3>' + escapar(proyecto.nombre) + '</h3>' +
        (proyecto.fecha ? '<p class="tarjeta-fecha">📅 ' + escapar(proyecto.fecha) + '</p>' : "") +
        (proyecto.datos ? '<p class="tarjeta-datos">' + escapar(proyecto.datos) + '</p>' : "") +
        (proyecto.descripcion ? '<p class="tarjeta-descripcion">' + escapar(proyecto.descripcion) + '</p>' : "") +
      '</div>';

    if (esAdmin) {
      const btnBorrar = document.createElement("button");
      btnBorrar.className = "btn-borrar";
      btnBorrar.textContent = "Eliminar";
      btnBorrar.addEventListener("click", function () {
        borrarProyecto(id, proyecto);
      });
      tarjeta.appendChild(btnBorrar);
    }

    return tarjeta;
  }

  function borrarProyecto(id, proyecto) {
    if (!confirm("¿Seguro que querés eliminar el proyecto \"" + proyecto.nombre + "\"?")) return;

    db.collection("proyectos").doc(id).delete()
      .then(function () {
        // Si hay imagen en Storage, también se borra
        if (proyecto.imagenPath && storage) {
          return storage.ref(proyecto.imagenPath).delete();
        }
      })
      .catch(function (error) {
        console.error("Error al borrar:", error);
        alert("No se pudo eliminar el proyecto: " + error.message);
      });
  }

  // ------------------- FORMULARIO DE SUBIDA (ADMIN) -------------------

  function conectarFormulario() {
    const form = document.getElementById("form-proyecto");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const nombre = document.getElementById("proyecto-nombre").value.trim();
      const fecha = document.getElementById("proyecto-fecha").value;
      const datos = document.getElementById("proyecto-datos").value.trim();
      const descripcion = document.getElementById("proyecto-descripcion").value.trim();
      const archivo = document.getElementById("proyecto-imagen").files[0];
      const mensaje = document.getElementById("mensaje-subida");

      if (!nombre || !archivo) {
        mostrarMensaje(mensaje, "Completá al menos el nombre y la imagen.", true);
        return;
      }

      const usuario = firebase.auth().currentUser;
      if (!usuario) return;

      const boton = form.querySelector("button[type=submit]");
      boton.disabled = true;
      mostrarMensaje(mensaje, "Subiendo imagen...", false);

      // 1) Subir la imagen a Storage
      const ruta = "proyectos/" + Date.now() + "_" + archivo.name.replace(/\s+/g, "_");
      const tarea = storage.ref(ruta).put(archivo);

      tarea.then(function () {
        // 2) Obtener la URL pública de la imagen
        return storage.ref(ruta).getDownloadURL();
      }).then(function (url) {
        // 3) Guardar los datos del proyecto en Firestore
        return db.collection("proyectos").add({
          nombre: nombre,
          fecha: fecha,
          datos: datos,
          descripcion: descripcion,
          imagenUrl: url,
          imagenPath: ruta,
          subidoPor: usuario.email,
          fechaCreacion: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () {
        form.reset();
        mostrarMensaje(mensaje, "¡Proyecto subido con éxito!", false);
      }).catch(function (error) {
        console.error(error);
        mostrarMensaje(mensaje, "Error al subir: " + error.message, true);
      }).finally(function () {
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
