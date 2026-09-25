// ============================================================
// CARRUSELES DE PROYECTOS ESTUDIANTILES (por año)
// ============================================================
// JavaScript puro, sin librerías externas. Se engancha
// automáticamente a TODOS los .carrusel que encuentre en la
// página, así que cada bloque de año funciona solo.
//
// Las imágenes van una al lado de la otra, sin espacios ni
// bordes. Cada clic en una flecha (o el avance automático)
// mueve la tira UN ancho de imagen hacia la izquierda o hacia
// la derecha, nunca un cambio brusco de una a otra.
//
// Para agregar un año nuevo (por ejemplo 2027-2028):
//   1) Copiá un <div class="col-12 bloque-anio"> del HTML.
//   2) Cambiá las imágenes, el título y el href del botón a
//      proyectos-2027-2028.html.
//   3) Creá la página proyectos-2027-2028.html.
// No hace falta tocar este archivo ni el CSS.
//
// Qué hace cada carrusel:
//   - arrastrar con el mouse y deslizar con el dedo
//   - flechas izquierda / derecha
//   - puntitos indicadores (● ○ ○)
//   - avance automático cada 5 s, que se pausa al pasar el
//     mouse, al usar las flechas o al arrastrar, y se
//     reanuda 10 s después de la última interacción.
// ============================================================

