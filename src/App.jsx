import { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, LayoutGrid, List, MoreHorizontal, Settings2, Link2, BookOpen, Search, Clock,
  CheckCircle2, XCircle, RotateCcw, Upload, Play, ChevronRight, CheckSquare, 
  Home, User, Briefcase, Share2, Moon, Sun, MapPin, X, FileText, ArrowRight, ArrowLeft, ExternalLink, Eye,
  CalendarDays, ClipboardList, Star
} from 'lucide-react';
import bancosGenerados from './data/bancos.json';
import enlacesDaypoIniciales from './data/daypo.json';

const SIMULADORES_INICIALES = [
  {
    id: 'demo-seguridad',
    orden: 7,
    titulo: 'SEGURIDAD INFORMÁTICA COFE',
    subtitulo: '7.º SEMESTRE • BANCO DE DEMOSTRACIÓN',
    categoria: 'UNEMI',
    semestre: '7.º Semestre',
    subcategoria: 'Septimo Semestre',
    vistas: 348,
    preguntas: [
      {
        tipo: 'unica',
        pregunta: '¿Cuál es el propósito principal que comparten todos los tipos de software malicioso?',
        imagen: null,
        opciones: [
          'Dañar o deshabilitar dispositivos, servicios o redes, a menudo con el objetivo de obtener un beneficio económico a través del robo, cifrado o borrado de información',
          'Mostrar publicidad no deseada en la pantalla del usuario',
          'Observar y comunicar las actividades del usuario a terceros sin su consentimiento',
          'Monitorear el uso de los recursos del sistema para optimizar el rendimiento del dispositivo'
        ],
        correctas: [0]
      }
    ]
  }
];

const ESTADISTICAS_INICIALES = { completados: 0, evaluadas: 0, aciertos: 0 };
const CLAVE_VOTANTE_DAYPO = 'felixcoque:daypo-votante:v1';
const CLAVE_RECORD_SIMULADOR = 'felixcoque:record-simulador:v1';
const PATRON_UUID = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const CARITAS_CALIFICACION = ['😞', '😕', '😐', '🙂', '🤩'];

const esPreguntaMultiple = (pregunta) => {
  if (!pregunta) return false;
  if (pregunta.tipo === 'relacionar') return false;
  const correctas = Array.isArray(pregunta.correctas) ? pregunta.correctas : [];
  return pregunta.tipo === 'multiple' || correctas.length > 1;
};

const combinarEstadisticas = (actuales, recibidas) => ({
  completados: Math.max(actuales.completados, recibidas.completados),
  evaluadas: Math.max(actuales.evaluadas, recibidas.evaluadas),
  aciertos: Math.max(actuales.aciertos, recibidas.aciertos)
});

