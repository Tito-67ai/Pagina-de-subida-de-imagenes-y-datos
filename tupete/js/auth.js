// ============================================================
// PROTECCIÓN DE PÁGINAS + MENÚ DE SESIÓN
// Se incluye en todas las páginas. Si no hay sesión iniciada,
// redirige automáticamente a la página de login.
// ============================================================

(function () {
  const PAGINA_LOGIN = "InstitutoFatimaLogin.html";

  // Devuelve true si el email tiene rol de administrador
  window.esUsuarioAdmin = function (email) {
    if (typeof ADMIN_EMAILS === "undefined") return false;
    return ADMIN_EMAILS.includes((email || "").toLowerCase());
  };

  document.addEventListener("DOMContentLoaded", function () {
    // Marcar como activo el link de la página actual en el menú
    marcarLinkActivo();

    if (!window.firebase || firebase.apps.length === 0) {
      console.error("Firebase no está cargado. Revisá los <script> antes de auth.js");
      return;
    }

    firebase.auth().onAuthStateChanged(function (usuario) {
      if (!usuario) {
        // Sin sesión -> fuera de acá
        window.location.href = PAGINA_LOGIN;
        return;
      }
      agregarMenuSesion(usuario);
    });
  });

  // Pone la clase "active" en el link de la página donde estás
  function marcarLinkActivo() {
    const pagActual = location.pathname.split("/").pop();
    document.querySelectorAll(".navbar-nav .nav-link").forEach(function (enlace) {
      if (enlace.getAttribute("href") === pagActual) enlace.classList.add("active");
    });
  }

  // Agrega el email del usuario y el botón "Cerrar sesión" al menú
  function agregarMenuSesion(usuario) {
    const nav = document.querySelector(".navbar-nav");
    if (!nav || document.getElementById("nav-sesion")) return;

    const esAdmin = window.esUsuarioAdmin(usuario.email);

    const li = document.createElement("li");
    li.id = "nav-sesion";
    li.className = "nav-item d-flex align-items-center ms-lg-3";
    li.innerHTML =
      '<span class="usuario-email navbar-text fw-semibold">' +
      '<i class="bi bi-person-circle me-1"></i>' + usuario.email +
      (esAdmin ? ' <span class="badge text-bg-success">admin</span>' : "") +
      "</span>" +
      '<a href="#" id="btn-cerrar-sesion" class="nav-link" title="Cerrar sesión">' +
      '<i class="bi bi-box-arrow-right me-1"></i>Salir</a>';
    nav.appendChild(li);

    document.getElementById("btn-cerrar-sesion").addEventListener("click", function (e) {
      e.preventDefault();
      firebase.auth().signOut().then(function () {
        window.location.href = PAGINA_LOGIN;
      });
    });

    // Avisa al resto de los scripts (por ejemplo proyectos.js) quién entró
    document.dispatchEvent(new CustomEvent("sesion-iniciada", {
      detail: { email: usuario.email, esAdmin: esAdmin }
    }));
  }
})();