(function () {
  const INTERVALO_AUTOPLAY = 5000;
  const PAUSA_TRAS_INTERACCION = 10000;

  const carruseles = [];

  function reducirMovimiento() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function crearCarrusel(carrusel) {
    const pista = carrusel.querySelector(".carrusel-pista");
    if (!pista) return;

    const originales = Array.prototype.slice.call(pista.querySelectorAll(".carrusel-slide"));
    if (originales.length === 0) return;

    const total = originales.length;
    const btnAnterior = carrusel.querySelector(".carrusel-flecha--anterior");
    const btnSiguiente = carrusel.querySelector(".carrusel-flecha--siguiente");
    const contenedorIndicadores = carrusel.querySelector(".carrusel-indicadores");

    // Se repiten las imágenes al final de la pista para que el
    // desplazamiento nunca tenga un final: al llegar al último
    // clon se vuelve al inicio sin que se note el salto.
    originales.forEach(function (img) {
      const clon = img.cloneNode(true);
      clon.setAttribute("aria-hidden", "true");
      pista.appendChild(clon);
    });

    let posicion = 0; // en imágenes completas
    let paso = 1;
    let temporizador = null;
    let reanudarEn = 0;
    let animando = false;
    let volverA = null;
    let arrastrando = false;
    let inicioX = 0;
    let inicioPosicion = 0;
    let desplazamiento = 0;

    // ---------- medidas ----------
    function medir() {
      const ancho = pista.querySelector(".carrusel-slide");
      paso = ancho ? ancho.getBoundingClientRect().width : carrusel.clientWidth;
    }

    function indiceVisible() {
      const i = Math.round(posicion);
      return ((i % total) + total) % total;
    }

    // ---------- posición e indicadores ----------
    function posicionar() {
      pista.style.transform = "translate3d(" + -posicion * paso + "px, 0, 0)";
      const activo = indiceVisible();
      Array.prototype.forEach.call(puntos(), function (punto, i) {
        const esActivo = i === activo;
        punto.classList.toggle("activo", esActivo);
        punto.setAttribute("aria-current", esActivo ? "true" : "false");
      });
    }

    function puntos() {
      return contenedorIndicadores
        ? carrusel.querySelectorAll(".carrusel-indicador")
        : [];
    }

    function crearIndicadores() {
      if (!contenedorIndicadores) return;
      contenedorIndicadores.innerHTML = "";
      for (let i = 0; i < total; i++) {
        const punto = document.createElement("button");
        punto.type = "button";
        punto.className = "carrusel-indicador";
        punto.setAttribute("aria-label", "Ir a la imagen " + (i + 1));
        punto.addEventListener("click", function () {
          irA(i);
          pausarPorInteraccion();
        });
        contenedorIndicadores.appendChild(punto);
      }
    }

    // ---------- movimiento ----------
    function animarHacia(destino, alTerminar) {
      animando = true;
      volverA = alTerminar || null;
      posicion = destino;
      posicionar();
    }

    function terminarAnimacion() {
      animando = false;
      if (volverA === null) return;
      const destino = volverA;
      volverA = null;
      // Salto invisible: se reposiciona sin transición en el
      // mismo lugar visual (empieza otra vez el ciclo).
      carrusel.classList.add("sin-transicion");
      posicion = destino;
      posicionar();
      void pista.offsetWidth; // fuerza el reflow
      carrusel.classList.remove("sin-transicion");
    }

    // Mueve la tira una imagen hacia un lado. Si el destino cae
    // en la parte repetida de la pista, al terminar vuelve al
    // lugar equivalente del principio.
    function mover(direccion) {
      if (animando) return;
      const destino = posicion + direccion;
      let reinicio = null;
      if (destino >= total || destino < 0) {
        reinicio = destino - Math.floor(destino / total) * total;
      }
      animarHacia(destino, reinicio);
    }

    function irA(indice) {
      if (animando) return;
      const actual = indiceVisible();
      const distancia = indice - actual;
      if (distancia === 0) return;
      animarHacia(posicion + distancia, null);
    }

    pista.addEventListener("transitionend", terminarAnimacion);

    // ---------- avance automático ----------
    function detener() {
      if (temporizador) {
        clearInterval(temporizador);
        temporizador = null;
      }
    }

    function iniciar() {
      detener();
      if (total < 2 || reducirMovimiento()) return;
      temporizador = setInterval(function () {
        if (document.hidden || Date.now() < reanudarEn) return;
        mover(1);
      }, INTERVALO_AUTOPLAY);
    }

    function pausarPorInteraccion() {
      reanudarEn = Date.now() + PAUSA_TRAS_INTERACCION;
      iniciar();
    }

    // ---------- flechas ----------
    if (btnAnterior) {
      btnAnterior.addEventListener("click", function () {
        mover(-1);
        pausarPorInteraccion();
      });
    }
    if (btnSiguiente) {
      btnSiguiente.addEventListener("click", function () {
        mover(1);
        pausarPorInteraccion();
      });
    }

    // ---------- arrastrar con el mouse o el dedo ----------
    carrusel.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      // Sobre el título, el botón o las flechas no se arrastra:
      // si se capturara el puntero, el clic no llegaría al botón.
      if (e.target.closest && e.target.closest(".carrusel-info, .carrusel-flecha")) return;
      animando = false;
      volverA = null;
      carrusel.classList.add("sin-transicion");
      arrastrando = true;
      inicioX = e.clientX;
      inicioPosicion = posicion;
      desplazamiento = 0;
      if (carrusel.setPointerCapture) carrusel.setPointerCapture(e.pointerId);
      reanudarEn = Date.now() + PAUSA_TRAS_INTERACCION;
      detener();
    });

    carrusel.addEventListener("pointermove", function (e) {
      if (!arrastrando) return;
      desplazamiento = e.clientX - inicioX;
      pista.style.transform =
        "translate3d(" + (-inicioPosicion * paso + desplazamiento) + "px, 0, 0)";
    });

    function terminarArrastre() {
      if (!arrastrando) return;
      arrastrando = false;
      carrusel.classList.remove("sin-transicion");
      const umbral = Math.max(40, paso * 0.3);
      if (desplazamiento <= -umbral) mover(1);
      else if (desplazamiento >= umbral) mover(-1);
      else {
        posicion = inicioPosicion;
        posicionar();
      }
      reanudarEn = Date.now() + PAUSA_TRAS_INTERACCION;
      iniciar();
    }

    carrusel.addEventListener("pointerup", terminarArrastre);
    carrusel.addEventListener("pointercancel", terminarArrastre);

    // ---------- teclado ----------
    carrusel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        mover(-1);
        pausarPorInteraccion();
      } else if (e.key === "ArrowRight") {
        mover(1);
        pausarPorInteraccion();
      }
    });

    // ---------- hover / foco: pausa el avance automático ----------
    function pausar() { reanudarEn = Infinity; detener(); }
    function seguir() { reanudarEn = 0; iniciar(); }

    carrusel.addEventListener("mouseenter", pausar);
    carrusel.addEventListener("mouseleave", seguir);
    carrusel.addEventListener("focusin", pausar);
    carrusel.addEventListener("focusout", seguir);

    if (contenedorIndicadores) {
      contenedorIndicadores.addEventListener("mouseenter", pausar);
      contenedorIndicadores.addEventListener("mouseleave", seguir);
      contenedorIndicadores.addEventListener("focusin", pausar);
      contenedorIndicadores.addEventListener("focusout", seguir);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) detener();
      else iniciar();
    });

    // ---------- arranque ----------
    medir();
    crearIndicadores();
    posicionar();
    iniciar();

    carruseles.push({ medir: medir, posicionar: posicionar });
  }

  let temporizadorResize = null;
  window.addEventListener("resize", function () {
    clearTimeout(temporizadorResize);
    temporizadorResize = setTimeout(function () {
      carruseles.forEach(function (c) {
        c.medir();
        c.posicionar();
      });
    }, 120);
  });

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".carrusel").forEach(crearCarrusel);
  });
})();
