/* =========================================================================
   datos-proyectos.js — CAPA DE DATOS DEL PANEL DE PROYECTOS (MODO DEMO)
   -------------------------------------------------------------------------
   Este archivo es la ÚNICA capa que conoce dónde viven los datos.
   La interfaz (panel-admin.js) nunca habla con el almacenamiento directamente:
   siempre le pide los datos a esta capa.

   Hoy los datos viven en localStorage (demostración, se pierden al limpiar
   el navegador). Más adelante se reemplazará SOLO esta capa por Firebase:

     listar()          -> db.collection('proyectos').get()
     obtener(id)       -> db.collection('proyectos').doc(id).get()
     crear(datos)      -> db.collection('proyectos').add(datos)  + Storage
     actualizar(id)    -> db.collection('proyectos').doc(id).update(datos)
     eliminar(id)      -> db.collection('proyectos').doc(id).delete() + Storage
     comprimirImagen() -> uploadBytesResumable(ref(storage, 'proyectos/...'))

   Estructura de un proyecto (idéntica a la que se usará en Firestore):
   {
     id, esDemo, titulo, anio, curso, materia, docente, integrantes[],
     descripcionBreve, descripcionCompleta, imagen, imagenesAdicionales[],
     enlaceExterno, video, estado ('publicado' | 'borrador'),
     creadoEn, actualizadoEn
   }
   ========================================================================= */