const formatearDuracion = (segundos) =>
  `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

const obtenerTextoRespuesta = (pregunta, respuesta) => {
  if (respuesta === undefined || respuesta === null) return 'Sin responder';
  if (pregunta.tipo === 'relacionar' && pregunta.relacion) {
    const relaciones = pregunta.relacion.izquierda.map((texto, indice) => {
      const opcion = pregunta.relacion.derecha[Number(respuesta[indice])];
      return `${texto} → ${opcion ?? 'Sin seleccionar'}`;
    });
    return relaciones.join(' · ');
  }
  const indices = Array.isArray(respuesta) ? respuesta : [respuesta];
  if (indices.length === 0) return 'Sin responder';
  return indices.map((indice) => pregunta.opciones[Number(indice)] ?? 'Opción no disponible').join(' · ');
};

const mezclarOpcionesPregunta = (pregunta) => {
  if (!pregunta) return pregunta;

  if (pregunta.tipo === 'relacionar' && pregunta.relacion) {
    const { izquierda = [], derecha = [], pares = {} } = pregunta.relacion;
    const indicesDer = derecha.map((_, i) => i);
    for (let i = indicesDer.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indicesDer[i], indicesDer[j]] = [indicesDer[j], indicesDer[i]];
    }
    const nuevaDerecha = indicesDer.map((idxAntiguo) => derecha[idxAntiguo]);
    const mapaDer = new Map(indicesDer.map((idxAntiguo, idxNuevo) => [idxAntiguo, idxNuevo]));
    const nuevosPares = {};
    Object.keys(pares).forEach((k) => {
      const antiguo = Number(pares[k]);
      nuevosPares[k] = mapaDer.has(antiguo) ? mapaDer.get(antiguo) : antiguo;
    });
    return {
      ...pregunta,
      relacion: {
        ...pregunta.relacion,
        izquierda: [...izquierda],
        derecha: nuevaDerecha,
        pares: nuevosPares
      }
    };
  }

  if (!Array.isArray(pregunta.opciones) || pregunta.opciones.length < 2) {
    return pregunta;
  }

  const indices = pregunta.opciones.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const nuevasOpciones = indices.map((idxAntiguo) => pregunta.opciones[idxAntiguo]);
  const mapaIndices = new Map(indices.map((idxAntiguo, idxNuevo) => [idxAntiguo, idxNuevo]));
  const correctasOriginales = Array.isArray(pregunta.correctas)
    ? pregunta.correctas
    : [pregunta.correcta ?? 0];
  const nuevasCorrectas = correctasOriginales.map((idxAntiguo) =>
    mapaIndices.has(Number(idxAntiguo)) ? mapaIndices.get(Number(idxAntiguo)) : Number(idxAntiguo)
  );

  return {
    ...pregunta,
    opciones: nuevasOpciones,
    correctas: nuevasCorrectas,
    ...(pregunta.correcta !== undefined ? { correcta: nuevasCorrectas[0] ?? 0 } : {})
  };
};

const seleccionarPreguntasAleatorias = (preguntas, cantidad = preguntas.length) => {
  const mezcladas = [...preguntas];
  for (let indice = mezcladas.length - 1; indice > 0; indice -= 1) {
    const aleatorio = Math.floor(Math.random() * (indice + 1));
    [mezcladas[indice], mezcladas[aleatorio]] = [mezcladas[aleatorio], mezcladas[indice]];
  }
  return mezcladas.slice(0, cantidad).map(mezclarOpcionesPregunta);
};

const obtenerSubgrupo = (simulador) => simulador?.subcategoria || simulador?.semestre || '';

const formatearSubgrupo = (valor) => {
  const texto = String(valor || '').trim();
  const mapaMilitar = {
    CAM_Cursos: 'CAM Cursos',
    Inspectoria: 'Inspectoría',
    Leyes_Reglamentos: 'Leyes y Reglamentos'
  };
  return mapaMilitar[texto] || texto.replace(/_/g, ' ');
};

const limpiarNombreSimulador = (titulo) =>
  String(titulo || '').replace(/^\d+[_\-\s]+/, '').replace(/_/g, ' ').trim();

const esCategoriaMilitar = (cat) => String(cat || '').toUpperCase().startsWith('MILITAR');

const coincideCategoria = (sim, filtro) => {
  if (filtro === 'TODOS') return true;
  if (filtro === 'MILITAR') return esCategoriaMilitar(sim.categoria);
  return sim.categoria === filtro;
};

const obtenerNivelAcademico = (simulador) => {
  if (simulador.categoria !== 'UNEMI') return -1;
  const textoSemestre = String(simulador.subcategoria || simulador.semestre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (textoSemestre.includes('decimo') || textoSemestre.includes('10') || textoSemestre.includes('complexivo')) return 10;
  if (textoSemestre.includes('noveno') || textoSemestre.includes('9')) return 9;
  if (textoSemestre.includes('octavo') || textoSemestre.includes('8')) return 8;
  if (textoSemestre.includes('septimo') || textoSemestre.includes('7')) return 7;
  if (textoSemestre.includes('sexto') || textoSemestre.includes('6')) return 6;
  if (textoSemestre.includes('quinto') || textoSemestre.includes('5')) return 5;
  if (textoSemestre.includes('cuarto') || textoSemestre.includes('4')) return 4;
  if (textoSemestre.includes('tercer') || textoSemestre.includes('3')) return 3;
  if (textoSemestre.includes('segundo') || textoSemestre.includes('2')) return 2;
  if (textoSemestre.includes('primer') || textoSemestre.includes('1')) return 1;
  if (textoSemestre.includes('proped')) return 0;
  return -1;
};

const obtenerIdentificadorVotanteDaypo = () => {
  try {
    let identificador = window.localStorage.getItem(CLAVE_VOTANTE_DAYPO);
    if (!PATRON_UUID.test(identificador ?? '')) {
      identificador = window.crypto.randomUUID();
      window.localStorage.setItem(CLAVE_VOTANTE_DAYPO, identificador);
    }
    return identificador;
  } catch (error) {
    console.error('No se pudo preparar el identificador de calificación:', error);
    return '';
  }
};

const formatearFechaDaypo = (fecha) => {
  const fechaCreacion = new Date(`${fecha}T12:00:00`);
  if (Number.isNaN(fechaCreacion.getTime())) return fecha;
  return fechaCreacion.toLocaleDateString('es-EC', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const compararPorSemestreDescendente = (a, b) => obtenerNivelAcademico(b) - obtenerNivelAcademico(a);

const PREGUNTAS_DESTACADAS_INICIO = [
  { simuladorId: 'deontolog-a-cofe', indicePregunta: 28, texto: '¿Qué estudia la ética informática?' },
  { simuladorId: 'escalabilidad-de-redes-cofe', indicePregunta: 69, texto: '¿Qué es un ataque activo?' },
  { simuladorId: 'desarrollo-de-aplicaciones-web-cofe', indicePregunta: 7, texto: '¿Qué tipo de lenguaje es HTML?' },
  { simuladorId: 'ingenieria-de-sofware-i-cofe', indicePregunta: 2, texto: '¿Qué define el modelo incremental?' },
  { simuladorId: 'comunicacion-de-datos-cofe', indicePregunta: 1, texto: '¿Qué es una red MAN?' },
  { simuladorId: 'metodos-y-t-cnicas-de-investigaci-n-cofe', indicePregunta: 3, texto: '¿Qué nivel estudia a profundidad?' },
  { simuladorId: 'programaci-n-orientada-a-objetos-cofe', indicePregunta: 5, texto: '¿Cómo se define un constructor?' },
  { simuladorId: 'proped-utico-unidades-3-4-cofe', indicePregunta: 6, texto: '¿Qué hace Psicología?' }
];



export default function App() {
  const simuladorEnlaceId = new URLSearchParams(window.location.search).get('simulador');
  const simuladorEnlaceInicial = bancosGenerados.find((sim) => sim.id === simuladorEnlaceId) ?? null;
  const [vista, setVista] = useState(simuladorEnlaceInicial ? 'cuestionario' : 'inicio');
  const [modoOscuro, setModoOscuro] = useState(false);
  const [simuladores, setSimuladores] = useState(
    bancosGenerados && bancosGenerados.length > 0 ? bancosGenerados : SIMULADORES_INICIALES
  );
  const [indicePreguntaDestacada, setIndicePreguntaDestacada] = useState(0);

  // Estados de filtrado
  const [filtroCategoria, setFiltroCategoria] = useState('TODOS');
  const [filtroSemestre, setFiltroSemestre] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [vistaCatalogo, setVistaCatalogo] = useState('cuadricula');
  const [menuSimuladorAbierto, setMenuSimuladorAbierto] = useState(null);
  
  // Estadísticas globales compartidas por todos los usuarios.
  const [stats, setStats] = useState(ESTADISTICAS_INICIALES);
  const [errorEstadisticas, setErrorEstadisticas] = useState('');
  const [cargandoEstadisticas, setCargandoEstadisticas] = useState(true);
  const [estadisticasCargadas, setEstadisticasCargadas] = useState(false);
  const [intentoCargarEstadisticas, setIntentoCargarEstadisticas] = useState(0);
  const [idVotanteDaypo] = useState(obtenerIdentificadorVotanteDaypo);
  const [errorCalificacionesDaypo, setErrorCalificacionesDaypo] = useState(
    idVotanteDaypo ? '' : 'No se pudieron habilitar las calificaciones en este navegador.'
  );

  // Estado del simulador activo
  const [simActivo, setSimActivo] = useState(simuladorEnlaceInicial);
  const [simuladorParaElegir, setSimuladorParaElegir] = useState(null);
  const [simuladorParaConfigurar, setSimuladorParaConfigurar] = useState(null);
  const [modoExamen, setModoExamen] = useState(false);
  const [temporizadorActivo, setTemporizadorActivo] = useState(false);
  const [modoTiempoPractica, setModoTiempoPractica] = useState('sin-limite');
  const [tipoCantidadPractica, setTipoCantidadPractica] = useState('todas');
  const [cantidadPreguntasPractica, setCantidadPreguntasPractica] = useState('10');
  const [indicePregunta, setIndicePregunta] = useState(0);
  const [respuestasUsuario, setRespuestasUsuario] = useState({});
  const [comprobadasEstudio, setComprobadasEstudio] = useState({});
  const [finalizado, setFinalizado] = useState(false);
  const [tiempoRestante, setTiempoRestante] = useState(0);
  const [tiempoTranscurrido, setTiempoTranscurrido] = useState(0);
  const [mejorResultadoPersonal, setMejorResultadoPersonal] = useState(0);
  const [errorRecordPersonal, setErrorRecordPersonal] = useState('');
  const [estadoRegistroProgreso, setEstadoRegistroProgreso] = useState('');
  const [calificacionesSimuladores, setCalificacionesSimuladores] = useState({});
  const [busquedaDashboard, setBusquedaDashboard] = useState('');
  const [ordenDashboard, setOrdenDashboard] = useState('semestre');
  const [visitasLocalesSimulador, setVisitasLocalesSimulador] = useState({});
  const [calificandoSimuladorId, setCalificandoSimuladorId] = useState(null);
  const [errorCalificacionesSimulador, setErrorCalificacionesSimulador] = useState('');
  const [cargandoCalificacionSimulador, setCargandoCalificacionSimulador] = useState(false);
  const [mensajeCompartirSimulador, setMensajeCompartirSimulador] = useState('');
  const inicioSimuladorRef = useRef(0);
  const [fotoPerfilUrl, setFotoPerfilUrl] = useState('');
  const [fotoPerfilArchivo, setFotoPerfilArchivo] = useState(null);
  const [fotoPerfilVistaPrevia, setFotoPerfilVistaPrevia] = useState('');
  const fotoPerfilVistaPreviaRef = useRef('');
  const visitaRegistradaRef = useRef(false);
  const finalizacionRegistradaRef = useRef(false);
  const finalizarSimuladorRef = useRef(null);
  const [contrasenaFotoPerfil, setContrasenaFotoPerfil] = useState('');
  const [editorFotoPerfilAbierto, setEditorFotoPerfilAbierto] = useState(false);
  const [subiendoFotoPerfil, setSubiendoFotoPerfil] = useState(false);
  const [errorFotoPerfil, setErrorFotoPerfil] = useState('');
  const [errorCargaFotoPerfil, setErrorCargaFotoPerfil] = useState('');
  const [mensajeFotoPerfil, setMensajeFotoPerfil] = useState('');
  const [enlacesDaypo, setEnlacesDaypo] = useState(enlacesDaypoIniciales);
  const [sincronizandoDaypo, setSincronizandoDaypo] = useState(false);
  const [busquedaDaypo, setBusquedaDaypo] = useState('');
  const [filtroGrupoDaypo, setFiltroGrupoDaypo] = useState('TODOS');
  const [calificacionesDaypo, setCalificacionesDaypo] = useState({});
  const [calificandoDaypoId, setCalificandoDaypoId] = useState(null);
  const [calificacionHoverDaypo, setCalificacionHoverDaypo] = useState({ id: '', valor: 0 });
  const [visitas, setVisitas] = useState(null);
  const [errorContadorVisitas, setErrorContadorVisitas] = useState('');

  // Terminal cofe.exe y modo administrador oculto
  const CLAVE_ADMIN_TERMINAL = 'cofe2026';
  const [comandoTerminal, setComandoTerminal] = useState('');
  const [salidaTerminal, setSalidaTerminal] = useState('');
  const [modoAdminActivo, setModoAdminActivo] = useState(false);

  const registrarVisitaSimulador = (simId) => {
    fetch(`/api/simulador-visitas?t=${Date.now()}`, {
      method: 'POST',
      keepalive: true,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: simId })
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Number.isSafeInteger(data.visitas)) {
          setVisitasLocalesSimulador((prev) => ({
            ...prev,
            [simId]: data.visitas
          }));
        }
      })
      .catch((error) => {
        console.error('No se pudo sincronizar la visita con la nube:', error);
      });
  };

  const obtenerVisitasSimulador = (sim) => {
    const visitasRegistradas = Number(visitasLocalesSimulador[sim.id]) || 0;
    const votosPrevios = Number(calificacionesSimuladores[sim.id]?.cantidad) || 0;
    return Math.max(visitasRegistradas, votosPrevios);
  };

  const descargarArchivoJson = (nombreArchivo, datos) => {
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  };

  const ejecutarComandoTerminal = (event) => {
    event.preventDefault();
    const entrada = comandoTerminal.trim();
    if (!entrada) return;
    const partes = entrada.split(/\s+/);
    const cmd = partes[0].toLowerCase();

    if (cmd === 'clear') {
      setSalidaTerminal('');
    } else if (cmd === 'sync') {
      void sincronizarEnlacesDaypo();
      setSalidaTerminal('Sincronizando Daypo COFE...');
    } else if (cmd === 'help') {
      setSalidaTerminal('Comandos: status, sync, clear');
    } else if (cmd === 'status') {
      setSalidaTerminal(`unemi: ok • ${simuladores.length} bancos activos`);
    } else if (cmd === 'admin') {
      if (partes[1] === CLAVE_ADMIN_TERMINAL) {
        setModoAdminActivo(true);
        setSalidaTerminal('Acceso concedido: descarga de bancos habilitada.');
      } else {
        setSalidaTerminal('Permiso denegado.');
      }
    } else if (cmd === 'salir' || cmd === 'logout') {
      setModoAdminActivo(false);
      setSalidaTerminal('Sesión cerrada.');
    } else if (cmd === 'exportar' && partes[1] === 'todo') {
      if (!modoAdminActivo) {
        setSalidaTerminal('Comando no reconocido.');
      } else {
        descargarArchivoJson('bancos-cofe-completo.json', simuladores);
        setSalidaTerminal(`Exportados ${simuladores.length} bancos.`);
      }
    } else {
      setSalidaTerminal(`cofe.exe: '${cmd}' no reconocido.`);
    }
    setComandoTerminal('');
  };

  const PROYECTOS_CATALOGO = [
    {
      id: 'daypo-cofe',
      etiqueta: 'Directorio académico',
      titulo: 'Daypo COFE',
      destacado: `(${enlacesDaypo.length})`,
      descripcion: 'Tests ordenados por semestre y categoría, con buscador para abrir cada cuestionario en Daypo.',
      textoBoton: 'Abrir Daypo COFE',
      bordeColor: 'border-t-[#FF6B00]',
      etiquetaClase: 'bg-[#FFF1E6] text-[#7A3500]',
      vistaInterna: 'daypo'
    },
    {
      id: 'asistencia-ai-lstm',
      etiqueta: 'Inteligencia Artificial · UNEMI',
      titulo: 'ASISTENCIA-AI',
      destacado: 'LSTM',
      descripcion: 'Plataforma de soporte académico y gestión TI con pronóstico de incidencias mediante red neuronal LSTM y asistente virtual.',
      textoBoton: 'Abrir plataforma',
      bordeColor: 'border-t-[#002B49]',
      etiquetaClase: 'bg-[#EAF2F8] text-[#002B49]',
      urlExterna: 'https://asistencia-ai-unemi.streamlit.app'
    }
  ];

  const sincronizarEnlacesDaypo = async () => {
    if (sincronizandoDaypo) return;
    setSincronizandoDaypo(true);
    try {
      const response = await fetch(`/api/daypo?sync=1&t=${Date.now()}`, { cache: 'no-store' });
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('La sincronización automática requiere la web desplegada en Vercel.');
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo sincronizar con Daypo.');
      if (Array.isArray(data.enlaces) && data.enlaces.length > 0) {
        setEnlacesDaypo(data.enlaces);
      }
      setErrorCalificacionesDaypo('');
    } catch (error) {
      setErrorCalificacionesDaypo(error instanceof Error ? error.message : 'No se pudo sincronizar con Daypo.');
    } finally {
      setSincronizandoDaypo(false);
    }
  };

  const gruposDaypo = [...new Set(enlacesDaypo.map((enlace) => enlace.grupo))];
  const consultaDaypo = busquedaDaypo.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  const enlacesDaypoFiltrados = enlacesDaypo.filter((enlace) => {
    const texto = `${enlace.materia} ${enlace.categoria} ${enlace.grupo} ${enlace.descripcion} ${enlace.autor} ${enlace.categoriaDaypo}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es');
    return (filtroGrupoDaypo === 'TODOS' || enlace.grupo === filtroGrupoDaypo)
      && texto.includes(consultaDaypo);
  });

  // Semestres o subcategorías disponibles ordenados de mayor a menor.
  const semestresDisponibles = Array.from(
    new Map(
      simuladores
        .filter((s) => coincideCategoria(s, filtroCategoria) && obtenerSubgrupo(s))
        .slice()
        .sort(compararPorSemestreDescendente)
        .map((s) => [obtenerSubgrupo(s), obtenerSubgrupo(s)])
    ).values()
  );

  const preguntasDestacadas = useMemo(
    () => {
      return PREGUNTAS_DESTACADAS_INICIO.flatMap(({ simuladorId, indicePregunta, texto }) => {
        const simulador = simuladores.find((sim) => sim.id === simuladorId);
        if (!simulador || !Array.isArray(simulador.preguntas) || indicePregunta >= simulador.preguntas.length) return [];
        return [{ simulador, indice: indicePregunta, texto }];
      });
    },
    [simuladores]
  );
  const preguntaDestacada = preguntasDestacadas.length > 0
    ? preguntasDestacadas[indicePreguntaDestacada % preguntasDestacadas.length]
    : null;

  useEffect(() => {
    if (visitaRegistradaRef.current) return;
    visitaRegistradaRef.current = true;

    const registrarVisita = async () => {
      try {
        const response = await fetch(`/api/visitas?t=${Date.now()}`, {
          method: 'POST',
          cache: 'no-store'
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('El contador se activa en la web desplegada con Vercel, no con npm run dev.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo actualizar el contador de visitas.');
        if (Number.isSafeInteger(data.visitas) && data.visitas >= 0) {
          setVisitas(data.visitas);
        }
      } catch (error) {
        console.error('No se pudo actualizar el contador global de visitas:', error);
        setErrorContadorVisitas(error instanceof Error ? error.message : 'No se pudo cargar el contador global.');
      }
    };

    void registrarVisita();
    if (simuladorEnlaceInicial?.id) {
      registrarVisitaSimulador(simuladorEnlaceInicial.id);
    }
  }, []);

  useEffect(() => {
    if (vista !== 'inicio' && vista !== 'dashboard') return undefined;
    let cancelado = false;

    const cargarEstadisticasGlobales = async () => {
      try {
        const response = await fetch('/api/progreso', { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('Las estadísticas compartidas están disponibles en la web desplegada con Vercel.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudieron cargar las estadísticas compartidas.');
        if (
          !data.stats
          || !Number.isSafeInteger(data.stats.completados)
          || data.stats.completados < 0
          || !Number.isSafeInteger(data.stats.evaluadas)
          || data.stats.evaluadas < 0
          || !Number.isSafeInteger(data.stats.aciertos)
          || data.stats.aciertos < 0
          || data.stats.aciertos > data.stats.evaluadas
        ) {
          throw new Error('El servicio devolvió estadísticas globales inválidas.');
        }

        if (!cancelado) {
          setStats((actuales) => combinarEstadisticas(actuales, data.stats));
          setEstadisticasCargadas(true);
          setErrorEstadisticas('');
        }
      } catch (error) {
        console.error('No se pudieron cargar las estadísticas globales:', error);
        if (!cancelado) {
          setErrorEstadisticas(error instanceof Error ? error.message : 'No se pudieron cargar las estadísticas compartidas.');
        }
      } finally {
        if (!cancelado) setCargandoEstadisticas(false);
      }
    };

    void cargarEstadisticasGlobales();
    if (vista !== 'dashboard') {
      return () => {
        cancelado = true;
      };
    }

    const intervalo = setInterval(cargarEstadisticasGlobales, 15000);
    window.addEventListener('focus', cargarEstadisticasGlobales);
    return () => {
      cancelado = true;
      clearInterval(intervalo);
      window.removeEventListener('focus', cargarEstadisticasGlobales);
    };
  }, [vista, intentoCargarEstadisticas]);

  useEffect(() => {
    if ((vista !== 'simuladores' && vista !== 'dashboard') || !idVotanteDaypo || simuladores.length === 0) {
      return undefined;
    }
    let cancelado = false;

    const cargarCalificacionesSimuladores = async () => {
      try {
        const parametros = new URLSearchParams({
          visitorId: idVotanteDaypo,
          ids: simuladores.map((sim) => sim.id).join(','),
          type: 'simulador'
        });
        const response = await fetch(`/api/daypo-calificaciones?${parametros}`, { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) return;

        const data = await response.json();
        if (!response.ok || !data.calificaciones || typeof data.calificaciones !== 'object') return;

        if (!cancelado) {
          setCalificacionesSimuladores((actuales) => ({
            ...actuales,
            ...data.calificaciones
          }));
        }
      } catch (error) {
        console.error('No se pudieron cargar las valoraciones de los simuladores:', error);
      }
    };

    void cargarCalificacionesSimuladores();
    window.addEventListener('focus', cargarCalificacionesSimuladores);
    return () => {
      cancelado = true;
      window.removeEventListener('focus', cargarCalificacionesSimuladores);
    };
  }, [vista, idVotanteDaypo, simuladores]);

  useEffect(() => {
    if (vista !== 'simuladores' && vista !== 'dashboard' && vista !== 'inicio') return undefined;
    let cancelado = false;

    const cargarVisitasGlobalesSimuladores = async () => {
      try {
        const response = await fetch(`/api/simulador-visitas?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' }
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) return;

        const data = await response.json();
        if (!response.ok || !data.visitas || typeof data.visitas !== 'object') return;

        if (!cancelado) {
          setVisitasLocalesSimulador((actuales) => {
            const combinado = { ...actuales };
            for (const [id, totalNube] of Object.entries(data.visitas)) {
              combinado[id] = Number(totalNube) || 0;
            }
            return combinado;
          });
        }
      } catch (error) {
        console.error('No se pudieron cargar las visitas globales de los simuladores:', error);
      }
    };

    void cargarVisitasGlobalesSimuladores();
    const intervalo = setInterval(cargarVisitasGlobalesSimuladores, 15000);
    window.addEventListener('focus', cargarVisitasGlobalesSimuladores);
    return () => {
      cancelado = true;
      clearInterval(intervalo);
      window.removeEventListener('focus', cargarVisitasGlobalesSimuladores);
    };
  }, [vista]);

  useEffect(() => {
    let cancelado = false;
    const cargarEnlacesDaypo = async () => {
      try {
        const response = await fetch(`/api/daypo?t=${Date.now()}`, { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) return;
        const data = await response.json();
        if (response.ok && Array.isArray(data.enlaces) && data.enlaces.length > 0 && !cancelado) {
          setEnlacesDaypo(data.enlaces);
        }
      } catch (error) {
        console.error('No se pudieron cargar los enlaces dinámicos de Daypo:', error);
      }
    };
    void cargarEnlacesDaypo();
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (vista !== 'daypo' || !idVotanteDaypo) return undefined;
    let cancelado = false;

    const cargarCalificaciones = async () => {
      try {
        const parametros = new URLSearchParams({
          visitorId: idVotanteDaypo,
          ids: enlacesDaypo.map((enlace) => enlace.id).join(',')
        });
        const response = await fetch(`/api/daypo-calificaciones?${parametros}`, { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('Las calificaciones compartidas requieren la web desplegada con Vercel.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudieron cargar las calificaciones de Daypo.');
        if (!data.calificaciones || typeof data.calificaciones !== 'object') {
          throw new Error('El servicio devolvió calificaciones inválidas.');
        }

        if (!cancelado) {
          setCalificacionesDaypo(data.calificaciones);
          setErrorCalificacionesDaypo('');
        }
      } catch (error) {
        console.error('No se pudieron cargar las calificaciones de Daypo:', error);
        if (!cancelado) {
          setErrorCalificacionesDaypo(error instanceof Error ? error.message : 'No se pudieron cargar las calificaciones de Daypo.');
        }
      }
    };

    void cargarCalificaciones();
    window.addEventListener('focus', cargarCalificaciones);
    return () => {
      cancelado = true;
      window.removeEventListener('focus', cargarCalificaciones);
    };
  }, [vista, idVotanteDaypo]);

  useEffect(() => {
    if (vista !== 'jugando' || !finalizado || !simActivo || !idVotanteDaypo) return undefined;
    let cancelado = false;

    const cargarCalificacionSimulador = async () => {
      setCargandoCalificacionSimulador(true);
      try {
        const parametros = new URLSearchParams({
          visitorId: idVotanteDaypo,
          ids: simActivo.id,
          type: 'simulador'
        });
        const response = await fetch(`/api/daypo-calificaciones?${parametros}`, { cache: 'no-store' });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('Las calificaciones compartidas requieren la web desplegada con Vercel.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo cargar la valoración del simulador.');
        const calificacion = data.calificaciones?.[simActivo.id];
        if (
          !calificacion
          || !Number.isFinite(calificacion.promedio)
          || calificacion.promedio < 0
          || calificacion.promedio > 5
          || !Number.isSafeInteger(calificacion.cantidad)
          || calificacion.cantidad < 0
          || (calificacion.miCalificacion !== null
            && (!Number.isSafeInteger(calificacion.miCalificacion)
              || calificacion.miCalificacion < 1
              || calificacion.miCalificacion > 5))
        ) {
          throw new Error('El servicio devolvió una valoración de simulador inválida.');
        }

        if (!cancelado) {
          setCalificacionesSimuladores((actuales) => ({
            ...actuales,
            [simActivo.id]: calificacion
          }));
          setErrorCalificacionesSimulador('');
        }
      } catch (error) {
        console.error('No se pudo cargar la valoración del simulador:', error);
        if (!cancelado) {
          setErrorCalificacionesSimulador(error instanceof Error
            ? error.message
            : 'No se pudo cargar la valoración del simulador.');
        }
      } finally {
        if (!cancelado) setCargandoCalificacionSimulador(false);
      }
    };

    void cargarCalificacionSimulador();
    return () => {
      cancelado = true;
    };
  }, [vista, finalizado, simActivo, idVotanteDaypo]);

  useEffect(() => {
    if (vista !== 'jugando' || !temporizadorActivo || finalizado || tiempoRestante <= 0) return;
    const timer = setInterval(() => {
      setTiempoRestante((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, temporizadorActivo, finalizado, tiempoRestante]);

  useEffect(() => {
    if (vista === 'jugando' && !finalizado && !inicioSimuladorRef.current) {
      inicioSimuladorRef.current = Date.now();
    }
  }, [vista, finalizado, simActivo?.id]);

  useEffect(() => {
    if (vista !== 'jugando' || finalizado || !inicioSimuladorRef.current) return undefined;
    const timer = setInterval(() => {
      setTiempoTranscurrido(Math.floor((Date.now() - inicioSimuladorRef.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, finalizado, simActivo?.id]);

  useEffect(() => {
    if (vista === 'jugando' && temporizadorActivo && !finalizado && tiempoRestante === 0) {
      finalizarSimuladorRef.current?.();
    }
  }, [vista, temporizadorActivo, finalizado, tiempoRestante]);

  useEffect(() => {
    if (!simuladorParaElegir) return undefined;
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') setSimuladorParaElegir(null);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [simuladorParaElegir]);

  useEffect(() => {
    if (!simuladorParaConfigurar) return undefined;
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') setSimuladorParaConfigurar(null);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [simuladorParaConfigurar]);

  useEffect(() => {
    if (!menuSimuladorAbierto) return undefined;
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') setMenuSimuladorAbierto(null);
    };
    const cerrarAlHacerClicFuera = (event) => {
      if (event.target instanceof Element && !event.target.closest('[data-simulador-menu]')) {
        setMenuSimuladorAbierto(null);
      }
    };
    window.addEventListener('keydown', cerrarConEscape);
    document.addEventListener('pointerdown', cerrarAlHacerClicFuera);
    return () => {
      window.removeEventListener('keydown', cerrarConEscape);
      document.removeEventListener('pointerdown', cerrarAlHacerClicFuera);
    };
  }, [menuSimuladorAbierto]);

  useEffect(() => {
    if (vista !== 'inicio' || preguntasDestacadas.length < 2) return undefined;
    const timer = setInterval(() => {
      setIndicePreguntaDestacada((actual) => (actual + 1) % preguntasDestacadas.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [vista, preguntasDestacadas.length]);

  useEffect(() => {
    if (vista !== 'sobre-mi') return undefined;
    let cancelado = false;

    const cargarFotoPerfil = async () => {
      try {
        const response = await fetch('/api/profile-photo');
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('La carga de fotos estará disponible desde el sitio publicado en Vercel.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo cargar la foto de perfil.');
        if (!cancelado) {
          setFotoPerfilUrl(data.url ? `${data.url}?actualizada=${Date.now()}` : '');
          setErrorCargaFotoPerfil('');
        }
      } catch (error) {
        if (!cancelado) {
          setErrorCargaFotoPerfil(error instanceof Error ? error.message : 'No se pudo cargar la foto de perfil.');
        }
      }
    };

    void cargarFotoPerfil();
    return () => {
      cancelado = true;
    };
  }, [vista]);

  useEffect(() => {
    return () => {
      if (fotoPerfilVistaPreviaRef.current) URL.revokeObjectURL(fotoPerfilVistaPreviaRef.current);
    };
  }, []);

  const iniciarSimulador = (sim, esExamen, activarTemporizador = esExamen, yaAleatorizado = false) => {
    const simPreparado = yaAleatorizado
      ? sim
      : {
          ...sim,
          preguntas: seleccionarPreguntasAleatorias(sim.preguntas, sim.preguntas.length)
        };
    registrarVisitaSimulador(simPreparado.id);
    finalizacionRegistradaRef.current = false;
    inicioSimuladorRef.current = 0;
    setSimActivo(simPreparado);
    setSimuladorParaElegir(null);
    setSimuladorParaConfigurar(null);
    setModoExamen(esExamen);
    setTemporizadorActivo(activarTemporizador);
    setIndicePregunta(0);
    setRespuestasUsuario({});
    setComprobadasEstudio({});
    setFinalizado(false);
    setTiempoRestante(sim.preguntas.length * 60);
    setTiempoTranscurrido(0);
    setEstadoRegistroProgreso('');
    setErrorRecordPersonal('');
    setErrorCalificacionesSimulador('');
    setMensajeCompartirSimulador('');
    try {
      const mejorResultado = Number(window.localStorage.getItem(`${CLAVE_RECORD_SIMULADOR}:${sim.id}`));
      setMejorResultadoPersonal(Number.isFinite(mejorResultado) ? Math.min(100, Math.max(0, mejorResultado)) : 0);
    } catch (error) {
      console.error('No se pudo leer el récord personal del simulador:', error);
      setMejorResultadoPersonal(0);
      setErrorRecordPersonal('No se pudo cargar el récord guardado en este navegador.');
    }
    setVista('jugando');
  };

  const abrirConfiguracionPractica = (sim) => {
    setMenuSimuladorAbierto(null);
    setSimuladorParaElegir(null);
    setSimuladorParaConfigurar(sim);
    setModoTiempoPractica('sin-limite');
    setTipoCantidadPractica('todas');
    setCantidadPreguntasPractica(String(Math.min(10, sim.preguntas.length)));
  };

  const iniciarPracticaConfigurada = () => {
    if (!simuladorParaConfigurar) return;
    const cantidadTotal = simuladorParaConfigurar.preguntas.length;
    const cantidad = tipoCantidadPractica === 'todas' ? cantidadTotal : cantidadIngresada;
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > cantidadTotal) {
      console.error(`Cantidad de preguntas inválida: ${cantidad}`);
      return;
    }

    const simuladorPractica = {
      ...simuladorParaConfigurar,
      preguntas: seleccionarPreguntasAleatorias(simuladorParaConfigurar.preguntas, cantidad)
    };
    iniciarSimulador(simuladorPractica, false, modoTiempoPractica === 'un-minuto', true);
  };

  const abrirCuestionario = (sim, indice = 0) => {
    registrarVisitaSimulador(sim.id);
    setSimActivo(sim);
    setSimuladorParaElegir(null);
    setIndicePregunta(indice);
    setVista('cuestionario');
  };

  const copiarEnlace = async (sim) => {
    setMenuSimuladorAbierto(null);
    const url = new URL(window.location.href);
    url.searchParams.set('simulador', sim.id);
    const enlace = url.toString();
    try {
      await navigator.clipboard.writeText(enlace);
      window.alert('Enlace copiado al portapapeles');
    } catch (error) {
      console.error('No se pudo copiar el enlace:', error);
      window.prompt('No se pudo copiar automáticamente. Copia el enlace:', enlace);
    }
  };

  const esPreguntaCorrecta = (pregunta, respUsuario) => {
    if (respUsuario === undefined) return false;
    if (pregunta.tipo === 'relacionar' && pregunta.relacion) {
      const pares = pregunta.relacion.pares;
      return Object.keys(pares).every((k) => Number(respUsuario[k]) === Number(pares[k]));
    }
    const correctas = pregunta.correctas || [pregunta.correcta ?? 0];
    if (esPreguntaMultiple(pregunta)) {
      if (!Array.isArray(respUsuario) || respUsuario.length !== correctas.length) return false;
      return correctas.every((c) => respUsuario.includes(c));
    }
    return Number(respUsuario) === Number(correctas[0]);
  };

  const handleSeleccion = (idxOpcion) => {
    if (finalizado) return;
    const pregActual = simActivo.preguntas[indicePregunta];
    if (!modoExamen && comprobadasEstudio[indicePregunta]) return;

    if (esPreguntaMultiple(pregActual)) {
      const actuales = Array.isArray(respuestasUsuario[indicePregunta]) ? respuestasUsuario[indicePregunta] : [];
      const nuevas = actuales.includes(idxOpcion)
        ? actuales.filter((i) => i !== idxOpcion)
        : [...actuales, idxOpcion];
      setRespuestasUsuario({ ...respuestasUsuario, [indicePregunta]: nuevas });
    } else {
      setRespuestasUsuario({ ...respuestasUsuario, [indicePregunta]: idxOpcion });
      if (!modoExamen) {
        setComprobadasEstudio({ ...comprobadasEstudio, [indicePregunta]: true });
      }
    }
  };

  const handleSeleccionRelacion = (idxIzq, idxDer) => {
    if (finalizado) return;
    if (!modoExamen && comprobadasEstudio[indicePregunta]) return;
    const actual = respuestasUsuario[indicePregunta] || {};
    setRespuestasUsuario({
      ...respuestasUsuario,
      [indicePregunta]: { ...actual, [idxIzq]: idxDer }
    });
  };

  const finalizarSimulador = () => {
    if (!simActivo || finalizado || finalizacionRegistradaRef.current) return;
    finalizacionRegistradaRef.current = true;

    let aciertosRun = 0;
    simActivo.preguntas.forEach((p, idx) => {
      if (esPreguntaCorrecta(p, respuestasUsuario[idx])) aciertosRun++;
    });
    const duracionRun = tiempoTranscurrido;
    const porcentajeRun = Math.round((aciertosRun / simActivo.preguntas.length) * 100);
    setTiempoTranscurrido(duracionRun);
    setEstadoRegistroProgreso('guardando');
    if (porcentajeRun > mejorResultadoPersonal) {
      setMejorResultadoPersonal(porcentajeRun);
      try {
        window.localStorage.setItem(`${CLAVE_RECORD_SIMULADOR}:${simActivo.id}`, String(porcentajeRun));
        setErrorRecordPersonal('');
      } catch (error) {
        console.error('No se pudo guardar el récord personal del simulador:', error);
        setErrorRecordPersonal('No se pudo guardar el récord en este navegador.');
      }
    }
    setFinalizado(true);

    const registrarResultadoGlobal = async () => {
      try {
        const response = await fetch('/api/progreso', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            preguntasEvaluadas: simActivo.preguntas.length,
            aciertos: aciertosRun
          })
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          throw new Error('No se pudo conectar con el registro global. Usa la web desplegada con Vercel.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo registrar el resultado global.');
        if (
          !data.stats
          || !Number.isSafeInteger(data.stats.completados)
          || data.stats.completados < 0
          || !Number.isSafeInteger(data.stats.evaluadas)
          || data.stats.evaluadas < 0
          || !Number.isSafeInteger(data.stats.aciertos)
          || data.stats.aciertos < 0
          || data.stats.aciertos > data.stats.evaluadas
        ) {
          throw new Error('El servicio devolvió estadísticas globales inválidas.');
        }

        setStats((actuales) => combinarEstadisticas(actuales, data.stats));
        setEstadisticasCargadas(true);
        setErrorEstadisticas('');
        setEstadoRegistroProgreso('guardado');
      } catch (error) {
        console.error('No se pudo registrar el resultado compartido:', error);
        setErrorEstadisticas(error instanceof Error ? error.message : 'No se pudo registrar el resultado compartido.');
        setEstadoRegistroProgreso('error');
      }
    };

    void registrarResultadoGlobal();
  };

  const calificarTestDaypo = async (id, rating) => {
    if (!idVotanteDaypo || calificandoDaypoId) return;
    setCalificandoDaypoId(id);

    try {
      const response = await fetch('/api/daypo-calificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, rating, visitorId: idVotanteDaypo })
      });
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Las calificaciones compartidas requieren la web desplegada con Vercel.');
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar tu calificación.');
      if (
        !data.calificacion
        || !Number.isFinite(data.calificacion.promedio)
        || data.calificacion.promedio < 0
        || data.calificacion.promedio > 5
        || !Number.isSafeInteger(data.calificacion.cantidad)
        || data.calificacion.cantidad < 1
        || data.calificacion.miCalificacion !== rating
      ) {
        throw new Error('El servicio devolvió una calificación inválida.');
      }

      setCalificacionesDaypo((actuales) => ({ ...actuales, [id]: data.calificacion }));
      setErrorCalificacionesDaypo('');
    } catch (error) {
      console.error('No se pudo guardar la calificación del test:', error);
      setErrorCalificacionesDaypo(error instanceof Error ? error.message : 'No se pudo guardar tu calificación.');
    } finally {
      setCalificandoDaypoId(null);
    }
  };

  const calificarSimulador = async (id, rating) => {
    if (!idVotanteDaypo || calificandoSimuladorId) return;
    setCalificandoSimuladorId(id);

    try {
      const response = await fetch('/api/daypo-calificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, rating, visitorId: idVotanteDaypo, type: 'simulador' })
      });
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Las calificaciones compartidas requieren la web desplegada con Vercel.');
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar tu valoración.');
      if (
        !data.calificacion
        || !Number.isFinite(data.calificacion.promedio)
        || data.calificacion.promedio < 0
        || data.calificacion.promedio > 5
        || !Number.isSafeInteger(data.calificacion.cantidad)
        || data.calificacion.cantidad < 1
        || data.calificacion.miCalificacion !== rating
      ) {
        throw new Error('El servicio devolvió una valoración de simulador inválida.');
      }

      setCalificacionesSimuladores((actuales) => ({ ...actuales, [id]: data.calificacion }));
      setErrorCalificacionesSimulador('');
    } catch (error) {
      console.error('No se pudo guardar la valoración del simulador:', error);
      setErrorCalificacionesSimulador(error instanceof Error
        ? error.message
        : 'No se pudo guardar tu valoración.');
    } finally {
      setCalificandoSimuladorId(null);
    }
  };

  const compartirSimulador = async (canal) => {
    if (!simActivo) return;
    const url = new URL(window.location.href);
    url.searchParams.set('simulador', simActivo.id);
    const enlace = url.toString();
    const texto = `Practiqué ${limpiarNombreSimulador(simActivo.titulo)} en felixcoque.dev.`;

    if (canal === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}`, '_blank', 'noopener,noreferrer');
      setMensajeCompartirSimulador('Se abrió Facebook para compartir el simulador.');
      return;
    }

    try {
      if (navigator.share) {
        await navigator.share({ title: limpiarNombreSimulador(simActivo.titulo), text: texto, url: enlace });
        setMensajeCompartirSimulador('Enlace compartido.');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(enlace);
        setMensajeCompartirSimulador('Enlace copiado. Pégalo en Instagram para compartirlo.');
      } else {
        window.prompt('Copia este enlace para compartir el simulador en Instagram:', enlace);
        setMensajeCompartirSimulador('Puedes copiar el enlace y pegarlo en Instagram.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('No se pudo compartir el simulador:', error);
      setMensajeCompartirSimulador('No se pudo compartir automáticamente. Copia el enlace desde el menú del simulador.');
    }
  };

  useEffect(() => {
    finalizarSimuladorRef.current = finalizarSimulador;
  });

  const handleSubirJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        const nuevos = Array.isArray(data) ? data : [data];
        setSimuladores((prev) => [...nuevos, ...prev]);
        alert(`¡Se cargaron ${nuevos.length} simulador(es) correctamente!`);
      } catch {
        alert('Error al leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  const simuladoresFiltrados = simuladores
    .filter((s) => {
      const subgrupo = obtenerSubgrupo(s);
      const coincideCat = coincideCategoria(s, filtroCategoria);
      const coincideSemestre = filtroSemestre === 'TODOS' || subgrupo === filtroSemestre;
      const coincideTexto = limpiarNombreSimulador(s.titulo).toLowerCase().includes(busqueda.toLowerCase()) || 
                            formatearSubgrupo(subgrupo).toLowerCase().includes(busqueda.toLowerCase()) ||
                            String(s.subtitulo || '').toLowerCase().includes(busqueda.toLowerCase());
      return coincideCat && coincideSemestre && coincideTexto;
    })
    .sort((a, b) => {
      const diff = compararPorSemestreDescendente(a, b);
      if (diff !== 0) return diff;
      return limpiarNombreSimulador(a.titulo).localeCompare(limpiarNombreSimulador(b.titulo), 'es');
    });

  const coloresTarjeta = [
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#002B49] text-[#002B49]',
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#FF6B00] text-[#002B49]',
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#3B6988] text-[#002B49]',
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#5293B8] text-[#002B49]'
  ];

  const preguntasTotales = simuladores.reduce((total, sim) => total + sim.preguntas.length, 0);
  const porcentajeGlobal = stats.evaluadas > 0 ? Math.round((stats.aciertos / stats.evaluadas) * 100) : 0;
  const pregActual = simActivo?.preguntas[indicePregunta];
  const respuestasCorrectasActuales = pregActual?.correctas || [pregActual?.correcta ?? 0];
  const esActualMultiple = esPreguntaMultiple(pregActual);
  const yaComprobada = !modoExamen && comprobadasEstudio[indicePregunta];
  const obtenerEstadoPregunta = (pregunta, indice) => {
    const respuesta = respuestasUsuario[indice];
    const respondida = esPreguntaMultiple(pregunta)
      ? Array.isArray(respuesta) && respuesta.length > 0
      : pregunta.tipo === 'relacionar'
        ? respuesta && Object.keys(respuesta).length > 0
        : respuesta !== undefined && respuesta !== null;
    if (!respondida) return 'pendiente';
    const evaluada = finalizado || (!modoExamen && comprobadasEstudio[indice]);
    if (!evaluada) return 'respondida';
    return esPreguntaCorrecta(pregunta, respuesta) ? 'correcta' : 'incorrecta';
  };
  const preguntasRespondidas = simActivo?.preguntas.filter((pregunta, indice) =>
    obtenerEstadoPregunta(pregunta, indice) !== 'pendiente'
  ).length ?? 0;
  const preguntasSinResponder = (simActivo?.preguntas.length ?? 0) - preguntasRespondidas;
  const preguntasIncorrectas = simActivo?.preguntas.filter((pregunta, indice) =>
    obtenerEstadoPregunta(pregunta, indice) === 'incorrecta'
  ).length ?? 0;
  const aciertosFinales = simActivo?.preguntas.filter((pregunta, indice) =>
    esPreguntaCorrecta(pregunta, respuestasUsuario[indice])
  ).length ?? 0;
  const porcentajeFinal = simActivo?.preguntas.length
    ? Math.round((aciertosFinales / simActivo.preguntas.length) * 100)
    : 0;
  const calificacionFinal = simActivo?.preguntas.length
    ? (aciertosFinales / simActivo.preguntas.length) * 10
    : 0;
  const calificacionComunitariaSimulador = simActivo
    ? calificacionesSimuladores[simActivo.id]
    : null;
  const cantidadTotalConfigurada = simuladorParaConfigurar?.preguntas.length ?? 0;
  const cantidadIngresada = Number(cantidadPreguntasPractica);
  const cantidadPersonalizadaValida = Number.isInteger(cantidadIngresada)
    && cantidadIngresada >= 1
    && cantidadIngresada <= cantidadTotalConfigurada;
  const cantidadPreguntasSeleccionada = tipoCantidadPractica === 'todas'
    ? cantidadTotalConfigurada
    : cantidadPersonalizadaValida ? cantidadIngresada : null;

  const handleActualizarFotoPerfil = async (event) => {
    event.preventDefault();
    if (!fotoPerfilArchivo || !contrasenaFotoPerfil) {
      setErrorFotoPerfil('Selecciona una imagen e ingresa la contraseña de administración.');
      return;
    }

    setSubiendoFotoPerfil(true);
    setErrorFotoPerfil('');
    setMensajeFotoPerfil('');

    try {
      const formData = new FormData();
      formData.append('file', fotoPerfilArchivo);
      const response = await fetch('/api/profile-photo', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${contrasenaFotoPerfil}` },
        body: formData
      });
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('La carga requiere que Vercel Blob esté configurado en el sitio publicado.');
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar la foto de perfil.');

      setFotoPerfilUrl(`${data.url}?actualizada=${Date.now()}`);
      setFotoPerfilArchivo(null);
      if (fotoPerfilVistaPreviaRef.current) URL.revokeObjectURL(fotoPerfilVistaPreviaRef.current);
      fotoPerfilVistaPreviaRef.current = '';
      setFotoPerfilVistaPrevia('');
      setContrasenaFotoPerfil('');
      setEditorFotoPerfilAbierto(false);
      setMensajeFotoPerfil('Foto actualizada y publicada para todos los visitantes.');
    } catch (error) {
      setErrorFotoPerfil(error instanceof Error ? error.message : 'No se pudo guardar la foto de perfil.');
    } finally {
      setSubiendoFotoPerfil(false);
    }
  };

  return (
    <div className={`min-h-screen font-sans flex flex-col md:flex-row items-start p-3 md:p-4 gap-4 transition-colors ${modoOscuro ? 'bg-zinc-900 text-zinc-100' : 'bg-[#F4F7FA] text-[#002B49]'}`}>

      {/* BARRA LATERAL EN TARJETA REDONDEADA */}
      <aside className={`w-full md:w-64 md:sticky md:top-4 md:h-[calc(100vh-2rem)] md:overflow-y-auto rounded-3xl border-2 p-4 flex flex-col justify-between shrink-0 transition-colors ${modoOscuro ? 'bg-zinc-950 border-zinc-700' : 'bg-[#fafaf8] border-zinc-900'}`}>
        <div>
          <div className="pb-3.5 border-b border-zinc-300 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-amber-300 border-2 border-zinc-900 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" fill="none" stroke="#18181b" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  <path d="M9 19.5l2 2 4-4" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="font-mono font-black text-base tracking-tight leading-none">
                  felixcoque<span className="text-indigo-500">.dev</span>
                </div>
                <p className="text-[11px] text-zinc-500 font-mono mt-1">COFE • personal web</p>
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between">
              <span className="text-[11px] font-mono text-zinc-500 font-bold">v1.0.0</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-600 text-emerald-900 text-[11px] font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> online
                </span>
                <button
                  onClick={() => setModoOscuro(!modoOscuro)}
                  title="Cambiar tema"
                  className={`w-7 h-7 rounded-full border flex items-center justify-center transition cursor-pointer ${modoOscuro ? 'border-zinc-600 bg-zinc-800 text-amber-400' : 'border-zinc-900 bg-white text-zinc-900 hover:bg-zinc-100'}`}
                >
                  {modoOscuro ? <Sun size={13} /> : <Moon size={13} />}
                </button>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider px-2 mt-4 mb-2 font-mono">EXPLORAR</div>

          <nav className="space-y-1">
            <button
              onClick={() => setVista('inicio')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'inicio'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-[#073759] text-zinc-300' : 'hover:bg-[#002B49]/10 text-[#002B49]'
              }`}
            >
              <Home size={16} className={vista === 'inicio' ? 'text-[#FF6B00]' : ''} /> Inicio
            </button>
            <button
              onClick={() => setVista('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'dashboard'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-[#073759] text-zinc-300' : 'hover:bg-[#002B49]/10 text-[#002B49]'
              }`}
            >
              <LayoutDashboard size={16} className={vista === 'dashboard' ? 'text-[#FF6B00]' : ''} /> Dashboard
            </button>
            <button
              onClick={() => setVista('simuladores')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'simuladores' || vista === 'jugando' || vista === 'cuestionario'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-[#073759] text-zinc-300' : 'hover:bg-[#002B49]/10 text-[#002B49]'
              }`}
            >
              <span className="flex items-center gap-3">
                <BookOpen size={16} className={vista === 'simuladores' || vista === 'jugando' || vista === 'cuestionario' ? 'text-[#FF6B00]' : ''} /> Simuladores
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-zinc-950 font-black">
                {simuladores.length}
              </span>
            </button>
            <button
              onClick={() => setVista('proyectos')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'proyectos' || vista === 'daypo'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-200/70 text-zinc-800'
              }`}
            >
              <span className="flex items-center gap-3">
                <Briefcase size={16} className={vista === 'proyectos' || vista === 'daypo' ? 'text-[#FF6B00]' : ''} /> Proyectos
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-zinc-950 font-black">
                {PROYECTOS_CATALOGO.length}
              </span>
            </button>
            <button
              onClick={() => setVista('sobre-mi')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'sobre-mi'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-200/70 text-zinc-800'
              }`}
            >
              <User size={16} className={vista === 'sobre-mi' ? 'text-[#FF6B00]' : ''} /> Sobre mí
            </button>
          </nav>

          {/* Consola cofe.exe estilo terminal retro */}
          <div className="mt-6 border border-zinc-900 rounded-2xl overflow-hidden font-mono text-xs bg-[#f3ead8] text-zinc-900">
            <div className="flex items-center gap-2 px-3 py-2 bg-[#faf6ee] border-b border-zinc-300">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400 border border-zinc-800"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-zinc-800"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-zinc-800"></span>
              </div>
              <span className="text-[11px] text-zinc-500 font-bold ml-1">cofe.exe</span>
            </div>
            <div className="p-3.5 space-y-1.5">
              <p className="text-zinc-500">$ status</p>
              <div className="flex items-center gap-1">
                <span>unemi</span>
                <span className="flex-1 border-b border-dotted border-zinc-400"></span>
                <span className="text-emerald-700 font-bold">ok</span>
              </div>
              <div className="flex items-center gap-1">
                <span>edición</span>
                <span className="flex-1 border-b border-dotted border-zinc-400"></span>
                <span className="text-zinc-800 font-bold">2026</span>
              </div>
              <p
                className="flex items-center gap-1 pt-2 text-[10px]"
                aria-live="polite"
                title={errorContadorVisitas || 'Visitas globales registradas en esta plataforma'}
              >
                <Eye size={12} />
                <span className="font-bold">
                  {visitas === null
                    ? errorContadorVisitas ? 'contador requiere configuración' : 'cargando visitas...'
                    : `${visitas.toLocaleString('es-EC')} visitas`}
                </span>
              </p>
              {salidaTerminal && (
                <p className="pt-1 text-[10px] font-bold text-indigo-800 break-words">{salidaTerminal}</p>
              )}
              <form onSubmit={ejecutarComandoTerminal} className="pt-2 flex items-center gap-1 text-zinc-950 font-bold">
                <label htmlFor="cofe-terminal-input" className="shrink-0">felix@cofe:~$</label>
                <input
                  id="cofe-terminal-input"
                  type="text"
                  value={comandoTerminal}
                  onChange={(e) => setComandoTerminal(e.target.value)}
                  autoComplete="off"
                  spellCheck="false"
                  aria-label="Terminal cofe.exe"
                  className="min-w-0 flex-1 bg-transparent font-mono text-xs font-bold text-zinc-950 focus:outline-none"
                />
              </form>
            </div>
          </div>
        </div>

        {/* Footer barra lateral */}
        <div className="mt-6 pt-4 border-t border-zinc-300 dark:border-zinc-800 space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            <a
              href="https://www.facebook.com/BECOFE"
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center py-2.5 border border-zinc-900 rounded-2xl bg-white hover:bg-blue-50 text-zinc-900 transition"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-[#1877F2]">
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/>
              </svg>
              <span className="text-[9px] font-bold font-mono mt-1">Facebook</span>
            </a>

            <a
              href="https://wa.me/593987755784?text=Hola%20Felix,%20vengo%20desde%20felixcoque.dev"
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center py-2.5 border border-zinc-900 rounded-2xl bg-white hover:bg-emerald-50 text-zinc-900 transition"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-[#25D366]">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 1.856.001 3.598.723 4.907 2.034 1.31 1.311 2.031 3.054 2.03 4.908-.001 3.825-3.113 6.938-6.937 6.938z"/>
              </svg>
              <span className="text-[9px] font-bold font-mono mt-1">WhatsApp</span>
            </a>

            <a
              href="https://www.instagram.com/becofe1973/"
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center py-2.5 border border-zinc-900 rounded-2xl bg-white hover:bg-pink-50 text-zinc-900 transition"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-[#E4405F]">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
              <span className="text-[9px] font-bold font-mono mt-1">Instagram</span>
            </a>
          </div>

          <label className="flex items-center justify-center gap-2 w-full py-2 px-3 border border-dashed border-zinc-500 rounded-xl text-xs font-mono font-bold cursor-pointer hover:bg-zinc-200/50 transition">
            <Upload size={14} /> Cargar Banco (.json)
            <input type="file" accept=".json" onChange={handleSubirJSON} className="hidden" />
          </label>
          <div className="flex items-center justify-center gap-1 font-mono text-[10px] text-zinc-500 font-bold">
            <MapPin size={11} /> ECUADOR • 2026
          </div>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <main className="min-w-0 flex-1 p-2 md:p-4 max-w-6xl mx-auto w-full">
        {vista === 'inicio' && (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-full bg-[#073759] text-white border border-[#1E5378] py-2.5">
              <div className="ticker-track flex w-max items-center gap-8 whitespace-nowrap font-mono text-[10px] font-bold tracking-widest">
                {[0, 1].map((copia) => (
                  <div key={copia} aria-hidden={copia === 1} className="flex items-center gap-8 px-4">
                    <span>CUESTIONARIOS CON RESPUESTAS</span>
                    <span className="text-[#FF6B00]">◆</span>
                    <span>SIMULACROS CRONOMETRADOS</span>
                    <span className="text-[#FF6B00]">◆</span>
                    <span>APRENDE A TU RITMO</span>
                    <span className="text-[#FF6B00]">◆</span>
                    <span>SISTEMA DE SIMULACIÓN ACADÉMICA</span>
                    <span className="text-[#FF6B00]">◆</span>
                  </div>
                ))}
              </div>
            </div>

            <section className="grid gap-6 overflow-hidden rounded-3xl border border-[#1E5378] bg-[#002B49] p-6 text-white shadow-lg md:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div className="min-w-0">
                <span className="inline-flex rounded-full border border-[#1E5378] bg-[#073759] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[#DCEAF5]">
                  // Bienvenido a felixcoque.dev
                </span>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setVista('simuladores')}
                    className="group relative inline-flex flex-col items-start overflow-hidden rounded-2xl border border-[#3B6988] bg-[#073759]/90 px-4 py-3 text-left shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#0B4670] hover:shadow-[0_10px_25px_-5px_rgba(255,107,0,0.35)] cursor-pointer"
                  >
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-black uppercase leading-tight tracking-tight text-white transition-colors duration-300 group-hover:text-[#DCEAF5]">
                      ENTRENA HOY.{' '}
                      <span className="text-[#FF6B00] transition-colors duration-300 group-hover:text-white">
                        SUPERA TU PRÓXIMO RETO.
                      </span>
                    </h1>
                    <span className="mt-2 h-0.5 w-12 rounded-full bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                  </button>
                </div>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#D0E0EC] md:text-base">
                  Practica con cuestionarios, repasa respuestas y sigue avanzando a tu ritmo.
                </p>
                <button
                  onClick={() => {
                    if (preguntaDestacada) abrirCuestionario(preguntaDestacada.simulador, preguntaDestacada.indice);
                  }}
                  disabled={!preguntaDestacada}
                  aria-label={preguntaDestacada
                    ? `Abrir pregunta de ${limpiarNombreSimulador(preguntaDestacada.simulador.titulo)}: ${preguntaDestacada.texto}`
                    : 'No hay preguntas disponibles'}
                  className="mt-5 flex w-full min-w-0 max-w-full items-start gap-2 rounded-2xl border border-[#8AA7BB] bg-white px-4 py-2.5 text-left font-mono text-xs text-[#002B49] shadow-sm transition hover:border-[#FF6B00] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="shrink-0 pt-0.5 font-bold text-[#3B6988]">cofe@web:~$</span>
                  <span
                    key={preguntaDestacada
                      ? `${preguntaDestacada.simulador.id}-${preguntaDestacada.indice}`
                      : 'sin-pregunta'}
                    className="min-w-0 flex-1 whitespace-normal break-words leading-relaxed"
                  >
                    {preguntaDestacada?.texto || 'Carga un banco para ver preguntas'}
                  </span>
                  <span className="mt-0.5 shrink-0 animate-pulse">▋</span>
                </button>
                {preguntaDestacada && (
                  <p className="mt-2 text-xs text-[#3B6988]">
                    Pregunta de: <span className="font-bold">{limpiarNombreSimulador(preguntaDestacada.simulador.titulo)}</span>
                  </p>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={() => setVista('simuladores')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF6B00] px-5 py-3 text-sm font-bold text-[#002B49] transition hover:bg-[#E55F00]"
                  >
                    Explorar simuladores <ArrowRight size={16} />
                  </button>
                  <button
                    onClick={() => setVista('proyectos')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1E5378] bg-[#073759] px-5 py-3 text-sm font-bold text-white transition hover:border-[#FF6B00] hover:bg-[#154B70]"
                  >
                    Ver proyectos <ArrowRight size={16} />
                  </button>
                </div>
                <div className="mt-4">
                  <span
                    className="inline-flex items-center gap-2 rounded-full border border-[#1E5378] bg-[#073759] px-4 py-2 font-mono text-xs font-bold text-white"
                    aria-live="polite"
                    title={errorContadorVisitas || 'Visitas globales registradas al cargar la plataforma'}
                  >
                    <Eye size={15} className="text-[#FF6B00]" />
                    {visitas === null
                      ? errorContadorVisitas ? 'Configura Upstash' : 'Cargando visitas...'
                      : `${visitas.toLocaleString('es-EC')} ingresos a simuladores`}
                  </span>
                  {errorContadorVisitas && (
                    <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#D0E0EC]" role="status">
                      {errorContadorVisitas}
                    </p>
                  )}
                </div>
              </div>
              <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-2xl border border-white/80 bg-[#002B49] p-2 lg:min-h-[28rem]">
                <img
                  src="/Imagen_inicio_transparente.png"
                  alt="Computadora retro UNEMI integrada al fondo institucional"
                  className="relative z-10 h-full max-h-[28rem] w-full object-contain drop-shadow-[0_22px_25px_rgba(0,0,0,0.4)]"
                />
              </div>
            </section>

            <section className="grid gap-6 rounded-3xl border border-[#D8E2EB] bg-white p-5 shadow-sm md:p-8 lg:grid-cols-[1fr_1fr] lg:items-center">
              <div>
                <span className="inline-flex rounded-full border border-[#D8E2EB] bg-[#F4F7FA] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#3B6988]">
                  Un lugar para aprender
                </span>
                <h2 className="mt-3 text-2xl font-black leading-tight md:text-3xl">
                  PRACTICA, REPASA Y AVANZA A TU RITMO.
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-600">
                  Elige un simulador para practicar o abre su cuestionario para consultar preguntas y respuestas correctas.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => setVista('simuladores')}
                  className="rounded-2xl border border-[#D8E2EB] border-t-4 border-t-[#002B49] bg-[#F4F7FA] p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <BookOpen size={20} className="text-[#002B49]" />
                  <span className="mt-3 block text-sm font-black">Explorar simuladores</span>
                  <span className="mt-1 flex items-center gap-1 text-xs text-zinc-600">Busca por materia <ArrowRight size={13} /></span>
                </button>
                <button
                  onClick={() => setVista('dashboard')}
                  className="rounded-2xl border border-[#D8E2EB] border-t-4 border-t-[#FF6B00] bg-[#F4F7FA] p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <LayoutDashboard size={20} className="text-[#FF6B00]" />
                  <span className="mt-3 block text-sm font-black">Ver mi progreso</span>
                  <span className="mt-1 flex items-center gap-1 text-xs text-zinc-600">Consulta tus resultados <ArrowRight size={13} /></span>
                </button>
              </div>
            </section>

            <section aria-label="Resumen de la plataforma" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: 'SIMULADORES', value: simuladores.length, color: 'text-[#002B49]' },
                { label: 'PREGUNTAS DISPONIBLES', value: preguntasTotales.toLocaleString('es-EC'), color: 'text-[#3B6988]' },
                {
                  label: 'SIMULADORES INTERNOS COMPLETADOS',
                  value: estadisticasCargadas ? stats.completados : '—',
                  color: 'text-[#FF6B00]'
                }
              ].map((dato) => (
                <div key={dato.label} className="rounded-2xl border border-[#D8E2EB] bg-white px-5 py-4">
                  <p className="font-mono text-[10px] font-bold tracking-wide text-zinc-500">{dato.label}</p>
                  <p className={`mt-1 text-3xl font-black ${dato.color}`}>{dato.value}</p>
                </div>
              ))}
            </section>

          </div>
        )}

        {/* VISTA: CATÁLOGO DE SIMULADORES */}
        {vista === 'simuladores' && (
          <div className="space-y-6">
            {/* 1. HERO BANNER: CENTRO DE COMANDO INTERACTIVO */}
            <div className="bg-[#002B49] text-white border-4 border-zinc-900 rounded-3xl p-6 md:p-8 relative overflow-hidden flex flex-col lg:flex-row lg:flex-wrap items-stretch justify-between gap-6 shadow-[6px_6px_0px_#18181b]">
              <div 
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{ backgroundImage: 'radial-gradient(#a1a1aa 1px, transparent 1px)', backgroundSize: '18px 18px' }}
              ></div>

              <div className="space-y-4 max-w-xl min-w-0 z-10 flex flex-col justify-between lg:flex-[1_1_55%]">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FF6B00] border border-[#FF6B00] rounded-full font-mono text-[11px] font-bold text-[#002B49]">
                    <span className="w-2 h-2 rounded-full bg-[#002B49] animate-ping"></span>
                    SISTEMA DE SIMULACIÓN ACADÉMICA
                  </div>
                  
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('catalogo-simuladores');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="group relative inline-flex flex-col items-start overflow-hidden rounded-2xl border border-[#3B6988] bg-[#073759]/90 px-4 py-2.5 text-left shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#0B4670] cursor-pointer"
                    >
                      <h1 translate="no" className="text-xl sm:text-2xl md:text-[26px] font-black tracking-tight leading-snug text-white transition-colors duration-300 group-hover:text-[#DCEAF5]">
                        ENTRENA<span className="text-[#FF6B00]">.</span> EVALÚA<span className="text-[#FF6B00]">.</span>{' '}
                        DOMINA EL <span className="text-[#FF6B00] transition-colors duration-300 group-hover:text-white">EXAMEN.</span>
                      </h1>
                      <span className="mt-1.5 h-0.5 w-10 rounded-full bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                    </button>
                  </div>
                  
                  <p className="text-xs md:text-sm text-zinc-400 font-medium leading-relaxed mt-3">
                    Bancos oficiales estructurados por semestre y especialidad. Practica sin límites en modo estudio guiado o ponte a prueba bajo presión cronometrada.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      if (simuladores.length > 0) {
                        const aleatorio = simuladores[Math.floor(Math.random() * simuladores.length)];
                        iniciarSimulador(aleatorio, true);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55F00] text-[#002B49] font-mono text-xs font-black border-2 border-white/20 transition cursor-pointer"
                  >
                    <Play size={15} className="fill-[#002B49]" /> SIMULACRO ALEATORIO
                  </button>
                  <span className="text-xs font-mono text-zinc-400">
                    {simuladores.reduce((acc, s) => acc + s.preguntas.length, 0)} reactivos indexados
                  </span>
                </div>
              </div>
              <div className="z-10 flex min-w-0 items-center justify-center lg:flex-[1_1_30%]">
                <div className="aspect-[16/10] w-full max-w-[28rem] overflow-hidden rounded-2xl border-4 border-[#FF6B00] shadow-lg">
                  <img
                    src="/computadora.jpeg"
                    alt="Plataforma de Simuladores"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="z-10 bg-[#073759]/80 border border-[#1E5378] rounded-2xl p-4 flex flex-col justify-between font-mono text-xs lg:flex-[1_1_100%]">
                <div className="flex items-center justify-between pb-2 border-b border-[#1E5378]">
                  <span className="text-[#D0E0EC] text-xs font-bold tracking-wider">MÓDULOS ACTIVOS</span>
                  <span className="text-emerald-400 text-[11px] font-bold">● READY</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
                  <button
                    onClick={() => { setFiltroCategoria('UNEMI'); setFiltroSemestre('TODOS'); }}
                    className={`group relative overflow-hidden w-full text-left px-4 py-3 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-3 cursor-pointer ${
                      filtroCategoria === 'UNEMI'
                        ? 'bg-[#0B4670] border-[#FF6B00] shadow-sm'
                        : 'bg-[#002B49] border-[#1E5378] hover:border-[#FF6B00] hover:bg-[#0B4670]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[#9FC6DA] font-bold text-[11px] tracking-wide">01 // INGENIERÍA TI</p>
                      <p className="text-white font-black text-sm mt-0.5 truncate">Bancos UNEMI</p>
                    </div>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-[#FF6B00]/15 border border-[#FF6B00]/40 text-[#FF6B00] text-xs font-black transition-colors group-hover:bg-[#FF6B00] group-hover:text-[#002B49]">
                        {simuladores.filter((s) => s.categoria === 'UNEMI').length}
                      </span>
                      <ArrowRight size={14} aria-hidden="true" className="text-[#9FC6DA] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#FF6B00]" />
                    </span>
                    <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                  </button>

                  <button
                    onClick={() => { setFiltroCategoria('MILITAR'); setFiltroSemestre('TODOS'); }}
                    className={`group relative overflow-hidden w-full text-left px-4 py-3 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-3 cursor-pointer ${
                      filtroCategoria === 'MILITAR'
                        ? 'bg-[#0B4670] border-[#FF6B00] shadow-sm'
                        : 'bg-[#002B49] border-[#1E5378] hover:border-[#FF6B00] hover:bg-[#0B4670]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-amber-300 font-bold text-[11px] tracking-wide">02 // DOCTRINA & COIP</p>
                      <p className="text-white font-black text-sm mt-0.5 truncate">Inspectoría COFE</p>
                    </div>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black transition-colors group-hover:bg-[#FF6B00] group-hover:text-[#002B49]">
                        {simuladores.filter((s) => esCategoriaMilitar(s.categoria)).length}
                      </span>
                      <ArrowRight size={14} aria-hidden="true" className="text-[#9FC6DA] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#FF6B00]" />
                    </span>
                    <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                  </button>
                </div>

                <div className="pt-2 border-t border-[#1E5378] flex justify-between text-[11px] text-[#9FC6DA]">
                  <span>AUTOR: COFE</span>
                  <span>EDICIÓN 2026</span>
                </div>
              </div>
            </div>

            {/* 2. BARRA ÚNICA DE BÚSQUEDA Y FILTRADO */}
            <div id="catalogo-simuladores" className="grid grid-cols-1 gap-2 bg-white text-zinc-900 border border-[#D8E2EB] rounded-2xl p-3 shadow-sm scroll-mt-6 md:grid-cols-2 lg:grid-cols-5">
              <div className="md:col-span-2 relative">
                <Search className="absolute left-3 top-2.5 text-zinc-500" size={17} />
                <input
                  type="text"
                  placeholder="Buscar por nombre, categoría o tema..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full bg-[#f6f6f4] border-2 border-zinc-900 rounded-xl pl-9 pr-4 py-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 border-2 border-zinc-900 rounded-xl px-2.5 py-1.5 bg-[#fafaf8]">
                <span className="font-mono text-[10px] text-zinc-500 font-bold uppercase shrink-0">CATEGORÍA:</span>
                <select 
                  value={filtroCategoria} 
                  onChange={(e) => {
                    setFiltroCategoria(e.target.value);
                    setFiltroSemestre('TODOS');
                  }}
                  className="w-full bg-transparent text-xs font-bold font-mono focus:outline-none cursor-pointer"
                >
                  <option value="TODOS">Todas</option>
                  <option value="UNEMI">UNEMI</option>
                  <option value="MILITAR">MILITAR</option>
                </select>
              </div>

              <div className="flex items-center gap-2 border-2 border-zinc-900 rounded-xl px-2.5 py-1.5 bg-[#fafaf8]">
                <span className="font-mono text-[10px] text-zinc-500 font-bold uppercase shrink-0">
                  {filtroCategoria === 'MILITAR' ? 'ÁREA:' : 'SEMESTRE:'}
                </span>
                <select 
                  value={filtroSemestre} 
                  onChange={(e) => setFiltroSemestre(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold font-mono focus:outline-none cursor-pointer"
                >
                  <option value="TODOS">
                    {filtroCategoria === 'MILITAR' ? 'Todas las áreas' : 'Todos los semestres'}
                  </option>
                  {semestresDisponibles.map((sem) => (
                    <option key={sem} value={sem}>{formatearSubgrupo(sem)}</option>
                  ))}
                </select>
              </div>

              <div role="group" aria-label="Vista del catálogo" className="flex items-center justify-end rounded-xl border-2 border-zinc-900 bg-[#F4F7FA] p-1">
                <button
                  type="button"
                  aria-label="Vista en cuadrícula"
                  aria-pressed={vistaCatalogo === 'cuadricula'}
                  title="Cuadrícula"
                  onClick={() => setVistaCatalogo('cuadricula')}
                  className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${vistaCatalogo === 'cuadricula' ? 'bg-[#002B49] text-white' : 'text-[#002B49] hover:bg-white'}`}
                >
                  <LayoutGrid size={17} />
                </button>
                <button
                  type="button"
                  aria-label="Vista en lista"
                  aria-pressed={vistaCatalogo === 'lista'}
                  title="Lista"
                  onClick={() => setVistaCatalogo('lista')}
                  className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${vistaCatalogo === 'lista' ? 'bg-[#002B49] text-white' : 'text-[#002B49] hover:bg-white'}`}
                >
                  <List size={17} />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black tracking-tight uppercase font-mono">
                SIMULADORES DISPONIBLES ({simuladoresFiltrados.length})
              </h2>
              {(filtroCategoria !== 'TODOS' || filtroSemestre !== 'TODOS' || busqueda) && (
                <button
                  onClick={() => { setFiltroCategoria('TODOS'); setFiltroSemestre('TODOS'); setBusqueda(''); }}
                  className="text-xs font-mono font-bold underline text-indigo-500 hover:text-indigo-400 cursor-pointer"
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            {/* 3. TARJETAS DE SIMULADORES */}
            <div className={`grid grid-cols-1 gap-3 ${vistaCatalogo === 'cuadricula' ? 'md:grid-cols-2' : ''}`}>
              {simuladoresFiltrados.map((sim, idx) => {
                const colorFondo = coloresTarjeta[idx % coloresTarjeta.length];
                const menuAbierto = menuSimuladorAbierto === sim.id;
                const totalVistas = obtenerVisitasSimulador(sim);

                return (
                  <div
                    key={sim.id}
                    className={`${colorFondo} relative ${menuAbierto ? 'z-30' : ''} ${vistaCatalogo === 'lista' ? 'flex flex-col gap-3 rounded-2xl px-4 py-3 md:flex-row md:items-center md:gap-4' : 'flex flex-col justify-between rounded-2xl p-4'} hover:translate-x-0.5 hover:translate-y-0.5 transition duration-150 shadow-[4px_4px_0px_#18181b]`}
                  >
                    <div className={`min-w-0 ${vistaCatalogo === 'lista' ? 'flex-1' : ''}`}>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold font-mono bg-white border-2 border-zinc-900">
                          {sim.categoria} • {formatearSubgrupo(obtenerSubgrupo(sim))}
                        </span>
                        <div className="flex items-center gap-2">
                          {(() => {
                            const valSim = calificacionesSimuladores[sim.id];
                            const tieneVotos = valSim && valSim.cantidad > 0;
                            return (
                              <span
                                title={tieneVotos
                                  ? `Valoración comunitaria: ${valSim.promedio.toFixed(1)} / 5 (${valSim.cantidad} ${valSim.cantidad === 1 ? 'voto' : 'votos'})`
                                  : 'Sin valoraciones aún'}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                                  tieneVotos
                                    ? 'border-amber-500 bg-amber-50 text-amber-900'
                                    : 'border-zinc-300 bg-white/80 text-zinc-500'
                                }`}
                              >
                                <Star
                                  size={12}
                                  className={tieneVotos ? 'fill-amber-400 text-amber-500' : 'text-zinc-400'}
                                />
                                {tieneVotos ? `${valSim.promedio.toFixed(1)} (${valSim.cantidad})` : '—'}
                              </span>
                            );
                          })()}
                          <span className="text-xs font-bold font-mono">{sim.preguntas.length} preg.</span>
                          <div className="relative" data-simulador-menu>
                            <button
                              type="button"
                              aria-label={`Acciones de ${limpiarNombreSimulador(sim.titulo)}`}
                              aria-haspopup="menu"
                              aria-expanded={menuAbierto}
                              aria-controls={`menu-simulador-${sim.id}`}
                              onClick={() => setMenuSimuladorAbierto(menuAbierto ? null : sim.id)}
                              className="rounded-full p-1 text-[#002B49] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF6B00]"
                            >
                              <MoreHorizontal size={19} />
                            </button>
                            {menuAbierto && (
                              <div
                                id={`menu-simulador-${sim.id}`}
                                role="menu"
                                className="absolute right-0 top-full z-40 mt-2 w-52 rounded-2xl border border-[#D8E2EB] bg-white p-2 text-[#002B49] shadow-xl"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMenuSimuladorAbierto(null);
                                    abrirCuestionario(sim);
                                  }}
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#F4F7FA]"
                                >
                                  <FileText size={16} /> Ver cuestionario
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => abrirConfiguracionPractica(sim)}
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#F4F7FA]"
                                >
                                  <Settings2 size={16} /> Configurar práctica
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => void copiarEnlace(sim)}
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[#F4F7FA]"
                                >
                                  <Link2 size={16} /> Copiar enlace
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <h3 className="text-lg font-black leading-tight uppercase">{limpiarNombreSimulador(sim.titulo)}</h3>
                      <p className="text-xs font-mono text-zinc-600 mt-1.5 flex items-center gap-3">
                        <span>{sim.fechaCreacion ? `Creado: ${formatearFechaDaypo(sim.fechaCreacion)}` : sim.subtitulo}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#3B6988]">
                          <Eye size={12} /> {totalVistas.toLocaleString('es-EC')}
                        </span>
                      </p>
                    </div>

                    <div className={`flex flex-wrap items-center gap-1.5 mt-4 pt-3 border-t-2 border-zinc-900 ${vistaCatalogo === 'lista' ? 'md:mt-0 md:border-t-0 md:pt-0 md:shrink-0' : ''}`}>
                      <button
                        onClick={() => setSimuladorParaElegir(sim)}
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-zinc-900 bg-white text-xs font-bold hover:bg-zinc-100 shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        <BookOpen size={13} /> Practicar / Ver
                      </button>
                      <button
                        onClick={() => iniciarSimulador(sim, true)}
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-zinc-900 bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 shadow-[2px_2px_0px_rgba(0,0,0,0.4)] cursor-pointer"
                      >
                        <Play size={13} /> Modo Examen
                      </button>
                      <button
                        onClick={() => void copiarEnlace(sim)}
                        title="Compartir simulador"
                        className="flex items-center justify-center p-1.5 rounded-lg border-2 border-zinc-900 bg-white hover:bg-zinc-100 shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        <Share2 size={14} />
                      </button>
                      {modoAdminActivo && (
                        <button
                          type="button"
                          onClick={() => descargarArchivoJson(`${sim.id}.json`, sim)}
                          title="Descargar banco con respuestas (Admin)"
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border-2 border-emerald-700 bg-emerald-50 text-emerald-900 text-xs font-mono font-bold hover:bg-emerald-100 cursor-pointer"
                        >
                          Descargar Banco JSON ({sim.preguntas.length} preg.)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {simuladoresFiltrados.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#8AA7BB] bg-white p-8 text-center">
                <Search size={24} className="mx-auto text-[#3B6988]" />
                <p className="mt-3 font-bold">No encontramos simuladores con esa búsqueda.</p>
                <button
                  onClick={() => { setFiltroCategoria('TODOS'); setFiltroSemestre('TODOS'); setBusqueda(''); }}
                  className="mt-3 rounded-xl bg-[#002B49] px-4 py-2 text-xs font-bold text-white hover:bg-[#073759]"
                >
                  Ver todos los simuladores
                </button>
              </div>
            )}
          </div>
        )}

        {vista === 'proyectos' && (
          <section className="space-y-5">
            <header className="rounded-3xl border border-[#1E5378] bg-[#002B49] p-6 text-white shadow-lg md:p-8">
              <span className="inline-flex rounded-full border border-[#1E5378] bg-[#073759] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[#DCEAF5]">
                // Portafolio de ingeniería
              </span>
              <div className="mt-4">
                <div className="group relative inline-flex flex-col items-start overflow-hidden rounded-2xl border border-[#3B6988] bg-[#073759] px-4 py-2.5 shadow-md transition-all duration-300 hover:border-[#FF6B00] hover:bg-[#0B4670]">
                  <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
                    Proyectos y <span className="text-[#FF6B00]">recursos</span>
                  </h1>
                  <span className="mt-1.5 h-0.5 w-10 rounded-full bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                </div>
              </div>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#D0E0EC]">
                Recursos académicos y proyectos organizados para encontrar y abrir cada material fácilmente.
              </p>
            </header>

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black tracking-tight uppercase font-mono">
                PROYECTOS DISPONIBLES ({PROYECTOS_CATALOGO.length})
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {PROYECTOS_CATALOGO.map((proyecto) => (
                <article
                  key={proyecto.id}
                  className={`flex min-h-64 flex-col justify-between rounded-3xl border border-[#D8E2EB] border-t-4 ${proyecto.bordeColor} bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}
                >
                  <div>
                    <span className={`inline-flex rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase ${proyecto.etiquetaClase}`}>
                      {proyecto.etiqueta}
                    </span>
                    <h2 className="mt-4 text-2xl font-black uppercase tracking-tight text-[#002B49]">
                      {proyecto.titulo}{' '}
                      {proyecto.destacado && <span className="text-[#FF6B00]">{proyecto.destacado}</span>}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#3B6988]">
                      {proyecto.descripcion}
                    </p>
                  </div>
                  {proyecto.vistaInterna ? (
                    <button
                      type="button"
                      onClick={() => setVista(proyecto.vistaInterna)}
                      className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#002B49] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#073759] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] cursor-pointer"
                    >
                      {proyecto.textoBoton} <ArrowRight size={16} />
                    </button>
                  ) : (
                    <a
                      href={proyecto.urlExterna}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#002B49] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#073759] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                    >
                      {proyecto.textoBoton} <ExternalLink size={16} />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {vista === 'daypo' && (
          <section className="space-y-5">
            <header className="rounded-3xl border border-[#1E5378] bg-[#002B49] p-6 text-white shadow-lg md:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setVista('proyectos')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#1E5378] bg-[#073759] px-4 py-2 text-xs font-bold text-white transition hover:border-[#FF6B00]"
                >
                  <ArrowLeft size={14} /> Volver a Proyectos
                </button>
                <button
                  type="button"
                  onClick={() => void sincronizarEnlacesDaypo()}
                  disabled={sincronizandoDaypo}
                  className="inline-flex items-center gap-2 rounded-full border border-[#FF6B00] bg-[#073759] px-4 py-2 font-mono text-xs font-bold text-white transition hover:bg-[#FF6B00] hover:text-[#002B49] disabled:opacity-60 cursor-pointer"
                >
                  <RotateCcw size={13} className={sincronizandoDaypo ? 'animate-spin' : ''} />
                  {sincronizandoDaypo ? 'Sincronizando...' : 'Sincronizar Daypo'}
                </button>
              </div>
              <span className="inline-flex rounded-full border border-[#1E5378] bg-[#073759] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[#DCEAF5]">
                // Directorio académico externo
              </span>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setBusquedaDaypo('');
                    setFiltroGrupoDaypo('TODOS');
                  }}
                  className="group relative inline-flex flex-col items-start overflow-hidden rounded-2xl border border-[#3B6988] bg-[#073759] px-4 py-2.5 text-left shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#0B4670] cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white transition-colors duration-300 group-hover:text-[#DCEAF5]">
                      Daypo COFE
                    </h1>
                    <span className="rounded-full bg-[#FF6B00] px-2.5 py-0.5 font-mono text-xs font-black text-[#002B49] transition-colors duration-300 group-hover:bg-white">
                      {enlacesDaypo.length}
                    </span>
                  </div>
                  <span className="mt-1.5 h-0.5 w-10 rounded-full bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                </button>
              </div>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#D0E0EC]">
                Consulta la información de cada test, valora la práctica y abre el cuestionario en Daypo.
              </p>
              <p className="mt-3 max-w-2xl text-xs leading-relaxed text-[#D0E0EC]">
                Las valoraciones son compartidas. Se usa un identificador aleatorio de este navegador, sin nombre ni cuenta, para que puedas cambiar tu voto.
              </p>
            </header>

            <section className="space-y-5 rounded-3xl border border-[#D8E2EB] bg-[#F4F7FA] p-4 md:p-6">
            {errorCalificacionesDaypo && (
              <p role="alert" className="rounded-xl border-2 border-amber-500 bg-amber-50 p-3 text-sm font-semibold text-amber-950">
                {errorCalificacionesDaypo}
              </p>
            )}
            <div className="grid gap-3 rounded-2xl border border-[#D8E2EB] bg-white p-4 shadow-sm md:grid-cols-[1fr_auto]">
              <label className="relative block">
                <span className="sr-only">Buscar tests de Daypo</span>
                <Search className="absolute left-3 top-2.5 text-zinc-500" size={17} />
                <input
                  type="search"
                  placeholder="Buscar por materia, semestre o categoría..."
                  value={busquedaDaypo}
                  onChange={(event) => setBusquedaDaypo(event.target.value)}
                  className="w-full rounded-xl border-2 border-zinc-900 bg-[#f6f6f4] py-2 pl-9 pr-4 text-xs font-mono font-bold text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-[#fafaf8] px-3 py-2">
                <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-zinc-500">Grupo:</span>
                <select
                  value={filtroGrupoDaypo}
                  onChange={(event) => setFiltroGrupoDaypo(event.target.value)}
                  className="min-w-0 bg-transparent text-xs font-bold font-mono text-zinc-900 focus:outline-none"
                >
                  <option value="TODOS">Todos</option>
                  {gruposDaypo.map((grupo) => <option key={grupo} value={grupo}>{grupo}</option>)}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between gap-3">
              <h2 className="font-mono text-sm font-black uppercase tracking-tight">
                Tests disponibles ({enlacesDaypoFiltrados.length})
              </h2>
              {(busquedaDaypo || filtroGrupoDaypo !== 'TODOS') && (
                <button
                  type="button"
                  onClick={() => {
                    setBusquedaDaypo('');
                    setFiltroGrupoDaypo('TODOS');
                  }}
                  className="text-xs font-mono font-bold text-[#3B6988] underline hover:text-[#002B49]"
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            {enlacesDaypoFiltrados.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {enlacesDaypoFiltrados.map((enlace) => {
                  const calificacion = calificacionesDaypo[enlace.id] ?? {
                    promedio: 0,
                    cantidad: 0,
                    miCalificacion: null
                  };
                  const estrellasActivas = calificacionHoverDaypo.id === enlace.id
                    ? calificacionHoverDaypo.valor
                    : calificacion.miCalificacion ?? 0;

                  return (
                    <article
                      key={enlace.id}
                      className="flex flex-col rounded-2xl border border-[#D8E2EB] border-t-4 border-t-[#FF6B00] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#EAF2F8] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#002B49]">
                          {enlace.categoria}
                        </span>
                        <span className="rounded-full bg-[#FFF1E6] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#7A3500]">
                          {enlace.grupo}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-black uppercase leading-snug text-[#002B49]">
                        {enlace.materia}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-600">{enlace.descripcion}</p>

                      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F4F7FA] p-3 text-xs">
                        <div>
                          <dt className="font-bold uppercase tracking-wide text-zinc-500">Creado</dt>
                          <dd className="mt-1 flex items-center gap-1.5 font-semibold text-[#002B49]">
                            <CalendarDays size={14} /> {formatearFechaDaypo(enlace.fechaCreacion)}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold uppercase tracking-wide text-zinc-500">Preguntas</dt>
                          <dd className="mt-1 flex items-center gap-1.5 font-semibold text-[#002B49]">
                            <ClipboardList size={14} /> {enlace.preguntas}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-bold uppercase tracking-wide text-zinc-500">Categoría Daypo</dt>
                          <dd className="mt-1 font-semibold text-[#002B49]">{enlace.categoriaDaypo}</dd>
                        </div>
                        <div>
                          <dt className="font-bold uppercase tracking-wide text-zinc-500">Autor</dt>
                          <dd className="mt-1 font-semibold text-[#002B49]">{enlace.autor}</dd>
                        </div>
                      </dl>

                      <div className="mt-4 rounded-xl border border-[#D8E2EB] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#002B49]">Valoración de la comunidad</span>
                          <span className="flex items-center gap-1 text-xs font-semibold text-zinc-600">
                            <span className="flex" aria-hidden="true">
                              {[1, 2, 3, 4, 5].map((estrella) => (
                                <Star
                                  key={estrella}
                                  size={14}
                                  className={estrella <= Math.round(calificacion.promedio)
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-zinc-300'}
                                />
                              ))}
                            </span>
                            {calificacion.cantidad > 0
                              ? `${calificacion.promedio.toFixed(1)} (${calificacion.cantidad})`
                              : 'Sin votos'}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-1" role="group" aria-label={`Tu valoración para ${enlace.materia}`}>
                          {[1, 2, 3, 4, 5].map((valor) => (
                            <button
                              key={valor}
                              type="button"
                              aria-label={`Calificar ${enlace.materia} con ${valor} ${valor === 1 ? 'estrella' : 'estrellas'}`}
                              aria-pressed={calificacion.miCalificacion === valor}
                              disabled={!idVotanteDaypo || calificandoDaypoId !== null}
                              onMouseEnter={() => setCalificacionHoverDaypo({ id: enlace.id, valor })}
                              onMouseLeave={() => setCalificacionHoverDaypo({ id: '', valor: 0 })}
                              onFocus={() => setCalificacionHoverDaypo({ id: enlace.id, valor })}
                              onBlur={() => setCalificacionHoverDaypo({ id: '', valor: 0 })}
                              onClick={() => void calificarTestDaypo(enlace.id, valor)}
                              className="rounded p-1 text-amber-500 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FF6B00]"
                            >
                              <Star
                                size={20}
                                className={valor <= estrellasActivas ? 'fill-amber-400 text-amber-500' : 'text-zinc-300'}
                              />
                            </button>
                          ))}
                          <span className="ml-1 text-[11px] text-zinc-500">
                            {calificacion.miCalificacion
                              ? `Tu voto: ${calificacion.miCalificacion}/5 · puedes cambiarlo`
                              : 'Califica este test'}
                          </span>
                        </div>
                      </div>

                      <a
                        href={enlace.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#002B49] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#073759] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]"
                      >
                        Abrir en Daypo <ExternalLink size={14} />
                      </a>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#8AA7BB] bg-white p-8 text-center">
                <Search size={24} className="mx-auto text-[#3B6988]" />
                <p className="mt-3 font-bold text-[#002B49]">No encontramos tests con esos filtros.</p>
                <button
                  type="button"
                  onClick={() => {
                    setBusquedaDaypo('');
                    setFiltroGrupoDaypo('TODOS');
                  }}
                  className="mt-3 rounded-xl bg-[#002B49] px-4 py-2 text-xs font-bold text-white hover:bg-[#073759]"
                >
                  Ver los 66 tests
                </button>
              </div>
            )}
            </section>
          </section>
        )}

        {/* VISTA: DASHBOARD */}
        {vista === 'dashboard' && (
          <div className="space-y-6 text-zinc-900">
            <div className="bg-[#002B49] text-white border border-[#1E5378] rounded-3xl p-5 md:p-6 shadow-md">
              <p className="text-[11px] font-mono text-[#9FC6DA] uppercase font-bold tracking-wider">FELIXCOQUE.DEV • INFORME DE RENDIMIENTO</p>
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCargandoEstadisticas(true);
                    setIntentoCargarEstadisticas((intento) => intento + 1);
                  }}
                  title="Actualizar métricas globales"
                  className="group relative inline-flex flex-col items-start overflow-hidden rounded-2xl border border-[#3B6988] bg-[#073759] px-4 py-2 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#0B4670] cursor-pointer"
                >
                  <h1 className="text-lg sm:text-xl font-black tracking-tight uppercase text-white transition-colors duration-300 group-hover:text-[#DCEAF5]">
                    EL PULSO DE TU <span className="text-[#FF6B00] transition-colors duration-300 group-hover:text-white">PRÁCTICA</span>
                  </h1>
                  <span className="mt-1.5 h-0.5 w-10 rounded-full bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                </button>
              </div>
              <p className="text-xs md:text-sm text-[#D0E0EC] mt-3">
                Métricas globales de quienes finalizan simuladores en esta web. Abrir o completar un test en Daypo externo no se registra aquí.
              </p>
            </div>
            {errorEstadisticas && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-amber-500 bg-amber-50 p-3 text-sm font-semibold text-amber-950">
                <span>{errorEstadisticas}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCargandoEstadisticas(true);
                    setIntentoCargarEstadisticas((intento) => intento + 1);
                  }}
                  className="rounded-lg border border-amber-700 px-3 py-1.5 text-xs font-bold hover:bg-amber-100"
                >
                  Reintentar
                </button>
              </div>
            )}
            {cargandoEstadisticas && (
              <p role="status" className="text-sm font-semibold text-zinc-600">Cargando estadísticas globales...</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border-4 border-zinc-900 rounded-2xl p-5 shadow-[4px_4px_0px_#18181b]">
                <p className="text-xs font-mono text-zinc-500 uppercase font-bold">• SIMULADORES COMPLETADOS • TODOS</p>
                <p className="text-4xl font-black mt-2">{estadisticasCargadas ? stats.completados : '—'}</p>
              </div>
              <div className="bg-white border-4 border-zinc-900 rounded-2xl p-5 shadow-[4px_4px_0px_#18181b]">
                <p className="text-xs font-mono text-zinc-500 uppercase font-bold">• PREGUNTAS EVALUADAS • TODOS</p>
                <p className="text-4xl font-black mt-2">{estadisticasCargadas ? stats.evaluadas : '—'}</p>
              </div>
              <div className="bg-white border-4 border-zinc-900 rounded-2xl p-5 shadow-[4px_4px_0px_#18181b]">
                <p className="text-xs font-mono text-zinc-500 uppercase font-bold">• PUNTUACIÓN GLOBAL</p>
                <p className="text-4xl font-black mt-2">{estadisticasCargadas ? `${porcentajeGlobal}%` : '—'}</p>
                <div className="w-full bg-zinc-200 h-2.5 rounded-full mt-2.5 border border-zinc-900 overflow-hidden">
                  <div className="bg-emerald-500 h-full" style={{ width: `${porcentajeGlobal}%` }}></div>
                </div>
              </div>
            </div>

            {/* LISTADO GENERAL DE SIMULADORES Y VALORACIONES TIPO DAYPO */}
            <section className="bg-white border border-[#D8E2EB] rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#D8E2EB] pb-4">
                <div>
                  <p className="text-[11px] font-mono text-[#3B6988] uppercase font-bold tracking-wider">CATÁLOGO Y VALORACIÓN COMUNITARIA</p>
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBusquedaDashboard('');
                        setOrdenDashboard('semestre');
                      }}
                      title="Restablecer orden y filtro"
                      className="group relative inline-flex flex-col items-start overflow-hidden rounded-xl border border-[#3B6988] bg-[#002B49] px-3.5 py-2 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#073759] cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm sm:text-base font-black tracking-tight uppercase text-white transition-colors duration-300 group-hover:text-[#DCEAF5]">
                          SIMULADORES REGISTRADOS
                        </h2>
                        <span className="rounded-full bg-[#FF6B00] px-2 py-0.5 font-mono text-xs font-black text-[#002B49] transition-colors duration-300 group-hover:bg-white">
                          {simuladores.length}
                        </span>
                      </div>
                      <span className="mt-1.5 h-0.5 w-8 rounded-full bg-[#FF6B00] transition-all duration-300 group-hover:w-full" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 text-zinc-500" size={14} />
                    <input
                      type="text"
                      placeholder="Filtrar simulador..."
                      value={busquedaDashboard}
                      onChange={(e) => setBusquedaDashboard(e.target.value)}
                      className="rounded-lg border-2 border-zinc-900 bg-[#F4F7FA] pl-8 pr-2.5 py-1 text-xs font-mono font-bold focus:outline-none"
                    />
                  </div>
                  <select
                    value={ordenDashboard}
                    onChange={(e) => setOrdenDashboard(e.target.value)}
                    aria-label="Ordenar tabla de simuladores"
                    className="rounded-lg border-2 border-zinc-900 bg-[#F4F7FA] px-2.5 py-1 text-xs font-mono font-bold focus:outline-none cursor-pointer"
                  >
                    <option value="semestre">Orden: Semestre (10.º → 1.º)</option>
                    <option value="vistas">Orden: Más vistos 👁️</option>
                    <option value="valoracion">Orden: Mejor valoración ⭐</option>
                    <option value="preguntas">Orden: Más preguntas</option>
                    <option value="nombre">Orden: Nombre (A–Z)</option>
                  </select>
                </div>
              </div>

              {(() => {
                const consultaDash = busquedaDashboard.trim().toLowerCase();
                const listaDashboard = simuladores
                  .filter((sim) =>
                    !consultaDash
                    || limpiarNombreSimulador(sim.titulo).toLowerCase().includes(consultaDash)
                    || formatearSubgrupo(obtenerSubgrupo(sim)).toLowerCase().includes(consultaDash)
                    || String(sim.categoria || '').toLowerCase().includes(consultaDash)
                  )
                  .slice()
                  .sort((a, b) => {
                    if (ordenDashboard === 'vistas') {
                      return obtenerVisitasSimulador(b) - obtenerVisitasSimulador(a);
                    } else if (ordenDashboard === 'valoracion') {
                      const valA = calificacionesSimuladores[a.id]?.promedio ?? 0;
                      const valB = calificacionesSimuladores[b.id]?.promedio ?? 0;
                      if (valB !== valA) return valB - valA;
                      const cantA = calificacionesSimuladores[a.id]?.cantidad ?? 0;
                      const cantB = calificacionesSimuladores[b.id]?.cantidad ?? 0;
                      if (cantB !== cantA) return cantB - cantA;
                    } else if (ordenDashboard === 'preguntas') {
                      return b.preguntas.length - a.preguntas.length;
                    } else if (ordenDashboard === 'nombre') {
                      return limpiarNombreSimulador(a.titulo).localeCompare(limpiarNombreSimulador(b.titulo), 'es');
                    }
                    const diffSemestre = compararPorSemestreDescendente(a, b);
                    if (diffSemestre !== 0) return diffSemestre;
                    return limpiarNombreSimulador(a.titulo).localeCompare(limpiarNombreSimulador(b.titulo), 'es');
                  });

                return (
                  <div className="overflow-x-auto rounded-xl border-2 border-zinc-900">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#002B49] text-white font-mono uppercase text-[11px]">
                          <th className="py-3 px-4">{listaDashboard.length} Simuladores</th>
                          <th className="py-3 px-3">Semestre / Área</th>
                          <th className="py-3 px-3 text-center">Val.</th>
                          <th className="py-3 px-3 text-center">Preg.</th>
                          <th className="py-3 px-3 text-center">Visitas</th>
                          <th className="py-3 px-4 text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {listaDashboard.map((sim, idx) => {
                          const val = calificacionesSimuladores[sim.id];
                          const tieneVotos = val && val.cantidad > 0;
                          const totalVistas = obtenerVisitasSimulador(sim);
                          const nombreSubgrupo = formatearSubgrupo(obtenerSubgrupo(sim)) || 'General';
                          return (
                            <tr
                              key={sim.id}
                              className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]'} hover:bg-[#FFF7F0] transition`}
                            >
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() => setSimuladorParaElegir(sim)}
                                  className="text-left font-black text-[#002B49] hover:text-[#FF6B00] hover:underline uppercase cursor-pointer"
                                >
                                  {limpiarNombreSimulador(sim.titulo)}
                                </button>
                                <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                                  {sim.fechaCreacion ? `Creado: ${formatearFechaDaypo(sim.fechaCreacion)}` : sim.subtitulo}
                                </p>
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-zinc-700">
                                {sim.categoria} • {nombreSubgrupo}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap text-center font-mono font-bold">
                                {tieneVotos ? (
                                  <span
                                    title={`${val.promedio.toFixed(1)} / 5 (${val.cantidad} ${val.cantidad === 1 ? 'voto' : 'votos'})`}
                                    className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-400 px-2.5 py-0.5 text-amber-950"
                                  >
                                    {val.promedio.toFixed(1)}
                                    <Star size={13} className="fill-amber-400 text-amber-500" />
                                    <span className="text-[10px] text-zinc-600">({val.cantidad})</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-zinc-400" title="Sin votos todavía">
                                    — <Star size={13} className="text-zinc-300" />
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap text-center font-mono font-black text-[#002B49]">
                                {sim.preguntas.length}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap text-center font-mono font-bold text-[#3B6988]">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2F8] px-2.5 py-0.5 text-[#002B49]">
                                  <Eye size={13} className="text-[#FF6B00]" />
                                  {totalVistas.toLocaleString('es-EC')}
                                </span>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap text-right">
                                <button
                                  type="button"
                                  onClick={() => setSimuladorParaElegir(sim)}
                                  className="rounded-lg bg-[#002B49] px-3.5 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-[#FF6B00] hover:text-[#002B49] transition cursor-pointer"
                                >
                                  Practicar
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {listaDashboard.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-6 text-center font-mono text-zinc-500">
                              No hay simuladores que coincidan con "{busquedaDashboard}".
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </section>
          </div>
        )}

        {vista === 'cuestionario' && simActivo && pregActual && (
          <section className="mx-auto max-w-4xl rounded-3xl border border-[#D8E2EB] bg-white p-4 shadow-sm md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E2EB] pb-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FA] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#3B6988]">
                  <FileText size={12} /> Cuestionario con respuestas
                </span>
                <h1 className="mt-1.5 text-lg font-black uppercase md:text-xl">{limpiarNombreSimulador(simActivo.titulo)}</h1>
                <p className="text-[11px] text-zinc-500">{simActivo.categoria} • {formatearSubgrupo(obtenerSubgrupo(simActivo))}</p>
              </div>
              <button
                onClick={() => setVista('simuladores')}
                className="rounded-xl border border-[#D8E2EB] px-3 py-1.5 text-xs font-bold hover:bg-[#F4F7FA]"
              >
                Volver al catálogo
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between font-mono text-[11px] font-bold text-zinc-500">
              <span>Pregunta {indicePregunta + 1} de {simActivo.preguntas.length}</span>
              <span>{Math.round(((indicePregunta + 1) / simActivo.preguntas.length) * 100)}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E8EEF3]">
              <div
                className="h-full rounded-full bg-[#FF6B00] transition-all"
                style={{ width: `${((indicePregunta + 1) / simActivo.preguntas.length) * 100}%` }}
              />
            </div>

            <div className="mt-3">
              {esActualMultiple && (
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-orange-50 px-2 py-0.5 font-mono text-[11px] font-bold text-[#9A3F00]">
                  <CheckSquare size={13} /> Selección múltiple ({respuestasCorrectasActuales.length} respuestas)
                </span>
              )}
              <p className="text-sm font-bold leading-snug md:text-base text-zinc-900">{pregActual.pregunta}</p>
              {pregActual.imagen && (
                <div className="mt-2.5 flex justify-center rounded-xl bg-[#F4F7FA] p-2">
                  <img src={pregActual.imagen} alt="Imagen de la pregunta" className="max-h-36 md:max-h-40 rounded-lg object-contain" />
                </div>
              )}
              <p className="mb-2 mt-3 font-mono text-[11px] font-bold uppercase tracking-wide text-[#3B6988]">
                {pregActual.tipo === 'relacionar' ? 'Relaciones correctas' : 'Respuestas correctas'}
              </p>

              {pregActual.tipo === 'relacionar' && pregActual.relacion ? (
                <div className="divide-y divide-emerald-200 rounded-xl border border-emerald-500 overflow-hidden bg-white">
                  {pregActual.relacion.izquierda.map((textoIzq, idxIzq) => {
                    const idxDerCorrecto = Number(pregActual.relacion.pares[idxIzq]);
                    const textoDer = pregActual.relacion.derecha[idxDerCorrecto] ?? 'Sin relación definida';
                    return (
                      <div
                        key={idxIzq}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-emerald-50/60 px-3.5 py-2 text-xs md:text-sm"
                      >
                        <span className="font-medium text-zinc-900 flex-1 leading-snug">{textoIzq}</span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-2.5 py-1 font-mono text-xs font-bold text-emerald-900 shrink-0">
                          <ArrowRight size={13} className="text-emerald-600" />
                          {textoDer}
                          <CheckCircle2 size={14} className="text-emerald-600 ml-0.5" />
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="divide-y divide-[#D8E2EB] rounded-xl border border-[#D8E2EB] overflow-hidden bg-white">
                  {pregActual.opciones.map((opcion, idx) => {
                    const esCorrecta = respuestasCorrectasActuales.includes(idx);
                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs md:text-sm leading-snug ${
                          esCorrecta
                            ? 'bg-emerald-50 text-emerald-950 font-semibold'
                            : 'bg-white text-zinc-700'
                        }`}
                      >
                        <span className={`font-mono font-black text-xs shrink-0 w-5 text-center ${
                          esCorrecta ? 'text-emerald-700' : 'text-zinc-500'
                        }`}>
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="flex-1">{opcion}</span>
                        {esCorrecta && <CheckCircle2 size={16} className="shrink-0 text-emerald-700" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sticky bottom-0 z-10 mt-4 flex items-center justify-between border-t border-[#D8E2EB] bg-white pt-3 pb-1">
              <button
                disabled={indicePregunta === 0}
                onClick={() => setIndicePregunta((actual) => actual - 1)}
                className="rounded-xl border border-[#D8E2EB] px-4 py-2 text-xs font-bold hover:bg-[#F4F7FA] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              {indicePregunta < simActivo.preguntas.length - 1 ? (
                <button
                  onClick={() => setIndicePregunta((actual) => actual + 1)}
                  className="flex items-center gap-1 rounded-xl bg-[#002B49] px-5 py-2 text-xs font-bold text-white hover:bg-[#073759]"
                >
                  Siguiente <ChevronRight size={15} />
                </button>
              ) : (
                <button
                  onClick={() => setVista('simuladores')}
                  className="rounded-xl bg-[#FF6B00] px-5 py-2 text-xs font-bold text-[#002B49] hover:bg-[#E55F00]"
                >
                  Finalizar consulta
                </button>
              )}
            </div>
          </section>
        )}

        {/* VISTA: SOBRE MÍ */}
        {vista === 'sobre-mi' && (
          <article className="overflow-hidden rounded-[2rem] border-2 border-[#002B49] bg-[#F4F7FA] text-[#002B49] shadow-[6px_6px_0px_#002B49]">
            <header className="bg-[#002B49] px-5 pt-6 text-white sm:px-8 md:px-10 md:pt-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5293B8] pb-3 font-mono text-[10px] font-bold uppercase tracking-wider text-[#DCEAF5]">
                <span>COFE · PERFIL PROFESIONAL</span>
                <span>ECUADOR · 2026</span>
                <span>PORTAFOLIO</span>
              </div>
              <div className="flex justify-center py-4">
                <h1 className="inline-block max-w-full border-2 border-white bg-white px-4 py-2 text-center text-[clamp(1.75rem,4.5vw,4.5rem)] font-black uppercase leading-[0.95] tracking-[-0.05em] text-[#002B49] transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:bg-[#FF6B00] hover:shadow-[5px_5px_0px_#FF6B00] sm:px-7">
                  FÉLIX COQUE
                </h1>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#5293B8] py-3">
                <p className="text-sm font-bold md:text-base">Estudiante de Ingeniería en Tecnologías de la Información</p>
                <div className="flex flex-wrap gap-2 font-mono text-[10px] font-bold uppercase">
                  {['Backend', 'Datos', 'Automatización'].map((area) => (
                    <span key={area} className="rounded-full border border-[#8BB5D0] bg-[#073759] px-3 py-1 text-white transition hover:border-[#FF6B00] hover:bg-[#FF6B00] hover:text-[#002B49]">{area}</span>
                  ))}
                </div>
              </div>
            </header>

            <section className="grid gap-7 bg-[#EAF2F8] px-5 py-7 sm:px-8 md:grid-cols-[1fr_0.72fr] md:items-center md:px-10 md:py-9">
              <div className="rounded-2xl border border-[#B8CCD9] bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:shadow-lg sm:p-6">
                <span className="inline-flex rounded-full border border-[#3B6988] bg-[#DCEAF5] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#002B49]">// Sobre mí</span>
                <h2 className="mt-4 max-w-3xl text-3xl font-black uppercase leading-[0.98] tracking-tight text-[#002B49] sm:text-4xl lg:text-4xl">
                  Solo venciéndote, vencerás.
                </h2>
                <div className="mt-4 flex flex-wrap gap-2 font-mono text-[10px] font-bold uppercase">
                  {['Perito informático', 'Ciberseguridad'].map((especialidad) => (
                    <span key={especialidad} className="rounded-full border border-[#002B49] bg-[#002B49] px-3 py-2 text-white transition hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#FF6B00] hover:text-[#002B49]">{especialidad}</span>
                  ))}
                </div>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-[#21445C] md:text-base">
                  Soy estudiante de octavo semestre de Ingeniería en Tecnologías de la Información en la UNEMI. Integro mi experiencia y formación tecnológica para analizar retos, proteger la información y construir soluciones útiles. También soy creador del Sistema de simulación académica.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href="https://wa.me/593987755784?text=Hola%20Felix,%20vengo%20desde%20felixcoque.dev"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF6B00] px-5 py-3 text-sm font-bold text-[#002B49] transition hover:-translate-y-0.5 hover:bg-[#E55F00] hover:shadow-md"
                  >
                    Conversemos <ArrowRight size={15} />
                  </a>
                  <button
                    onClick={() => setVista('proyectos')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#3B6988] bg-[#EAF2F8] px-5 py-3 text-sm font-bold text-[#002B49] transition hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#002B49] hover:text-white hover:shadow-md"
                  >
                    Ver proyectos <ArrowRight size={15} />
                  </button>
                </div>
              </div>

              <aside className="overflow-hidden rounded-[1.5rem] border border-[#002B49] bg-[#DCEAF5] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:shadow-lg">
                <div className="flex min-h-52 items-center justify-center overflow-hidden border-b border-[#002B49] bg-[radial-gradient(circle_at_20%_20%,#fff_0,transparent_35%),linear-gradient(145deg,#dceaf5,#a8c7dc)] text-center">
                  {fotoPerfilVistaPrevia || fotoPerfilUrl ? (
                    <img
                      src={fotoPerfilVistaPrevia || fotoPerfilUrl}
                      alt="Fotografía de perfil de Félix Coque"
                      className="h-full min-h-52 w-full object-cover"
                    />
                  ) : (
                    <div className="px-6 py-7">
                      <span className="block text-6xl font-black tracking-tighter text-[#002B49]">FC</span>
                      <span className="mt-2 block font-mono text-[10px] font-bold uppercase tracking-wider text-[#3B6988]">Fotografía de perfil</span>
                    </div>
                  )}
                </div>
                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-black uppercase">Ficha</h3>
                    <button
                      type="button"
                      onClick={() => {
                        if (editorFotoPerfilAbierto) {
                          setFotoPerfilArchivo(null);
                          if (fotoPerfilVistaPreviaRef.current) URL.revokeObjectURL(fotoPerfilVistaPreviaRef.current);
                          fotoPerfilVistaPreviaRef.current = '';
                          setFotoPerfilVistaPrevia('');
                          setContrasenaFotoPerfil('');
                        }
                        setEditorFotoPerfilAbierto((abierto) => !abierto);
                        setErrorFotoPerfil('');
                        setMensajeFotoPerfil('');
                      }}
                      aria-expanded={editorFotoPerfilAbierto}
                      aria-controls="editor-foto-perfil"
                      disabled={subiendoFotoPerfil}
                      className="rounded-full border border-[#002B49] bg-white px-3 py-2 text-xs font-bold text-[#002B49] transition hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#FF6B00] disabled:cursor-wait disabled:opacity-60"
                    >
                      {editorFotoPerfilAbierto ? 'Cancelar' : 'Cambiar fotografía'}
                    </button>
                  </div>
                  {editorFotoPerfilAbierto && (
                    <form id="editor-foto-perfil" onSubmit={handleActualizarFotoPerfil} className="space-y-3 rounded-xl border border-[#5293B8] bg-[#F4F7FA] p-3">
                      <label className="block text-xs font-bold">
                        Selecciona una imagen JPG, PNG o WebP (máximo 4 MB)
                        <input
                          key={fotoPerfilArchivo ? 'foto-seleccionada' : 'foto-vacia'}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          required
                          disabled={subiendoFotoPerfil}
                          onChange={(event) => {
                            const archivo = event.target.files?.[0] ?? null;
                            if (archivo && archivo.size > 4 * 1024 * 1024) {
                              setFotoPerfilArchivo(null);
                              if (fotoPerfilVistaPreviaRef.current) URL.revokeObjectURL(fotoPerfilVistaPreviaRef.current);
                              fotoPerfilVistaPreviaRef.current = '';
                              setFotoPerfilVistaPrevia('');
                              setErrorFotoPerfil('La imagen debe pesar 4 MB o menos.');
                              return;
                            }
                            setFotoPerfilArchivo(archivo);
                            if (fotoPerfilVistaPreviaRef.current) URL.revokeObjectURL(fotoPerfilVistaPreviaRef.current);
                            fotoPerfilVistaPreviaRef.current = archivo ? URL.createObjectURL(archivo) : '';
                            setFotoPerfilVistaPrevia(fotoPerfilVistaPreviaRef.current);
                            setErrorFotoPerfil('');
                            setMensajeFotoPerfil('');
                          }}
                          className="mt-2 block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-[#002B49] file:px-3 file:py-2 file:font-bold file:text-white"
                        />
                      </label>
                      <label className="block text-xs font-bold">
                        Contraseña de administración
                        <input
                          type="password"
                          autoComplete="current-password"
                          required
                          disabled={subiendoFotoPerfil}
                          value={contrasenaFotoPerfil}
                          onChange={(event) => setContrasenaFotoPerfil(event.target.value)}
                          className="mt-2 w-full rounded-lg border border-[#9BB5C7] px-3 py-2 text-sm font-normal focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={subiendoFotoPerfil}
                        className="w-full rounded-full bg-[#002B49] px-4 py-2 text-xs font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#073759] hover:shadow-md disabled:cursor-wait disabled:opacity-60"
                      >
                        {subiendoFotoPerfil ? 'Actualizando…' : 'Guardar y publicar foto'}
                      </button>
                    </form>
                  )}
                  {errorFotoPerfil && <p role="alert" className="text-xs font-bold text-red-700">{errorFotoPerfil}</p>}
                  {editorFotoPerfilAbierto && errorCargaFotoPerfil && (
                    <p role="alert" className="text-xs font-bold text-red-700">{errorCargaFotoPerfil}</p>
                  )}
                  {mensajeFotoPerfil && <p role="status" className="text-xs font-bold text-emerald-800">{mensajeFotoPerfil}</p>}
                  <div className="rounded-lg border-t border-[#9BB5C7] px-2 pt-3 transition hover:bg-white hover:shadow-sm">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#3B6988]">Formación</p>
                    <p className="mt-1 text-sm font-bold">Ing. en Tecnologías de la Información</p>
                  </div>
                  <div className="rounded-lg border-t border-[#9BB5C7] px-2 pt-3 transition hover:bg-white hover:shadow-sm">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#3B6988]">Semestre</p>
                    <p className="mt-1 text-sm font-bold">8.º · En curso</p>
                  </div>
                  <div className="rounded-lg border-t border-[#9BB5C7] px-2 pt-3 transition hover:bg-white hover:shadow-sm">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#3B6988]">Enfoque</p>
                    <p className="mt-1 text-sm font-bold">Backend y datos</p>
                  </div>
                  <div className="rounded-lg border-t border-[#9BB5C7] px-2 pt-3 transition hover:bg-white hover:shadow-sm">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#3B6988]">Ubicación</p>
                    <p className="mt-1 text-sm font-bold">Ecuador</p>
                  </div>
                </div>
              </aside>
            </section>

            <section className="border-t border-[#9BB5C7] bg-white px-5 py-7 sm:px-8 md:px-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="rounded-full border border-[#FF6B00] bg-[#002B49] px-3 py-1 font-mono text-xs font-black text-white">01</span>
                <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Formación actual</h2>
              </div>
              <div className="grid gap-6 md:grid-cols-2 md:items-center">
                <div className="rounded-2xl border border-[#B8CCD9] bg-[#EAF2F8] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:shadow-lg">
                  <h3 className="text-2xl font-black uppercase leading-none">Ingeniería en Tecnologías de la Información</h3>
                  <div className="mt-3 flex items-center justify-between gap-3 text-sm font-bold">
                    <span>Universidad Estatal de Milagro · UNEMI</span>
                    <span className="shrink-0 rounded-full border border-[#3B6988] bg-white px-3 py-1 text-xs text-[#002B49]">En curso</span>
                  </div>
                  <p className="mt-2 text-sm text-[#3B6988]">Octavo semestre</p>
                </div>
                <blockquote className="rounded-2xl border-l-4 border-[#FF6B00] bg-[#F4F7FA] p-5 text-2xl font-black uppercase leading-tight text-[#002B49] transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                  <span className="text-[#FF6B00]">Liderar</span>, innovar e investigar para transformar ideas en soluciones.
                  <div className="mt-4 flex flex-wrap gap-2 text-xs normal-case">
                    {['Liderar', 'Innovar', 'Investigar'].map((valor) => (
                      <span key={valor} className="rounded-full border border-[#3B6988] bg-white px-3 py-2 font-bold text-[#002B49] transition hover:border-[#FF6B00] hover:bg-[#002B49] hover:text-white">{valor}</span>
                    ))}
                  </div>
                </blockquote>
              </div>
            </section>

            <section className="border-t border-[#9BB5C7] bg-[#EAF2F8] px-5 py-7 sm:px-8 md:px-10">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-[#FF6B00] bg-[#002B49] px-3 py-1 font-mono text-xs font-black text-white">02</span>
                  <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Áreas de interés</h2>
                </div>
                <p className="max-w-xs text-sm text-[#3B6988] md:text-right">Temas en los que me enfoco y quiero seguir creciendo.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Backend', 'Desarrollo de APIs, lógica de servidor y aplicaciones escalables.'],
                  ['Datos', 'Modelado, consultas, procesamiento y análisis de información.'],
                  ['Automatización', 'Scripts y herramientas para optimizar tareas y procesos.'],
                  ['Inteligencia artificial', 'Exploración de aplicaciones y herramientas para nuevos proyectos.']
                ].map(([area, descripcion], indice) => (
                  <div key={area} className="rounded-2xl border border-[#B8CCD9] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:bg-[#FFF7F0] hover:shadow-lg">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B6988] bg-[#DCEAF5] font-mono text-xs font-black text-[#002B49]">
                      0{indice + 1}
                    </span>
                    <h3 className="mt-3 font-black uppercase text-[#002B49]">{area}</h3>
                    <p className="mt-1 text-sm leading-6 text-[#3B6988]">{descripcion}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="border-t border-[#9BB5C7] bg-white px-5 py-7 sm:px-8 md:px-10">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-[#FF6B00] bg-[#002B49] px-3 py-1 font-mono text-xs font-black text-white">03</span>
                  <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Competencias y herramientas técnicas</h2>
                </div>
                <p className="max-w-xs text-sm text-[#3B6988] md:text-right">Tecnologías y herramientas de mi entorno de aprendizaje.</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {['Python', 'Django', 'PostgreSQL', 'SQL', 'JavaScript', 'HTML / CSS', 'Git / GitHub', 'Linux', 'n8n', 'Google Analytics', 'Visual Studio Code (VS Code)'].map((tecnologia) => (
                  <li key={tecnologia} className="group flex items-center gap-3 rounded-xl border border-[#B8CCD9] bg-[#EAF2F8] px-4 py-4 font-bold text-[#002B49] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:bg-[#002B49] hover:text-white hover:shadow-lg">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DCEAF5] font-mono text-[10px] font-black text-[#002B49] transition group-hover:bg-[#FF6B00]">
                      {tecnologia.split(/[\s/]+/).map((parte) => parte[0]).join('').slice(0, 2)}
                    </span>
                    {tecnologia}
                  </li>
                ))}
              </ul>
            </section>

            <section className="border-t border-[#9BB5C7] bg-[#EAF2F8] px-5 py-7 sm:px-8 md:px-10">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-[#FF6B00] bg-[#002B49] px-3 py-1 font-mono text-xs font-black text-white">04</span>
                  <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Formación complementaria</h2>
                </div>
                <p className="max-w-xs text-sm text-[#3B6988] md:text-right">Cursos, seminarios y certificaciones completadas.</p>
              </div>
              <ol className="grid gap-3 md:grid-cols-2">
                {[
                  ['Webinar: calidad de la educación en línea y satisfacción estudiantil', 'UNEMI · 8 de julio de 2026'],
                  ['X Congreso Latinoamericano de Ingeniería Mecánica (COLIM 2026)', 'Asistente · 25–27 de febrero de 2026'],
                  ['Módulos de inglés I–V', 'UNEMI · 500 horas · 2025'],
                  ['Herramientas informáticas: Windows, Word, Internet, Excel y PowerPoint', 'UNEMI · 2025'],
                  ['Incidentes de seguridad y análisis de amenazas', 'Seminario · 24 horas académicas · 2025'],
                  ['Manejo de herramientas digitales', 'UNEMI · Seminario de 24 horas académicas · 2025'],
                  ['Herramientas digitales profesionales', 'UDEL · 125 horas · 5 créditos · 2024']
                ].map(([certificado, detalle], indice) => (
                  <li key={certificado} className="flex gap-3 rounded-2xl border border-[#B8CCD9] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:bg-[#FFF7F0] hover:shadow-lg">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#002B49] font-mono text-xs font-black text-white">{String(indice + 1).padStart(2, '0')}</span>
                    <div>
                      <h3 className="text-sm font-black leading-snug text-[#002B49]">{certificado}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#3B6988]">{detalle}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="border-t border-[#9BB5C7] bg-white px-5 py-7 sm:px-8 md:px-10">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-[#FF6B00] bg-[#002B49] px-3 py-1 font-mono text-xs font-black text-white">05</span>
                  <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Trayectoria y formación profesional</h2>
                </div>
                <p className="max-w-xs text-sm text-[#3B6988] md:text-right">Experiencia y cursos desarrollados en las Fuerzas Armadas.</p>
              </div>
              <div className="grid gap-6 md:grid-cols-[0.7fr_1.3fr]">
                <div className="rounded-2xl border border-[#002B49] bg-[#002B49] p-5 text-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:shadow-lg sm:p-6">
                  <p className="mt-2 text-5xl font-black tracking-tight text-[#FF6B00] sm:text-6xl">33</p>
                  <p className="font-black uppercase">años en las FF. AA.</p>
                  <p className="mt-3 text-sm leading-6 text-[#DCEAF5]">
                    Miembro activo de las Fuerzas Armadas durante 33 años, con formación en mantenimiento, operación y seguridad.
                  </p>
                </div>
                <div>
                  <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-[#3B6988]">Cursos y especializaciones</h3>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {[
                      'Mantenimiento V escalón de obús estadounidense de 155 mm',
                      'Curso de CDT experto',
                      'Curso de CDT ruso',
                      'Sistema Integrado de Seguridad',
                      'Conductor de AMX-13',
                      'Lanzador BM-21 y Tatra',
                      'Mantenimiento VI escalón del Oerlikon',
                      'Pedagogía avanzada con herramientas digitales'
                    ].map((curso) => (
                      <li key={curso} className="flex items-start gap-3 rounded-xl border border-[#B8CCD9] bg-[#EAF2F8] p-3 text-sm font-bold leading-5 text-[#002B49] shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#FFF7F0] hover:shadow-md">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#FF6B00]" />
                        {curso}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="border-t border-[#9BB5C7] bg-[#EAF2F8] px-5 py-7 sm:px-8 md:px-10">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-[#FF6B00] bg-[#002B49] px-3 py-1 font-mono text-xs font-black text-white">06</span>
                  <h2 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Certificaciones profesionales</h2>
                </div>
                <p className="max-w-xs text-sm text-[#3B6988] md:text-right">Cursos y certificados de formación profesional.</p>
              </div>
              <ul className="grid gap-3 md:grid-cols-2">
                {[
                  ['Prevención de riesgos ergonómicos', 'ISSFA · 10 horas · diciembre de 2023', 'prevencion-riesgos-ergonomicos.pdf'],
                  ['Prevención del consumo de alcohol y drogas', 'ISSFA · octubre de 2023', 'prevencion-alcohol-drogas.pdf'],
                  ['Inspectores de seguridad', 'Fuerza Terrestre · 40 horas · noviembre de 2020', 'inspectores-seguridad.pdf'],
                  ['Prevención de riesgos psicosociales', '20 horas · junio de 2024', 'prevencion-riesgos-psicosociales.pdf'],
                  ['Prevención de VIH-SIDA y otras ITS', 'ISSFA · noviembre de 2021', 'prevencion-vih-its.pdf'],
                  ['Promotor en prevención de accidentes', 'abril de 2022', 'promotor-prevencion-accidentes.pdf'],
                  ['Salud en el trabajo', 'Ministerio de Salud Pública · 40 horas · agosto de 2021', 'salud-trabajo.pdf'],
                  ['Seguridad e higiene en ambiente laboral', 'abril de 2022', 'seguridad-higiene-laboral.pdf'],
                  ['Fundamentos de contratación pública', 'SERCOP · enero de 2024', 'fundamentos-contratacion-publica-2024.pdf'],
                  ['Operador del Sistema Nacional de Compras Públicas', 'SERCOP · agosto de 2021', 'operador-compras-publicas.pdf'],
                  ['Auditor interno de Seguridad y Salud en el Trabajo · ISO 45001:2018', '24 horas · septiembre de 2024', 'auditor-interno-seguridad.pdf'],
                  ['Sistema de Seguridad Integrada', '240 horas · septiembre–octubre de 2021', 'sistema-seguridad-integrada.pdf'],
                  ['Seminario internacional sobre manejo de residuos sólidos peligrosos y no peligrosos', '60 horas · septiembre de 2021', 'seminario-diadesol-residuos.pdf'],
                  ['Gestión interna de residuos en establecimientos de salud', 'Ministerio de Salud Pública · 4 horas · julio de 2023', 'gestion-residuos-salud.pdf'],
                  ['II Curso Internacional de Inspecciones de Seguridad y Salud en el Trabajo', '40 horas · julio de 2024', 'curso-internacional-inspecciones-seguridad.pdf']
                ].map(([certificado, detalle, archivo], indice) => (
                  <li key={archivo} className="flex gap-3 rounded-2xl border border-[#B8CCD9] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#FF6B00] hover:bg-[#FFF7F0] hover:shadow-lg">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#002B49] font-mono text-xs font-black text-white">{String(indice + 1).padStart(2, '0')}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-black leading-snug text-[#002B49]">{certificado}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#3B6988]">{detalle}</p>
                      <a
                        href={`/certificados/${archivo}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Abrir certificado: ${certificado}`}
                        title="Abrir documento PDF"
                        className="mt-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3B6988] bg-[#DCEAF5] text-[#002B49] transition hover:-translate-y-0.5 hover:border-[#FF6B00] hover:bg-[#FF6B00] hover:shadow-sm"
                      >
                        <FileText size={15} />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <footer className="m-4 rounded-[1.5rem] bg-[#002B49] px-5 py-8 text-white shadow-lg sm:m-6 sm:px-8 md:px-10">
              <span className="inline-flex rounded-full border border-[#FF6B00] bg-[#073759] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#DCEAF5]">// Conectemos</span>
              <div className="mt-4 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <h2 className="max-w-2xl text-3xl font-black uppercase leading-[0.98] tracking-tight sm:text-4xl">
                    El conocimiento cobra valor cuando se convierte en soluciones.
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-[#DCEAF5]">
                    Combino 33 años de trayectoria, aprendizaje continuo y formación tecnológica para liderar, innovar e investigar con propósito y aportar valor a cada proyecto.
                  </p>
                </div>
                <a
                  href="https://wa.me/593987755784?text=Hola%20Felix,%20vengo%20desde%20felixcoque.dev"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF6B00] px-5 py-3 text-sm font-bold text-[#002B49] transition hover:-translate-y-0.5 hover:bg-[#E55F00] hover:shadow-md"
                >
                  Conversemos por WhatsApp <ArrowRight size={15} />
                </a>
              </div>
            </footer>
          </article>
        )}

        {/* VISTA: SIMULADOR ACTIVO */}
        {vista === 'jugando' && simActivo && pregActual && (
          <div className="simulador-sesion mx-auto grid w-full max-w-6xl gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="bg-white text-zinc-900 border-4 border-zinc-900 rounded-3xl p-4 md:p-5 shadow-[6px_6px_0px_#18181b] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-zinc-900">
              <div>
                <span className="text-[11px] font-mono text-zinc-500 font-bold">
                  {modoExamen ? 'MODO EXAMEN CRONOMETRADO' : temporizadorActivo ? 'PRÁCTICA CRONOMETRADA' : 'MODO ESTUDIO GUIADO'}
                </span>
                <h2 className="text-base md:text-lg font-black uppercase leading-tight">{limpiarNombreSimulador(simActivo.titulo)}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 border-2 border-zinc-900 font-mono text-xs font-bold shadow-[1.5px_1.5px_0px_#18181b]">
                  <Clock size={14} /> {formatearDuracion(tiempoTranscurrido)}
                </span>
                {temporizadorActivo && !finalizado && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 border-2 border-zinc-900 font-mono text-xs font-bold shadow-[1.5px_1.5px_0px_#18181b]">
                    <Clock size={14} /> {Math.floor(tiempoRestante / 60)}:{String(tiempoRestante % 60).padStart(2, '0')}
                  </span>
                )}
                <button onClick={() => setVista('simuladores')} className="text-xs font-mono font-bold underline text-zinc-500 hover:text-zinc-950 cursor-pointer ml-1">
                  Salir
                </button>
              </div>
            </div>
            {(() => {
              const aciertosEnVivo = simActivo.preguntas.filter((p, idx) =>
                obtenerEstadoPregunta(p, idx) === 'correcta'
              ).length;
              const fallosEnVivo = simActivo.preguntas.filter((p, idx) =>
                obtenerEstadoPregunta(p, idx) === 'incorrecta'
              ).length;
              return (
                <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border-2 border-zinc-900 bg-[#F4F7FA] px-3 py-1.5 font-mono text-[11px] font-black">
                  <span>Cuestión: {finalizado ? 'FIN' : `${indicePregunta + 1}/${simActivo.preguntas.length}`}</span>
                  <span className="text-emerald-700">Aciertos: {finalizado ? aciertosFinales : aciertosEnVivo}</span>
                  <span className="text-red-700">Fallos: {finalizado ? preguntasIncorrectas : fallosEnVivo}</span>
                  <span className="text-[#002B49]">Puntos: {finalizado ? aciertosFinales : aciertosEnVivo}</span>
                </div>
              );
            })()}
            {!finalizado ? (
              <div className="mt-2.5 flex-1 flex flex-col">
                <div className="flex justify-between text-[11px] font-mono text-zinc-500 mb-1 font-bold">
                  <span>Pregunta {indicePregunta + 1} de {simActivo.preguntas.length}</span>
                  <span>{Math.round(((indicePregunta + 1) / simActivo.preguntas.length) * 100)}%</span>
                </div>
                <div className="w-full bg-zinc-200 h-1.5 rounded-full mb-2.5 border border-zinc-900 overflow-hidden">
                  <div className="bg-zinc-900 h-full rounded-full" style={{ width: `${((indicePregunta + 1) / simActivo.preguntas.length) * 100}%` }}></div>
                </div>

                {esActualMultiple && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 mb-2 rounded-md bg-indigo-50 border border-indigo-500 text-indigo-900 text-[11px] font-mono font-bold self-start">
                    <CheckSquare size={13} /> Selección múltiple (elige {respuestasCorrectasActuales.length} opciones)
                  </span>
                )}

                <p className="text-sm md:text-base font-bold leading-snug mb-2.5 text-zinc-900">
                  {pregActual.pregunta}
                </p>

                {pregActual.imagen && (
                  <div className="mb-3 p-2 bg-zinc-50 border-2 border-zinc-900 rounded-xl flex justify-center">
                    <img src={pregActual.imagen} alt="Esquema o código" className="max-h-36 md:max-h-40 object-contain rounded-lg" />
                  </div>
                )}

                {pregActual.tipo === 'relacionar' && pregActual.relacion ? (
                  <div>
                    <div className="divide-y divide-zinc-300 rounded-xl border-2 border-zinc-900 overflow-hidden bg-white shadow-[2px_2px_0px_#18181b]">
                      {pregActual.relacion.izquierda.map((textoIzq, idxIzq) => {
                        const seleccionActual = (respuestasUsuario[indicePregunta] || {})[idxIzq];
                        const correctaDer = pregActual.relacion.pares[idxIzq];
                        const esBien = Number(seleccionActual) === Number(correctaDer);

                        return (
                          <div key={idxIzq} className="px-3 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2 bg-white hover:bg-zinc-50/80">
                            <span className="text-xs md:text-sm font-semibold flex-1 leading-snug">{textoIzq}</span>
                            <select
                              disabled={yaComprobada}
                              value={seleccionActual ?? ''}
                              onChange={(e) => handleSeleccionRelacion(idxIzq, Number(e.target.value))}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold font-mono md:w-60 focus:outline-none ${
                                yaComprobada
                                  ? esBien ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-red-500 bg-red-50 text-red-900'
                                  : 'border-zinc-400 bg-zinc-50 focus:border-zinc-900'
                              }`}
                            >
                              <option value="" disabled>-- Seleccionar relación --</option>
                              {pregActual.relacion.derecha.map((textoDer, idxDer) => (
                                <option key={idxDer} value={idxDer}>{textoDer}</option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                    {!modoExamen && !yaComprobada && (
                      <button
                        onClick={() => setComprobadasEstudio({ ...comprobadasEstudio, [indicePregunta]: true })}
                        className="mt-2.5 px-4 py-1.5 border-2 border-zinc-900 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        Comprobar Relaciones
                      </button>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="divide-y divide-zinc-200 rounded-xl border-2 border-zinc-900 overflow-hidden bg-white shadow-[2px_2px_0px_#18181b]">
                      {pregActual.opciones.map((opcion, idx) => {
                        const correctas = pregActual.correctas || [pregActual.correcta ?? 0];
                        const seleccionada = esActualMultiple
                          ? (respuestasUsuario[indicePregunta] || []).includes(idx)
                          : respuestasUsuario[indicePregunta] === idx;
                        const esCorrecta = correctas.includes(idx);

                        let estilo = 'bg-white hover:bg-zinc-50 text-zinc-800';
                        if (yaComprobada) {
                          if (esCorrecta) estilo = 'bg-emerald-50 text-emerald-950 font-bold';
                          else if (seleccionada) estilo = 'bg-red-50 text-red-950';
                        } else if (seleccionada) {
                          estilo = 'bg-[#002B49] text-white';
                        }

                        return (
                          <button
                            key={idx}
                            onClick={() => handleSeleccion(idx)}
                            className={`w-full text-left px-3.5 py-2.5 transition flex items-center gap-2.5 text-xs md:text-sm leading-snug cursor-pointer ${estilo}`}
                          >
                            <span className={`font-mono font-black text-xs shrink-0 w-5 text-center ${
                              seleccionada && !yaComprobada ? 'text-[#FF6B00]' : 'text-zinc-500'
                            }`}>
                              {esActualMultiple ? (seleccionada ? '☑' : '☐') : `${String.fromCharCode(65 + idx)}.`}
                            </span>
                            <span className="flex-1 font-medium">{opcion}</span>
                            {yaComprobada && esCorrecta && <CheckCircle2 className="text-emerald-600 shrink-0" size={16} />}
                            {yaComprobada && seleccionada && !esCorrecta && <XCircle className="text-red-500 shrink-0" size={16} />}
                          </button>
                        );
                      })}
                    </div>

                    {esActualMultiple && !modoExamen && !yaComprobada && (
                      <button
                        onClick={() => setComprobadasEstudio({ ...comprobadasEstudio, [indicePregunta]: true })}
                        className="mt-2.5 px-4 py-1.5 border-2 border-zinc-900 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        Comprobar Selección
                      </button>
                    )}
                  </div>
                )}

                <div className="sticky bottom-0 z-10 flex justify-between items-center mt-4 pt-3 pb-1 bg-white border-t-2 border-zinc-900">
                  <button
                    disabled={indicePregunta === 0}
                    onClick={() => setIndicePregunta(indicePregunta - 1)}
                    className="px-4 py-2 rounded-xl border-2 border-zinc-900 text-xs font-bold disabled:opacity-40 hover:bg-zinc-100 bg-white cursor-pointer"
                  >
                    Anterior
                  </button>

                  {indicePregunta < simActivo.preguntas.length - 1 ? (
                    <button
                      onClick={() => setIndicePregunta(indicePregunta + 1)}
                      className="flex items-center gap-1 px-5 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold shadow-[2px_2px_0px_rgba(0,0,0,0.4)] hover:bg-zinc-800 cursor-pointer"
                    >
                      Siguiente <ChevronRight size={15} />
                    </button>
                  ) : (
                    <button
                      onClick={finalizarSimulador}
                      className="px-5 py-2 border-2 border-zinc-900 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-[2px_2px_0px_rgba(0,0,0,0.4)] cursor-pointer"
                    >
                      Finalizar y Calificar
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="reporte-simulador space-y-5 py-6">
                <header className="text-center">
                  <p className="font-mono text-xs font-bold uppercase tracking-wide text-emerald-700">Resultados del simulador</p>
                  <h3 className="mt-1 text-2xl font-black uppercase">¡Simulación completada!</h3>
                  <p className="mt-1 text-sm text-zinc-600">{limpiarNombreSimulador(simActivo.titulo)}</p>
                </header>

                <div className="rounded-2xl border-4 border-zinc-900 bg-[#F4F7FA] p-6 text-center shadow-[4px_4px_0px_#18181b] space-y-3">
                  <p className="text-lg md:text-xl font-black text-[#002B49]">
                    Ha obtenido una puntuación de <span className="text-emerald-700">{aciertosFinales} puntos</span>, sobre {simActivo.preguntas.length} posibles
                  </p>
                  <p className="text-base md:text-lg font-extrabold text-zinc-800">
                    El porcentaje de respuestas acertadas es del <span className="text-[#FF6B00]">{porcentajeFinal}%</span>
                  </p>
                  <p className="text-sm md:text-base font-bold text-zinc-700">
                    El tiempo empleado ha sido de {tiempoTranscurrido} segundos ({formatearDuracion(tiempoTranscurrido)})
                  </p>
                  <p className="pt-1 font-mono text-xs font-bold text-zinc-500">
                    Equivalente académico: {calificacionFinal.toFixed(2)} / 10
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  {[
                    ['TIEMPO', formatearDuracion(tiempoTranscurrido)],
                    ['ACERTADAS', `${aciertosFinales} / ${simActivo.preguntas.length}`],
                    ['INCORRECTAS', preguntasIncorrectas],
                    ['SIN RESPONDER', preguntasSinResponder],
                    ['RÉCORD PERSONAL', `${mejorResultadoPersonal}%`]
                  ].map(([etiqueta, valor]) => (
                    <div key={etiqueta} className="rounded-xl border-2 border-zinc-900 bg-white p-3 text-center">
                      <p className="font-mono text-[10px] font-bold text-zinc-500">{etiqueta}</p>
                      <p className="mt-1 text-xl font-black">{valor}</p>
                    </div>
                  ))}
                </div>
                <p className="text-center text-xs text-zinc-500">El récord personal se guarda únicamente en este navegador.</p>
                {errorRecordPersonal && <p role="status" className="text-center text-xs text-amber-800">{errorRecordPersonal}</p>}

                <div aria-live="polite">
                  {estadoRegistroProgreso === 'guardando' && (
                    <p role="status" className="rounded-lg bg-sky-50 p-3 text-center text-sm font-semibold text-sky-900">
                      Registrando este resultado en las estadísticas globales...
                    </p>
                  )}
                  {estadoRegistroProgreso === 'guardado' && (
                    <p role="status" className="rounded-lg bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-900">
                      Resultado registrado en las estadísticas globales.
                    </p>
                  )}
                  {estadoRegistroProgreso === 'error' && (
                    <p role="alert" className="rounded-lg bg-amber-50 p-3 text-center text-sm font-semibold text-amber-950">
                      Este intento no pudo enviarse al Dashboard: {errorEstadisticas}
                    </p>
                  )}
                </div>

                <details className="rounded-xl border-2 border-zinc-300 bg-zinc-50 p-4">
                  <summary className="cursor-pointer font-bold">
                    Revisar respuestas y justificante ({simActivo.preguntas.length})
                  </summary>
                  <ol className="mt-4 space-y-3">
                    {simActivo.preguntas.map((pregunta, indice) => {
                      const correctas = pregunta.correctas || [pregunta.correcta ?? 0];
                      const respuestaCorrecta = pregunta.tipo === 'relacionar'
                        ? pregunta.relacion?.pares
                        : esPreguntaMultiple(pregunta)
                          ? correctas
                          : correctas[0];
                      const explicacion = pregunta.explicacion
                        || pregunta.justificacion
                        || pregunta.retroalimentacion;
                      const esCorrecta = esPreguntaCorrecta(pregunta, respuestasUsuario[indice]);
                      const respondida = obtenerEstadoPregunta(pregunta, indice) !== 'pendiente';

                      return (
                        <li key={`${simActivo.id}-revision-${indice}`} className="rounded-lg border border-zinc-300 bg-white p-3">
                          <p className="text-sm font-bold">
                            {indice + 1}. {pregunta.pregunta}
                            <span className={`ml-2 inline-flex text-xs ${
                              !respondida ? 'text-zinc-500' : esCorrecta ? 'text-emerald-700' : 'text-red-700'
                            }`}>
                              {!respondida ? 'Sin responder' : esCorrecta ? 'Correcta' : 'Incorrecta'}
                            </span>
                          </p>
                          <p className="mt-2 text-xs text-zinc-700">
                            <strong>Tu respuesta:</strong> {obtenerTextoRespuesta(pregunta, respuestasUsuario[indice])}
                          </p>
                          <p className="mt-1 text-xs text-emerald-800">
                            <strong>Respuesta correcta:</strong> {obtenerTextoRespuesta(pregunta, respuestaCorrecta)}
                          </p>
                          {explicacion ? (
                            <p className="mt-2 text-xs text-zinc-600"><strong>Justificante:</strong> {explicacion}</p>
                          ) : (
                            <p className="mt-2 text-xs text-zinc-500">
                              El banco no incluye una explicación redactada para esta pregunta; se muestra la respuesta correcta.
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </details>

                <section className="rounded-xl border-2 border-zinc-900 bg-amber-50 p-4">
                  <h4 className="font-black">¿Cómo estuvo este simulador?</h4>
                  <p className="mt-1 text-xs text-zinc-600">
                    Valoración comunitaria: {calificacionComunitariaSimulador
                      ? `${calificacionComunitariaSimulador.promedio.toFixed(1)} / 5 (${calificacionComunitariaSimulador.cantidad} votos)`
                      : cargandoCalificacionSimulador
                        ? 'Cargando...'
                        : errorCalificacionesSimulador
                          ? 'No disponible en este momento'
                          : 'Sin votos todavía'}.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Valorar simulador">
                    {CARITAS_CALIFICACION.map((carita, indice) => {
                      const valor = indice + 1;
                      return (
                        <button
                          key={valor}
                          type="button"
                          aria-label={`Valorar con ${valor} de 5`}
                          aria-pressed={calificacionComunitariaSimulador?.miCalificacion === valor}
                          disabled={calificandoSimuladorId === simActivo.id || !idVotanteDaypo}
                          onClick={() => calificarSimulador(simActivo.id, valor)}
                          className={`rounded-lg border-2 px-3 py-2 text-2xl transition disabled:cursor-wait disabled:opacity-50 ${
                            calificacionComunitariaSimulador?.miCalificacion === valor
                              ? 'border-amber-700 bg-amber-200'
                              : 'border-zinc-300 bg-white hover:border-amber-600'
                          }`}
                        >
                          {carita}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-zinc-600">
                    {calificacionComunitariaSimulador?.miCalificacion
                      ? `Tu valoración: ${calificacionComunitariaSimulador.miCalificacion}/5. Puedes cambiarla.`
                      : 'Una valoración por navegador y simulador.'}
                  </p>
                  {cargandoCalificacionSimulador && <p role="status" className="mt-2 text-xs">Cargando valoración comunitaria...</p>}
                  {errorCalificacionesSimulador && <p role="alert" className="mt-2 text-xs font-semibold text-red-800">{errorCalificacionesSimulador}</p>}
                </section>

                <div className="no-impresion flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-white px-4 py-2.5 text-xs font-bold shadow-[2px_2px_0px_#18181b] hover:bg-zinc-100"
                  >
                    <FileText size={15} /> Imprimir resultados
                  </button>
                  <button
                    type="button"
                    onClick={() => void compartirSimulador('facebook')}
                    className="rounded-xl border-2 border-zinc-900 bg-[#1877F2] px-4 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_#18181b] hover:bg-[#166FE5]"
                  >
                    Compartir en Facebook
                  </button>
                  <button
                    type="button"
                    onClick={() => void compartirSimulador('instagram')}
                    className="rounded-xl border-2 border-zinc-900 bg-gradient-to-r from-[#833AB4] via-[#C13584] to-[#FCAF45] px-4 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_#18181b]"
                  >
                    Compartir en Instagram
                  </button>
                </div>
                {mensajeCompartirSimulador && (
                  <p role="status" className="no-impresion text-center text-xs text-zinc-600">{mensajeCompartirSimulador}</p>
                )}

                <div className="no-impresion flex flex-wrap justify-center gap-3 pt-1">
                  <button
                    onClick={() => iniciarSimulador(simActivo, modoExamen, temporizadorActivo)}
                    className="flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-4 py-2.5 text-xs font-bold shadow-[2px_2px_0px_#18181b] hover:bg-zinc-100"
                  >
                    <RotateCcw size={14} /> Repetir
                  </button>
                  <button
                    onClick={() => setVista('simuladores')}
                    className="rounded-xl border-2 border-zinc-900 bg-zinc-900 px-5 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_rgba(0,0,0,0.4)] hover:bg-zinc-800"
                  >
                    Salir al catálogo
                  </button>
                </div>
              </div>
            )}
          </div>
          <aside aria-label="Cuestiones" className="h-fit rounded-2xl border-2 border-zinc-900 bg-white p-4 shadow-[4px_4px_0px_#18181b] lg:sticky lg:top-4">
            <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-2.5">
              <h3 className="font-mono text-sm font-black uppercase">Cuestiones</h3>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-mono text-xs font-bold">
                {preguntasRespondidas}/{simActivo.preguntas.length}
              </span>
            </div>

            <div className="mt-3 max-h-[55vh] divide-y divide-zinc-200 overflow-y-auto rounded-xl border border-zinc-300">
              {simActivo.preguntas.map((pregunta, indice) => {
                const estado = obtenerEstadoPregunta(pregunta, indice);
                const activa = !finalizado && indicePregunta === indice;
                return (
                  <button
                    key={`${simActivo.id}-pregunta-${indice}`}
                    type="button"
                    onClick={() => {
                      if (!finalizado) setIndicePregunta(indice);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left font-mono text-xs font-bold transition ${
                      activa
                        ? 'bg-rose-100 text-zinc-950'
                        : 'bg-white text-zinc-800 hover:bg-zinc-50'
                    }`}
                  >
                    <span>Escoger {indice + 1}</span>
                    <span className="text-sm font-black">
                      {estado === 'correcta' && <span className="text-emerald-600">✓</span>}
                      {estado === 'incorrecta' && <span className="text-red-600">✕</span>}
                      {estado === 'respondida' && <span className="text-sky-600">●</span>}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={finalizarSimulador}
              disabled={finalizado}
              className={`mt-3 w-full rounded-xl border-2 border-zinc-900 py-2 font-mono text-xs font-black uppercase transition ${
                finalizado
                  ? 'bg-rose-100 text-zinc-900'
                  : 'bg-[#FF6B00] text-[#002B49] hover:bg-[#E55F00] cursor-pointer'
              }`}
            >
              — FIN —
            </button>
          </aside>
          </div>
        )}

        {simuladorParaElegir && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#002B49]/55 p-4 backdrop-blur-sm"
            onClick={(event) => {
              if (event.target === event.currentTarget) setSimuladorParaElegir(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-simulador-titulo"
              className="w-full max-w-lg rounded-3xl border border-[#D8E2EB] bg-white p-5 shadow-2xl md:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex rounded-full border border-[#D8E2EB] bg-[#F4F7FA] px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#3B6988]">
                    Elige cómo consultar
                  </span>
                  <h2 id="modal-simulador-titulo" className="mt-3 text-xl font-black uppercase text-[#002B49]">
                    {limpiarNombreSimulador(simuladorParaElegir.titulo)}
                  </h2>
                  <p className="mt-2 text-sm text-zinc-600">
                    Practica las preguntas o revisa el cuestionario con las respuestas correctas.
                  </p>
                </div>
                <button
                  onClick={() => setSimuladorParaElegir(null)}
                  aria-label="Cerrar opciones"
                  className="rounded-full border border-[#D8E2EB] p-2 text-[#002B49] hover:bg-[#F4F7FA]"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="mt-6 grid gap-3">
                <button
                  onClick={() => abrirConfiguracionPractica(simuladorParaElegir)}
                  className="group flex items-center gap-3 rounded-2xl border border-[#1E5378] bg-[#E8F4F8] p-4 text-left transition hover:border-[#002B49] hover:bg-[#D9EBF2]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#002B49] text-white">
                    <Play size={17} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-black text-[#002B49]">Practicar simulador</span>
                    <span className="mt-0.5 block text-xs text-zinc-600">Responde y comprueba tus respuestas.</span>
                  </span>
                  <ArrowRight size={17} className="text-[#3B6988] transition group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => abrirCuestionario(simuladorParaElegir)}
                  className="group flex items-center gap-3 rounded-2xl border border-[#D8E2EB] bg-white p-4 text-left transition hover:border-[#FF6B00] hover:bg-orange-50"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF0E5] text-[#D95000]">
                    <FileText size={17} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-black text-[#002B49]">Ver cuestionario</span>
                    <span className="mt-0.5 block text-xs text-zinc-600">Consulta las preguntas y respuestas correctas.</span>
                  </span>
                  <ArrowRight size={17} className="text-[#D95000] transition group-hover:translate-x-1" />
                </button>
              </div>
            </section>
          </div>
        )}

        {simuladorParaConfigurar && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#002B49]/55 p-4 backdrop-blur-sm"
            onClick={(event) => {
              if (event.target === event.currentTarget) setSimuladorParaConfigurar(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-configurar-practica"
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#D8E2EB] bg-white p-5 text-[#002B49] shadow-2xl md:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSimuladorParaConfigurar(null)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#3B6988] hover:text-[#002B49]"
                    >
                      <ChevronRight size={14} className="rotate-180" /> Volver
                    </button>
                    <span className="rounded-full border border-[#D8E2EB] px-3 py-1 font-mono text-[10px] font-bold uppercase">
                      // Configurar práctica
                    </span>
                  </div>
                  <h2 id="modal-configurar-practica" className="mt-4 text-xl font-black uppercase md:text-2xl">
                    ¿Cómo quieres practicar?
                  </h2>
                  <p className="mt-1 text-sm text-zinc-600">Selecciona una modalidad para comenzar.</p>
                  <p className="mt-1 text-xs font-bold text-[#3B6988]">{limpiarNombreSimulador(simuladorParaConfigurar.titulo)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSimuladorParaConfigurar(null)}
                  aria-label="Cerrar configuración"
                  className="rounded-full border border-[#D8E2EB] p-2 text-[#002B49] hover:bg-[#F4F7FA]"
                >
                  <X size={17} />
                </button>
              </div>

              <div role="group" aria-label="Tiempo de práctica" className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={modoTiempoPractica === 'sin-limite'}
                  onClick={() => setModoTiempoPractica('sin-limite')}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    modoTiempoPractica === 'sin-limite'
                      ? 'border-[#002B49] bg-[#E4EFF7] ring-1 ring-[#002B49]'
                      : 'border-[#D8E2EB] bg-white hover:bg-[#F4F7FA]'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFDA65] text-xl font-black">∞</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black">Sin límite</span>
                    <span className="block text-xs text-zinc-600">Practica a tu ritmo</span>
                  </span>
                  <span aria-hidden="true" className="text-[#002B49]">
                    {modoTiempoPractica === 'sin-limite' ? <CheckCircle2 size={18} /> : '○'}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={modoTiempoPractica === 'un-minuto'}
                  onClick={() => setModoTiempoPractica('un-minuto')}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    modoTiempoPractica === 'un-minuto'
                      ? 'border-[#002B49] bg-[#E4EFF7] ring-1 ring-[#002B49]'
                      : 'border-[#D8E2EB] bg-white hover:bg-[#F4F7FA]'
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#9FE1C0]">
                    <Clock size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black">1 min por pregunta</span>
                    <span className="block text-xs text-zinc-600">El tiempo se calcula para este intento</span>
                  </span>
                  <span aria-hidden="true" className="text-[#002B49]">
                    {modoTiempoPractica === 'un-minuto' ? <CheckCircle2 size={18} /> : '○'}
                  </span>
                </button>
              </div>

              <fieldset className="mt-5">
                <legend className="mb-2 text-sm font-black">¿Cuántas preguntas?</legend>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={tipoCantidadPractica === 'todas'}
                    onClick={() => setTipoCantidadPractica('todas')}
                    className={`rounded-full px-4 py-2.5 text-xs font-bold transition ${
                      tipoCantidadPractica === 'todas'
                        ? 'bg-[#002B49] text-white'
                        : 'border border-[#D8E2EB] bg-white text-[#002B49] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    Todas ({cantidadTotalConfigurada})
                  </button>
                  <button
                    type="button"
                    aria-pressed={tipoCantidadPractica === 'personalizada'}
                    onClick={() => setTipoCantidadPractica('personalizada')}
                    className={`rounded-full px-4 py-2.5 text-xs font-bold transition ${
                      tipoCantidadPractica === 'personalizada'
                        ? 'bg-[#002B49] text-white'
                        : 'border border-[#D8E2EB] bg-white text-[#002B49] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    Elegir cantidad
                  </button>
                </div>
                {tipoCantidadPractica === 'personalizada' && (
                  <div className="mt-3 max-w-xs">
                    <label htmlFor="cantidad-preguntas-practica" className="mb-1 block text-xs font-bold text-zinc-600">
                      Cantidad de preguntas (1–{cantidadTotalConfigurada})
                    </label>
                    <input
                      id="cantidad-preguntas-practica"
                      type="number"
                      min="1"
                      max={cantidadTotalConfigurada}
                      step="1"
                      value={cantidadPreguntasPractica}
                      onChange={(event) => setCantidadPreguntasPractica(event.target.value)}
                      className="w-full rounded-xl border border-[#8AA7BB] bg-white px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                    />
                    {!cantidadPersonalizadaValida && (
                      <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
                        Ingresa un número entero entre 1 y {cantidadTotalConfigurada}.
                      </p>
                    )}
                  </div>
                )}
              </fieldset>

              <p className="mt-3 text-xs text-[#3B6988]">
                {cantidadPreguntasSeleccionada ?? '—'} preguntas al azar ·{' '}
                {modoTiempoPractica === 'sin-limite' ? 'sin límite de tiempo' : '1 minuto por pregunta'}
              </p>
              <button
                type="button"
                disabled={tipoCantidadPractica === 'personalizada' && !cantidadPersonalizadaValida}
                onClick={iniciarPracticaConfigurada}
                className="mt-4 flex w-full items-center justify-between rounded-full bg-[#002B49] px-5 py-3.5 text-sm font-black text-white transition hover:bg-[#073759] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Comenzar práctica <ArrowRight size={17} />
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
