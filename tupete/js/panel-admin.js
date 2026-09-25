/* =========================================================================
   panel-admin.js — INTERFAZ DEL PANEL DE ADMINISTRACIÓN DE PROYECTOS
   -------------------------------------------------------------------------
   Esta interfaz NO conoce dónde se guardan los proyectos: todo lo pide a la
   capa de datos (js/datos-proyectos.js), que hoy usa localStorage y mañana
   usará Firestore + Storage sin que haya que cambiar nada de este archivo.
   ========================================================================= */

(function () {
  'use strict';

  var DATOS = window.ProyectosDatos;

  var ESTADO_PUBLICADO = 'publicado';
  var OPCION_NUEVO_ANIO = '__nuevo__';
  var FORMATO_ANIO = /^\d{4}\s*-\s*\d{4}$/;

  /* Estado de la interfaz (no es el de los proyectos) */
  var vista = 'dashboard';
  var filtros = { anio: 'todos', estado: 'todos', texto: '', visitante: false };
  var formulario = { id: '', imagen: '', imagenes: [] };
  var alConfirmar = null;
  var idEnVistaPrevia = null;

  var modalProyecto = null;
  var modalConfirmar = null;
  var modalVistaPrevia = null;

  /* ------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------ */
  function sel(id) {
    return document.getElementById(id);
  }

  function esc(valor) {
    return String(valor === null || valor === undefined ? '' : valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fecha(iso) {
    if (!iso) return '';
    var momento = new Date(iso);
    if (isNaN(momento.getTime())) return '';
    return momento.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function lista(valor) {
    return Array.isArray(valor) ? valor : [];
  }

  function insigniaEstado(estado) {
    var publicado = estado === ESTADO_PUBLICADO;
    return '<span class="estado-insignia ' + (publicado ? 'publicado' : 'borrador') + '">' +
      (publicado ? 'Publicado' : 'Borrador') + '</span>';
  }

  function textoIntegrantes(integrantes) {
    var nombres = lista(integrantes);
    return nombres.length ? nombres.join(', ') : 'Sin integrantes cargados';
  }

  function urlVideo(url) {
    if (!url) return null;
    var coincidencia = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return coincidencia ? 'https://www.youtube.com/embed/' + coincidencia[1] : null;
  }

  function avisar(mensaje, tipo) {
    var contenedor = sel('avisos');
    if (!contenedor) return;
    var aviso = document.createElement('div');
    aviso.className = 'alert alert-' + (tipo || 'success');
    aviso.setAttribute('role', 'alert');
    aviso.textContent = mensaje;
    contenedor.appendChild(aviso);
    window.setTimeout(function () {
      if (aviso.parentNode) aviso.parentNode.removeChild(aviso);
    }, 4200);
  }

  /* ------------------------------------------------------------------
     Navegación entre vistas
     ------------------------------------------------------------------ */
  function cambiarVista(nombre) {
    vista = nombre;
    ['dashboard', 'proyectos', 'anios', 'configuracion'].forEach(function (nombreVista) {
      var seccion = sel('vista-' + nombreVista);
      if (seccion) seccion.hidden = nombreVista !== nombre;
    });
    var botones = document.querySelectorAll('#panel-menu button');
    Array.prototype.forEach.call(botones, function (boton) {
      boton.classList.toggle('activo', boton.getAttribute('data-vista') === nombre);
    });
    if (nombre === 'proyectos') {
      var buscador = sel('buscador');
      if (buscador) buscador.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------
     Renderizado general
     ------------------------------------------------------------------ */
  function refrescar() {
    pintarResumen();
    pintarFiltrosAnios();
    pintarLista();
    pintarAnios();
  }

  function pintarResumen() {
    var datos = DATOS.estadisticas();
    sel('kpi-total').textContent = datos.total;
    sel('kpi-publicados').textContent = datos.publicados;
    sel('kpi-borradores').textContent = datos.borradores;
    sel('kpi-anios').textContent = datos.anios;

    var recientes = DATOS.listar().slice(0, 5);
    var listaHtml = recientes.map(function (proyecto) {
      return '<li>' +
        '<div>' +
        '<div class="titulo">' + esc(proyecto.titulo) + '</div>' +
        '<div class="detalle">' + esc(proyecto.anio) + ' · ' + esc(proyecto.curso) +
        (proyecto.esDemo ? ' · dato de prueba' : '') + '</div>' +
        '</div>' +
        '<div class="d-flex align-items-center gap-2">' +
        insigniaEstado(proyecto.estado) +
        '<span class="detalle">' + esc(fecha(proyecto.actualizadoEn)) + '</span>' +
        '</div>' +
        '</li>';
    }).join('');

    sel('lista-recientes').innerHTML = recientes.length
      ? listaHtml
      : '<li><span class="detalle">Todavía no hay proyectos cargados.</span></li>';
  }

  function pintarFiltrosAnios() {
    var anios = ['todos'].concat(DATOS.anios());
    sel('filtro-anios').innerHTML = anios.map(function (anio) {
      var texto = anio === 'todos' ? 'Todos' : anio;
      return '<button type="button" class="panel-chip' + (filtros.anio === anio ? ' activo' : '') +
        '" data-anio="' + esc(anio) + '">' + esc(texto) + '</button>';
    }).join('');
  }

  function tarjetaProyecto(proyecto) {
    var imagen = proyecto.imagen
      ? '<img src="' + esc(proyecto.imagen) + '" alt="' + esc(proyecto.titulo) + '">'
      : '<div class="sin-imagen"><i class="bi bi-image"></i></div>';

    var marcas = [];
    if (proyecto.esDemo) marcas.push('dato de prueba');
    if (lista(proyecto.imagenesAdicionales).length) marcas.push(proyecto.imagenesAdicionales.length + ' imagen(es)');
    if (proyecto.video) marcas.push('video');
    if (proyecto.enlaceExterno) marcas.push('enlace');

    var accionEstado = proyecto.estado === ESTADO_PUBLICADO
      ? '<button type="button" class="btn btn-outline-primary" data-accion="estado">' +
        '<i class="bi bi-eye-slash me-1"></i>Ocultar</button>'
      : '<button type="button" class="btn btn-outline-primary" data-accion="estado">' +
        '<i class="bi bi-eye me-1"></i>Publicar</button>';

    return '<article class="panel-tarjeta" data-id="' + esc(proyecto.id) + '">' +
      '<div class="panel-tarjeta-imagen">' + imagen +
      (proyecto.esDemo ? '<span class="marca-demo">Demo</span>' : '') + '</div>' +
      '<div class="panel-tarjeta-cuerpo">' +
      '<div class="d-flex justify-content-between align-items-center">' + insigniaEstado(proyecto.estado) +
      '<span class="panel-tarjeta-meta">' + esc(proyecto.anio) + '</span></div>' +
      '<h3>' + esc(proyecto.titulo) + '</h3>' +
      '<p class="panel-tarjeta-meta">' + esc(proyecto.curso) +
      (proyecto.materia ? ' · ' + esc(proyecto.materia) : '') + '</p>' +
      (proyecto.docente ? '<p class="panel-tarjeta-meta">Docente: ' + esc(proyecto.docente) + '</p>' : '') +
      '<p class="panel-tarjeta-integrantes">' + esc(textoIntegrantes(proyecto.integrantes)) + '</p>' +
      (marcas.length ? '<p class="panel-tarjeta-integrantes">' + esc(marcas.join(' · ')) + '</p>' : '') +
      '</div>' +
      '<div class="panel-tarjeta-pie">' +
      '<button type="button" class="btn btn-outline-primary" data-accion="ver"><i class="bi bi-eye me-1"></i>Ver</button>' +
      '<button type="button" class="btn btn-outline-primary" data-accion="editar"><i class="bi bi-pencil me-1"></i>Editar</button>' +
      accionEstado +
      '<button type="button" class="btn btn-outline-danger" data-accion="eliminar"><i class="bi bi-trash me-1"></i>Eliminar</button>' +
      '</div>' +
      '</article>';
  }

  function pintarLista() {
    var estadoFiltro = filtros.visitante ? ESTADO_PUBLICADO : filtros.estado;
    var proyectos = DATOS.listar({
      anio: filtros.anio,
      estado: estadoFiltro,
      texto: filtros.texto
    });
    var total = DATOS.listar().length;

    sel('resultado-texto').textContent = 'Mostrando ' + proyectos.length + ' de ' + total + ' proyecto(s)';

    if (!proyectos.length) {
      sel('lista-admin').innerHTML =
        '<div class="panel-vacio" style="grid-column: 1 / -1">' +
        '<i class="bi bi-inbox"></i>' +
        '<p class="mb-1 fw-semibold">No hay proyectos que coincidan.</p>' +
        '<p class="mb-0 small">Probá con otra búsqueda o quitá los filtros aplicados.</p>' +
        '</div>';
      return;
    }

    sel('lista-admin').innerHTML = proyectos.map(tarjetaProyecto).join('');
  }

  function pintarAnios() {
    var filas = DATOS.anios().map(function (anio) {
      var delAnio = DATOS.listar({ anio: anio });
      var publicados = delAnio.filter(function (p) { return p.estado === ESTADO_PUBLICADO; }).length;
      return '<tr>' +
        '<td class="fw-semibold">' + esc(anio) + '</td>' +
        '<td class="text-center">' + delAnio.length + '</td>' +
        '<td class="text-center">' + publicados + '</td>' +
        '<td class="text-center">' + (delAnio.length - publicados) + '</td>' +
        '<td class="text-end"><button type="button" class="btn btn-sm btn-outline-primary" data-anio="' +
        esc(anio) + '">Ver proyectos</button></td>' +
        '</tr>';
    }).join('');

    sel('tabla-anios').innerHTML = filas ||
      '<tr><td colspan="5" class="text-center text-muted py-4">Todavía no hay años cargados.</td></tr>';
  }

  /* ------------------------------------------------------------------
     Formulario: nuevo proyecto / edición
     ------------------------------------------------------------------ */
  function opcionesAnioSelect(anioActual) {
    var anios = DATOS.anios();
    if (anioActual && anios.indexOf(anioActual) === -1) {
      anios = anios.concat([anioActual]).sort().reverse();
    }
    return '<option value="">— Elegí un año —</option>' +
      anios.map(function (anio) {
        return '<option value="' + esc(anio) + '"' + (anio === anioActual ? ' selected' : '') + '>' + esc(anio) + '</option>';
      }).join('') +
      '<option value="' + OPCION_NUEVO_ANIO + '">+ Agregar un año nuevo…</option>';
  }

  function abrirFormulario(id) {
    var proyecto = id ? DATOS.obtener(id) : null;

    formulario.id = proyecto ? proyecto.id : '';
    formulario.imagen = proyecto ? proyecto.imagen : '';
    formulario.imagenes = proyecto ? lista(proyecto.imagenesAdicionales).slice() : [];

    sel('tituloModalProyecto').textContent = proyecto ? 'Editar proyecto' : 'Nuevo proyecto';
    sel('pry-id').value = formulario.id;
    sel('pry-titulo').value = proyecto ? proyecto.titulo : '';
    sel('pry-curso').value = proyecto ? proyecto.curso : '';
    sel('pry-materia').value = proyecto ? proyecto.materia : '';
    sel('pry-docente').value = proyecto ? proyecto.docente : '';
    sel('pry-integrantes').value = proyecto ? lista(proyecto.integrantes).join('\n') : '';
    sel('pry-breve').value = proyecto ? proyecto.descripcionBreve : '';
    sel('pry-completa').value = proyecto ? proyecto.descripcionCompleta : '';
    sel('pry-enlace').value = proyecto ? proyecto.enlaceExterno : '';
    sel('pry-video').value = proyecto ? proyecto.video : '';
    sel('pry-imagen').value = '';
    sel('pry-galeria').value = '';

    sel('pry-anio').innerHTML = opcionesAnioSelect(proyecto ? proyecto.anio : '');
    sel('pry-anio').classList.remove('is-invalid');
    sel('pry-anio-nuevo').value = '';
    sel('pry-anio-nuevo').classList.add('d-none');
    sel('pry-titulo').classList.remove('is-invalid');

    sel('pry-imagen-prueba').innerHTML = '<option value="">— Elegir una imagen de ejemplo —</option>' +
      DATOS.IMAGENES_PRUEBA.map(function (imagen) {
        return '<option value="' + esc(imagen.ruta) + '">' + esc(imagen.nombre) + '</option>';
      }).join('');
    sel('pry-imagen-prueba').value = '';

    var pista = sel('pista-guardado');
    if (proyecto && proyecto.estado === ESTADO_PUBLICADO) {
      pista.textContent = 'Este proyecto está publicado: si lo guardás como borrador, deja de verse en la sección pública.';
      pista.classList.add('alerta');
    } else {
      pista.textContent = 'El estado se define con el botón que uses al guardar.';
      pista.classList.remove('alerta');
    }

    pintarImagenPrincipal();
    pintarGaleria();
    modalProyecto.show();
  }

  function pintarImagenPrincipal() {
    var contenedor = sel('pry-imagen-preview');
    if (formulario.imagen) {
      contenedor.innerHTML = '<img src="' + esc(formulario.imagen) + '" alt="Vista previa de la imagen principal">';
    } else {
      contenedor.innerHTML = '<div class="sin-imagen"><i class="bi bi-image"></i>' +
        '<small>Sin imagen principal</small></div>';
    }
    sel('pry-imagen-quitar').classList.toggle('d-none', !formulario.imagen);
  }

  function pintarGaleria() {
    var contenedor = sel('pry-galeria-lista');
    if (!formulario.imagenes.length) {
      contenedor.innerHTML = '';
      return;
    }
    contenedor.innerHTML = formulario.imagenes.map(function (imagen, indice) {
      return '<div class="panel-miniatura">' +
        '<img src="' + esc(imagen) + '" alt="Imagen adicional ' + (indice + 1) + '">' +
        '<button type="button" data-indice="' + indice + '" aria-label="Quitar imagen ' + (indice + 1) + '">' +
        '<i class="bi bi-x-lg"></i></button></div>';
    }).join('');
  }

  function tomarImagen(archivo) {
    DATOS.comprimirImagen(archivo).then(function (datos) {
      formulario.imagen = datos;
      sel('pry-imagen-prueba').value = '';
      pintarImagenPrincipal();
    }).catch(function (error) {
      sel('pry-imagen').value = '';
      avisar(error.message, 'danger');
    });
  }

  function tomarGaleria(archivos) {
    var pendientes = Array.prototype.slice.call(archivos);
    pendientes.reduce(function (cadena, archivo) {
      return cadena.then(function () {
        return DATOS.comprimirImagen(archivo).then(function (datos) {
          formulario.imagenes.push(datos);
        });
      });
    }, Promise.resolve()).then(function () {
      sel('pry-galeria').value = '';
      pintarGaleria();
      avisar('Se agregaron ' + pendientes.length + ' imagen(es) al proyecto.', 'success');
    }).catch(function (error) {
      sel('pry-galeria').value = '';
      avisar(error.message, 'danger');
    });
  }

  function guardar(estado) {
    var titulo = sel('pry-titulo').value.trim();
    var anioSeleccionado = sel('pry-anio').value;
    var anioNuevo = sel('pry-anio-nuevo').value.trim();
    var anio = anioSeleccionado === OPCION_NUEVO_ANIO ? anioNuevo : anioSeleccionado;

    sel('pry-titulo').classList.toggle('is-invalid', titulo === '');
    sel('pry-anio').classList.toggle('is-invalid', !anio || !FORMATO_ANIO.test(anio));
    sel('pry-anio-nuevo').classList.toggle('is-invalid', anioSeleccionado === OPCION_NUEVO_ANIO && !FORMATO_ANIO.test(anioNuevo));

    if (!titulo || !anio || !FORMATO_ANIO.test(anio)) {
      avisar('Revisá el título y el año escolar: son campos obligatorios.', 'warning');
      return;
    }

    var datos = {
      titulo: titulo,
      anio: anio.replace(/\s+/g, '-'),
      curso: sel('pry-curso').value.trim(),
      materia: sel('pry-materia').value.trim(),
      docente: sel('pry-docente').value.trim(),
      integrantes: sel('pry-integrantes').value.split(/[\n,;]+/),
      descripcionBreve: sel('pry-breve').value.trim(),
      descripcionCompleta: sel('pry-completa').value.trim(),
      imagen: formulario.imagen,
      imagenesAdicionales: formulario.imagenes.slice(),
      enlaceExterno: sel('pry-enlace').value.trim(),
      video: sel('pry-video').value.trim(),
      estado: estado
    };

    var proyecto = formulario.id
      ? DATOS.actualizar(formulario.id, datos)
      : DATOS.crear(datos);

    if (!proyecto) {
      avisar('No se pudo guardar. El almacenamiento del navegador se llenó: probá con una imagen más chica.', 'danger');
      return;
    }

    modalProyecto.hide();
    avisar((formulario.id ? 'Proyecto actualizado' : 'Proyecto creado') +
      (estado === ESTADO_PUBLICADO ? ' y publicado.' : ' como borrador (queda oculto).'), 'success');
    cambiarVista('proyectos');
    filtros.anio = 'todos';
    filtros.texto = '';
    sel('buscador').value = '';
    if (!filtros.visitante) {
      filtros.estado = 'todos';
      sel('filtro-estado').value = 'todos';
    }
    refrescar();
  }

  /* ------------------------------------------------------------------
     Confirmaciones (eliminar / restaurar)
     ------------------------------------------------------------------ */
  function pedirConfirmacion(opciones) {
    sel('confirmar-titulo').textContent = opciones.titulo;
    sel('confirmar-mensaje').textContent = opciones.mensaje;
    sel('confirmar-boton').textContent = opciones.boton || 'Eliminar';
    sel('confirmar-boton').className = 'btn ' + (opciones.clase || 'btn-danger');
    alConfirmar = opciones.alConfirmar;
    modalConfirmar.show();
  }

  function confirmarEliminar(id) {
    var proyecto = DATOS.obtener(id);
    if (!proyecto) return;
    pedirConfirmacion({
      titulo: 'Eliminar proyecto',
      mensaje: '¿Estás seguro de que querés eliminar "' + proyecto.titulo + '"? Esta acción no se puede deshacer. ' +
        'Por ahora solo afecta a los datos locales de la demostración.',
      boton: 'Eliminar',
      alConfirmar: function () {
        if (DATOS.eliminar(id)) {
          avisar('Proyecto eliminado de la demostración.', 'success');
        } else {
          avisar('No se pudo eliminar el proyecto.', 'danger');
        }
      }
    });
  }

  /* ------------------------------------------------------------------
     Vista previa
     ------------------------------------------------------------------ */
  function abrirVistaPrevia(id) {
    var proyecto = DATOS.obtener(id);
    if (!proyecto) return;
    idEnVistaPrevia = id;

    sel('tituloVistaPrevia').textContent = 'Vista previa: ' + proyecto.titulo;

    var aviso = proyecto.estado === ESTADO_PUBLICADO
      ? ''
      : '<p class="vista-previa-oculto"><i class="bi bi-eye-slash me-1"></i>Este proyecto está en borrador: ' +
        'los visitantes no lo verán en la sección pública.</p>';

    var imagen = proyecto.imagen
      ? '<img src="' + esc(proyecto.imagen) + '" alt="' + esc(proyecto.titulo) + '">'
      : '';

    var meta = [];
    if (proyecto.curso) meta.push(['Curso', proyecto.curso]);
    if (proyecto.materia) meta.push(['Materia', proyecto.materia]);
    if (proyecto.docente) meta.push(['Docente', proyecto.docente]);
    if (lista(proyecto.integrantes).length) meta.push(['Integrantes', textoIntegrantes(proyecto.integrantes)]);
    meta.push(['Estado', proyecto.estado === ESTADO_PUBLICADO ? 'Publicado' : 'Borrador (oculto)']);

    var bloqueMeta = meta.map(function (fila) {
      return '<p class="tarjeta-meta-fila"><span class="tarjeta-meta-campo">' + esc(fila[0]) + ':</span> ' +
        esc(fila[1]) + '</p>';
    }).join('');

    var imagenes = lista(proyecto.imagenesAdicionales);
    var galeria = imagenes.length
      ? '<h4 class="proyecto-subtitulo">Imágenes</h4><div class="vista-previa-galeria">' +
        imagenes.map(function (ruta) {
          return '<img src="' + esc(ruta) + '" alt="Imagen adicional del proyecto">';
        }).join('') + '</div>'
      : '';

    var video = proyecto.video
      ? '<h4 class="proyecto-subtitulo">Video</h4>' +
        (urlVideo(proyecto.video)
          ? '<iframe class="vista-previa-video" src="' + esc(urlVideo(proyecto.video)) +
            '" title="Video del proyecto" allowfullscreen></iframe>'
          : '<p class="panel-pista"><a href="' + esc(proyecto.video) + '" target="_blank" rel="noopener">' +
            esc(proyecto.video) + '</a></p>')
      : '';

    var enlace = proyecto.enlaceExterno
      ? '<p class="mt-3"><a class="btn btn-outline-primary btn-sm" href="' + esc(proyecto.enlaceExterno) +
        '" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right me-1"></i>Enlace externo</a></p>'
      : '';

    sel('vista-previa-cuerpo').innerHTML = aviso +
      '<div class="caja-proyecto">' + imagen +
      '<div class="tarjeta-cuerpo">' +
      '<h3>' + esc(proyecto.titulo) + '</h3>' +
      '<p class="tarjeta-fecha">Año escolar: ' + esc(proyecto.anio) + '</p>' +
      '<p class="tarjeta-datos">' + esc(proyecto.curso) + '</p>' +
      '<div class="tarjeta-meta">' + bloqueMeta + '</div>' +
      (proyecto.descripcionBreve
        ? '<h4 class="proyecto-subtitulo">Resumen</h4><p class="tarjeta-descripcion">' +
          esc(proyecto.descripcionBreve) + '</p>'
        : '') +
      (proyecto.descripcionCompleta
        ? '<h4 class="proyecto-subtitulo">Descripción</h4><p class="tarjeta-descripcion">' +
          esc(proyecto.descripcionCompleta) + '</p>'
        : '') +
      galeria + video + enlace +
      '</div></div>';

    modalVistaPrevia.show();
  }

  /* ------------------------------------------------------------------
     Eventos
     ------------------------------------------------------------------ */
  function conectar() {
    /* Menú lateral */
    sel('panel-menu').addEventListener('click', function (evento) {
      var boton = evento.target.closest('button[data-vista]');
      if (boton) cambiarVista(boton.getAttribute('data-vista'));
    });

    /* Botones de "Nuevo proyecto" */
    Array.prototype.forEach.call(document.querySelectorAll('#btn-nuevo, [data-ir="proyectos"]'), function (boton) {
      boton.addEventListener('click', function () {
        cambiarVista('proyectos');
        abrirFormulario('');
      });
    });

    /* Buscador */
    sel('buscador').addEventListener('input', function (evento) {
      filtros.texto = evento.target.value;
      pintarLista();
    });

    /* Filtro por año */
    sel('filtro-anios').addEventListener('click', function (evento) {
      var chip = evento.target.closest('button[data-anio]');
      if (!chip) return;
      filtros.anio = chip.getAttribute('data-anio');
      pintarFiltrosAnios();
      pintarLista();
    });

    /* Filtro por estado */
    sel('filtro-estado').addEventListener('change', function (evento) {
      filtros.estado = evento.target.value;
      pintarLista();
    });

    /* Ver como visitante: solo deja ver los proyectos publicados */
    sel('chk-visitante').addEventListener('change', function (evento) {
      var activo = evento.target.checked;
      filtros.visitante = activo;
      sel('filtro-estado').value = activo ? ESTADO_PUBLICADO : 'todos';
      sel('filtro-estado').disabled = activo;
      filtros.estado = sel('filtro-estado').value;
      pintarLista();
    });

    /* Acciones de cada tarjeta */
    sel('lista-admin').addEventListener('click', function (evento) {
      var boton = evento.target.closest('button[data-accion]');
      if (!boton) return;
      var tarjeta = boton.closest('.panel-tarjeta');
      if (!tarjeta) return;
      var id = tarjeta.getAttribute('data-id');
      var accion = boton.getAttribute('data-accion');

      if (accion === 'ver') {
        abrirVistaPrevia(id);
      } else if (accion === 'editar') {
        abrirFormulario(id);
      } else if (accion === 'estado') {
        var proyecto = DATOS.alternarEstado(id);
        if (proyecto) {
          avisar(proyecto.estado === ESTADO_PUBLICADO
            ? 'Proyecto publicado: ahora se ve en la sección pública.'
            : 'Proyecto oculto: quedó como borrador.', 'success');
        }
      } else if (accion === 'eliminar') {
        confirmarEliminar(id);
      }
    });

    /* Tabla de años: llevar a los proyectos de ese año */
    sel('tabla-anios').addEventListener('click', function (evento) {
      var boton = evento.target.closest('button[data-anio]');
      if (!boton) return;
      filtros.anio = boton.getAttribute('data-anio');
      filtros.texto = '';
      sel('buscador').value = '';
      cambiarVista('proyectos');
      pintarFiltrosAnios();
      pintarLista();
    });

    /* Formulario: año nuevo */
    sel('pry-anio').addEventListener('change', function (evento) {
      var nuevo = evento.target.value === OPCION_NUEVO_ANIO;
      sel('pry-anio-nuevo').classList.toggle('d-none', !nuevo);
      if (nuevo) sel('pry-anio-nuevo').focus();
    });

    /* Formulario: imágenes */
    sel('pry-imagen').addEventListener('change', function (evento) {
      if (evento.target.files && evento.target.files[0]) tomarImagen(evento.target.files[0]);
    });

    sel('pry-imagen-prueba').addEventListener('change', function (evento) {
      formulario.imagen = evento.target.value;
      pintarImagenPrincipal();
    });

    sel('pry-imagen-quitar').addEventListener('click', function () {
      formulario.imagen = '';
      sel('pry-imagen').value = '';
      sel('pry-imagen-prueba').value = '';
      pintarImagenPrincipal();
    });

    sel('pry-galeria').addEventListener('change', function (evento) {
      if (evento.target.files && evento.target.files.length) tomarGaleria(evento.target.files);
    });

    sel('pry-galeria-lista').addEventListener('click', function (evento) {
      var boton = evento.target.closest('button[data-indice]');
      if (!boton) return;
      formulario.imagenes.splice(Number(boton.getAttribute('data-indice')), 1);
      pintarGaleria();
    });

    /* Guardar */
    sel('btn-guardar-borrador').addEventListener('click', function () { guardar('borrador'); });
    sel('btn-publicar').addEventListener('click', function () { guardar(ESTADO_PUBLICADO); });

    /* Confirmación */
    sel('confirmar-boton').addEventListener('click', function () {
      var accion = alConfirmar;
      alConfirmar = null;
      modalConfirmar.hide();
      if (accion) accion();
    });

    /* Restaurar datos de prueba */
    sel('btn-restaurar-demo').addEventListener('click', function () {
      pedirConfirmacion({
        titulo: 'Restaurar datos de prueba',
        mensaje: 'Se reemplazan los proyectos guardados en este navegador por los tres proyectos de ' +
          'ejemplo. Esta acción no se puede deshacer.',
        boton: 'Restaurar',
        clase: 'btn-primary',
        alConfirmar: function () {
          if (DATOS.restaurarDemo()) {
            filtros.anio = 'todos';
            filtros.estado = 'todos';
            filtros.texto = '';
            sel('buscador').value = '';
            sel('filtro-estado').value = 'todos';
            filtros.visitante = false;
            sel('chk-visitante').checked = false;
            sel('filtro-estado').disabled = false;
            refrescar();
            avisar('Se restauraron los datos de prueba.', 'success');
          }
        }
      });
    });

    /* Vista previa: pasar a edición */
    sel('btn-editar-desde-vista').addEventListener('click', function () {
      if (!idEnVistaPrevia) return;
      var id = idEnVistaPrevia;
      modalVistaPrevia.hide();
      abrirFormulario(id);
    });
  }

  /* ------------------------------------------------------------------
     Arranque
     ------------------------------------------------------------------ */
  function iniciar() {
    if (!DATOS) {
      document.body.insertAdjacentHTML('afterbegin',
        '<div class="container mt-4"><div class="alert alert-danger">No se pudo cargar la capa de datos ' +
        '(js/datos-proyectos.js). Revisá la ruta del archivo.</div></div>');
      return;
    }

    modalProyecto = new bootstrap.Modal(sel('modalProyecto'));
    modalConfirmar = new bootstrap.Modal(sel('modalConfirmar'));
    modalVistaPrevia = new bootstrap.Modal(sel('modalVistaPrevia'));

    sel('info-clave').textContent = DATOS.CLAVE_ALMACEN;

    conectar();
    refrescar();
    DATOS.suscribir(refrescar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
}());