(function (global) {
  'use strict';

  var CLAVE_ALMACEN = 'fatima_panel_proyectos_v1';

  /* Imágenes de prueba disponibles en el proyecto (no son fotos reales) */
  var IMAGENES_PRUEBA = [
    { ruta: 'ImagenesAudiosVideos/prueba-biblioteca-digital.svg', nombre: 'Sistema de Biblioteca Digital' },
    { ruta: 'ImagenesAudiosVideos/prueba-riego-automatizado.svg', nombre: 'Riego Automatizado' },
    { ruta: 'ImagenesAudiosVideos/prueba-centro-comando.svg', nombre: 'Maqueta de Centro de Comando' }
  ];

  /* Años base. Los años se toman de los proyectos guardados, así que
     agregar un proyecto con un año nuevo alcanza para que el filtro
     por año y la lista de años se actualicen solos. */
  var ANIOS_BASE = ['2025-2026', '2026-2027'];

  /* ------------------------------------------------------------------
     Datos de demostración. Escritos a mano, con contenido ficticio:
     sirven para probar el panel, no son proyectos reales.
     ------------------------------------------------------------------ */
  var DATOS_PRUEBA = [
    {
      id: 'demo-biblioteca-digital',
      esDemo: true,
      titulo: 'Sistema de Biblioteca Digital',
      anio: '2025-2026',
      curso: '6° Técnico en Computación',
      materia: 'Programación',
      docente: 'Profesor de Programación',
      integrantes: ['Santiago Ferreyra', 'Lucía Sosa', 'Tomás Gutiérrez', 'Camila Núñez'],
      descripcionBreve:
        'Proyecto de prueba para mostrar cómo se visualizarán los proyectos estudiantiles dentro del sitio.',
      descripcionCompleta:
        'Este proyecto es un ejemplo de demostración del panel de administración: no corresponde a un trabajo ' +
        'real de los estudiantes. La idea original es permitir consultar, reservar y devolver libros de una ' +
        'biblioteca del instituto desde cualquier dispositivo conectado al campus. Cuando se conecte Firebase, ' +
        'este proyecto va a servir para probar la carga de imágenes en Storage y la publicación del contenido.',
      imagen: 'ImagenesAudiosVideos/prueba-biblioteca-digital.svg',
      imagenesAdicionales: [],
      enlaceExterno: '',
      video: '',
      estado: 'publicado',
      creadoEn: '2026-02-02T09:00:00.000Z',
      actualizadoEn: '2026-02-02T09:00:00.000Z'
    },
    {
      id: 'demo-riego-automatizado',
      esDemo: true,
      titulo: 'Riego Automatizado para Huertos Urbanos',
      anio: '2025-2026',
      curso: '5° Técnico Mecánico Electricista',
      materia: 'Electrónica',
      docente: 'Profesor de Electrónica',
      integrantes: ['Tomás Gómez', 'Sofía Ramírez', 'Bruno Álvarez'],
      descripcionBreve:
        'Segundo proyecto de prueba, para ver cómo se muestran varios proyectos juntos en la misma página.',
      descripcionCompleta:
        'Proyecto de demostración del panel de administración. No es un trabajo real. Simula un sistema que ' +
        'mide la humedad del suelo y activa el riego de manera automática, con registro de datos en una placa ' +
        'controladora. Sirve para comprobar el formulario de carga de imágenes y el cambio de estado ' +
        '(publicado / borrador).',
      imagen: 'ImagenesAudiosVideos/prueba-riego-automatizado.svg',
      imagenesAdicionales: [],
      enlaceExterno: '',
      video: '',
      estado: 'borrador',
      creadoEn: '2026-02-05T14:30:00.000Z',
      actualizadoEn: '2026-02-05T14:30:00.000Z'
    },
    {
      id: 'demo-centro-comando',
      esDemo: true,
      titulo: 'Maqueta de Centro de Comando',
      anio: '2026-2027',
      curso: '2° Técnico en Gestión y Administración',
      materia: 'Prácticas Profesionales',
      docente: 'Profesora de Prácticas Profesionales',
      integrantes: ['Julieta Medina', 'Nicolás Rojas', 'Agustín Paz', 'Micaela Ríos', 'Facundo Leiva'],
      descripcionBreve:
        'Tercer proyecto de prueba, cargado en el año 2026-2027 para comprobar el filtro por año escolar.',
      descripcionCompleta:
        'Ejemplo de demostración del panel de administración, no corresponde a un proyecto real. Simula una ' +
        'maqueta a escala de un centro de comando con pantallas, paneles de información y un puesto de ' +
        'operación. Sirve para comprobar el filtro por año escolar y la carga de imágenes del formulario.',
      imagen: 'ImagenesAudiosVideos/prueba-centro-comando.svg',
      imagenesAdicionales: [],
      enlaceExterno: '',
      video: '',
      estado: 'publicado',
      creadoEn: '2026-02-10T08:15:00.000Z',
      actualizadoEn: '2026-02-10T08:15:00.000Z'
    }
  ];

  /* ------------------------------------------------------------------
     Utilidades internas
     ------------------------------------------------------------------ */
  function ahora() {
    return new Date().toISOString();
  }

  function copiarSemilla() {
    return JSON.parse(JSON.stringify(DATOS_PRUEBA));
  }

  function texto(valor) {
    return typeof valor === 'string' ? valor : '';
  }

  function listaTexto(valor) {
    if (Array.isArray(valor)) {
      return valor.map(texto).filter(function (item) { return item.trim() !== ''; });
    }
    return texto(valor)
      .split(/[\n,;]+/)
      .map(function (item) { return item.trim(); })
      .filter(function (item) { return item !== ''; });
  }

  function normalizar(entrada) {
    var base = entrada || {};
    return {
      id: texto(base.id),
      esDemo: base.esDemo === true,
      titulo: texto(base.titulo).trim(),
      anio: texto(base.anio).trim(),
      curso: texto(base.curso).trim(),
      materia: texto(base.materia).trim(),
      docente: texto(base.docente).trim(),
      integrantes: listaTexto(base.integrantes),
      descripcionBreve: texto(base.descripcionBreve).trim(),
      descripcionCompleta: texto(base.descripcionCompleta).trim(),
      imagen: texto(base.imagen),
      imagenesAdicionales: Array.isArray(base.imagenesAdicionales)
        ? base.imagenesAdicionales.filter(function (item) { return typeof item === 'string' && item !== ''; })
        : [],
      enlaceExterno: texto(base.enlaceExterno).trim(),
      video: texto(base.video).trim(),
      estado: base.estado === 'publicado' ? 'publicado' : 'borrador',
      creadoEn: texto(base.creadoEn) || ahora(),
      actualizadoEn: texto(base.actualizadoEn) || ahora()
    };
  }

  function idNuevo() {
    return 'pry-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* ------------------------------------------------------------------
     Persistencia (modo demo: localStorage)
     ------------------------------------------------------------------ */
  function leer() {
    try {
      var crudo = global.localStorage.getItem(CLAVE_ALMACEN);
      if (crudo === null) return null;
      var datos = JSON.parse(crudo);
      if (!Array.isArray(datos)) return null;
      return datos.map(normalizar);
    } catch (error) {
      console.warn('[proyectos] no se pudieron leer los datos de demostración:', error);
      return null;
    }
  }

  function escribir(proyectos) {
    try {
      global.localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(proyectos));
      return true;
    } catch (error) {
      return false;
    }
  }

  function todos() {
    var guardados = leer();
    if (guardados === null) {
      var semilla = copiarSemilla();
      escribir(semilla);
      return semilla;
    }
    return guardados;
  }

  function ordenar(lista) {
    return lista.slice().sort(function (a, b) {
      if (a.anio !== b.anio) return String(b.anio).localeCompare(String(a.anio), 'es');
      return String(b.actualizadoEn).localeCompare(String(a.actualizadoEn));
    });
  }

  var oyentes = [];

  function avisarCambios() {
    oyentes.forEach(function (oyente) {
      try {
        oyente();
      } catch (error) {
        console.error('[proyectos] error en un suscriptor de cambios:', error);
      }
    });
  }

  function coincideTexto(proyecto, consulta) {
    if (!consulta) return true;
    var textoBusqueda = consulta.trim().toLowerCase();
    if (!textoBusqueda) return true;
    var campos = [proyecto.titulo, proyecto.curso, proyecto.materia, proyecto.docente];
    campos = campos.concat(proyecto.integrantes || []);
    return campos.some(function (campo) {
      return texto(campo).toLowerCase().indexOf(textoBusqueda) !== -1;
    });
  }

  /* ------------------------------------------------------------------
     API pública de la capa de datos
     ------------------------------------------------------------------ */
  function listar(filtros) {
    var opciones = filtros || {};
    var anio = opciones.anio || 'todos';
    var estado = opciones.estado || 'todos';
    var consulta = opciones.texto || '';

    var resultado = todos().filter(function (proyecto) {
      if (anio !== 'todos' && proyecto.anio !== anio) return false;
      if (estado !== 'todos' && proyecto.estado !== estado) return false;
      if (!coincideTexto(proyecto, consulta)) return false;
      return true;
    });

    return ordenar(resultado);
  }

  function obtener(id) {
    var encontrados = todos().filter(function (proyecto) { return proyecto.id === id; });
    return encontrados.length ? encontrados[0] : null;
  }

  function crear(datos) {
    var proyectos = todos();
    var proyecto = normalizar({
      esDemo: false,
      estado: 'borrador',
      creadoEn: ahora(),
      actualizadoEn: ahora()
    });
    proyecto = normalizar(asignar(proyecto, datos));
    proyecto.id = idNuevo();
    proyectos.push(proyecto);
    if (!escribir(proyectos)) return null;
    avisarCambios();
    return proyecto;
  }

  function actualizar(id, datos) {
    var proyectos = todos();
    var indice = -1;
    for (var i = 0; i < proyectos.length; i += 1) {
      if (proyectos[i].id === id) { indice = i; break; }
    }
    if (indice === -1) return null;

    var previo = proyectos[indice];
    var proyecto = normalizar(asignar(asignar({}, previo), datos));
    proyecto.id = previo.id;
    proyecto.creadoEn = previo.creadoEn;
    proyecto.actualizadoEn = ahora();
    proyectos[indice] = proyecto;
    if (!escribir(proyectos)) return null;
    avisarCambios();
    return proyecto;
  }

  function eliminar(id) {
    var proyectos = todos().filter(function (proyecto) { return proyecto.id !== id; });
    if (!escribir(proyectos)) return false;
    avisarCambios();
    return true;
  }

  function cambiarEstado(id, nuevoEstado) {
    return actualizar(id, { estado: nuevoEstado === 'publicado' ? 'publicado' : 'borrador' });
  }

  function alternarEstado(id) {
    var proyecto = obtener(id);
    if (!proyecto) return null;
    return cambiarEstado(id, proyecto.estado === 'publicado' ? 'borrador' : 'publicado');
  }

  function anios() {
    var usados = todos()
      .map(function (proyecto) { return proyecto.anio; })
      .filter(function (anio) { return anio !== ''; });
    var todosAnios = usados.concat(ANIOS_BASE);
    var unicos = todosAnios.filter(function (anio, indice) {
      return todosAnios.indexOf(anio) === indice;
    });
    return unicos.sort().reverse();
  }

  function estadisticas() {
    var proyectos = todos();
    var publicados = proyectos.filter(function (p) { return p.estado === 'publicado'; });
    var borradores = proyectos.filter(function (p) { return p.estado === 'borrador'; });
    var aniosUsados = anios();
    return {
      total: proyectos.length,
      publicados: publicados.length,
      borradores: borradores.length,
      anios: aniosUsados.length,
      conImagen: proyectos.filter(function (p) { return p.imagen !== ''; }).length
    };
  }

  function restaurarDemo() {
    if (!escribir(copiarSemilla())) return false;
    avisarCambios();
    return true;
  }

  function objetoVacio() {
    return normalizar({ id: '', estado: 'borrador' });
  }

  /* ------------------------------------------------------------------
     Imágenes: en modo demo se reducen en el navegador y se guardan
     como data URL dentro del localStorage. Cuando exista Firebase, esta
     función pasa a subir el archivo a Storage y devolver la URL pública
     (misma firma, sin tocar la interfaz).
     ------------------------------------------------------------------ */
  function comprimirImagen(archivo, opciones) {
    var config = opciones || {};
    var ladoMaximo = config.ladoMaximo || 1280;
    var calidad = config.calidad || 0.82;

    return new Promise(function (resolver, rechazar) {
      if (!archivo) {
        rechazar(new Error('No se seleccionó ningún archivo.'));
        return;
      }
      if (archivo.type && archivo.type.indexOf('image/') !== 0) {
        rechazar(new Error('El archivo seleccionado no es una imagen.'));
        return;
      }

      var lector = new FileReader();

      function entregar(datos) {
        if (datos && datos.indexOf('data:') === 0) {
          resolver(datos);
        } else {
          rechazar(new Error('No se pudo leer la imagen.'));
        }
      }

      lector.onerror = function () { rechazar(new Error('No se pudo leer la imagen.')); };

      /* Los SVG no se redimensionan con canvas: se guardan tal cual */
      if (archivo.type === 'image/svg+xml') {
        lector.onload = function () { entregar(lector.result); };
        lector.readAsDataURL(archivo);
        return;
      }

      lector.onload = function () {
        var imagen = new Image();
        imagen.onload = function () {
          var ancho = imagen.width;
          var alto = imagen.height;
          if (!ancho || !alto) {
            entregar(lector.result);
            return;
          }
          var escala = Math.min(1, ladoMaximo / Math.max(ancho, alto));
          var lienzo = document.createElement('canvas');
          lienzo.width = Math.round(ancho * escala);
          lienzo.height = Math.round(alto * escala);
          var contexto = lienzo.getContext('2d');
          contexto.fillStyle = '#ffffff';
          contexto.fillRect(0, 0, lienzo.width, lienzo.height);
          contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
          var resultado;
          try {
            resultado = lienzo.toDataURL('image/jpeg', calidad);
          } catch (error) {
            resolver(lector.result);
            return;
          }
          /* Si comprimir no ajuda, se conserva el archivo original */
          resolver(resultado.length < lector.result.length ? resultado : lector.result);
        };
        imagen.onerror = function () { entregar(lector.result); };
        imagen.src = lector.result;
      };

      lector.readAsDataURL(archivo);
    });
  }

  /* Objeto auxiliar para fusionar datos sin depender de funciones externas */
  function asignar(destino, origen) {
    var resultado = destino;
    Object.keys(origen || {}).forEach(function (clave) {
      resultado[clave] = origen[clave];
    });
    return resultado;
  }

  global.ProyectosDatos = {
    ORIGEN: 'local',
    CLAVE_ALMACEN: CLAVE_ALMACEN,
    IMAGENES_PRUEBA: IMAGENES_PRUEBA,
    listar: listar,
    obtener: obtener,
    crear: crear,
    actualizar: actualizar,
    eliminar: eliminar,
    cambiarEstado: cambiarEstado,
    alternarEstado: alternarEstado,
    anios: anios,
    estadisticas: estadisticas,
    restaurarDemo: restaurarDemo,
    objetoVacio: objetoVacio,
    comprimirImagen: comprimirImagen,
    suscribir: function (oyente) {
      oyentes.push(oyente);
      return function () {
        var indice = oyentes.indexOf(oyente);
        if (indice !== -1) oyentes.splice(indice, 1);
      };
    }
  };
}(window));
