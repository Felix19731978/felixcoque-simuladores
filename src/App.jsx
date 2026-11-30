import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, BookOpen, Search, Clock, 
  CheckCircle2, XCircle, RotateCcw, Upload, Play, ChevronRight, CheckSquare, 
  Home, User, Briefcase, Share2, Moon, Sun, MapPin
} from 'lucide-react';
import bancosGenerados from './data/bancos.json';

const SIMULADORES_INICIALES = [
  {
    id: 'demo-seguridad',
    orden: 7,
    titulo: 'SEGURIDAD INFORMÁTICA COFE',
    subtitulo: '7.º SEMESTRE • BANCO DE DEMOSTRACIÓN',
    categoria: 'UNEMI',
    semestre: '7.º Semestre',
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

export default function App() {
  const [vista, setVista] = useState('simuladores');
  const [modoOscuro, setModoOscuro] = useState(false);
  const [simuladores, setSimuladores] = useState(
    bancosGenerados && bancosGenerados.length > 0 ? bancosGenerados : SIMULADORES_INICIALES
  );

  // Estados de filtrado
  const [filtroCategoria, setFiltroCategoria] = useState('TODOS');
  const [filtroSemestre, setFiltroSemestre] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  
  // Estadísticas
  const [stats, setStats] = useState({ completados: 0, evaluadas: 0, aciertos: 0 });

  // Estado del simulador activo
  const [simActivo, setSimActivo] = useState(null);
  const [modoExamen, setModoExamen] = useState(false);
  const [indicePregunta, setIndicePregunta] = useState(0);
  const [respuestasUsuario, setRespuestasUsuario] = useState({});
  const [comprobadasEstudio, setComprobadasEstudio] = useState({});
  const [finalizado, setFinalizado] = useState(false);
  const [tiempoRestante, setTiempoRestante] = useState(0);

  // Semestres disponibles ordenados cronológicamente
  const semestresDisponibles = Array.from(
  new Map(
    simuladores
      .filter((s) => (filtroCategoria === 'TODOS' || s.categoria === filtroCategoria) && s.semestre)
      .slice()
      .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99))
      .map((s) => [s.semestre, s.semestre])
  ).values()
);

  useEffect(() => {
    if (vista !== 'jugando' || !modoExamen || finalizado || tiempoRestante <= 0) return;
    const timer = setInterval(() => {
      setTiempoRestante((prev) => {
        if (prev <= 1) {
          finalizarSimulador();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [vista, modoExamen, finalizado, tiempoRestante]);

  const iniciarSimulador = (sim, esExamen) => {
    setSimActivo(sim);
    setModoExamen(esExamen);
    setIndicePregunta(0);
    setRespuestasUsuario({});
    setComprobadasEstudio({});
    setFinalizado(false);
    setTiempoRestante(sim.preguntas.length * 60);
    setVista('jugando');
  };

  const esPreguntaCorrecta = (pregunta, respUsuario) => {
    if (respUsuario === undefined) return false;
    if (pregunta.tipo === 'relacionar' && pregunta.relacion) {
      const pares = pregunta.relacion.pares;
      return Object.keys(pares).every((k) => Number(respUsuario[k]) === Number(pares[k]));
    }
    const correctas = pregunta.correctas || [pregunta.correcta ?? 0];
    if (pregunta.tipo === 'multiple') {
      if (!Array.isArray(respUsuario) || respUsuario.length !== correctas.length) return false;
      return correctas.every((c) => respUsuario.includes(c));
    }
    return Number(respUsuario) === Number(correctas[0]);
  };

  const handleSeleccion = (idxOpcion) => {
    if (finalizado) return;
    const pregActual = simActivo.preguntas[indicePregunta];
    if (!modoExamen && comprobadasEstudio[indicePregunta]) return;

    if (pregActual.tipo === 'multiple') {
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
    let aciertosRun = 0;
    simActivo.preguntas.forEach((p, idx) => {
      if (esPreguntaCorrecta(p, respuestasUsuario[idx])) aciertosRun++;
    });
    setStats((prev) => ({
      completados: prev.completados + 1,
      evaluadas: prev.evaluadas + simActivo.preguntas.length,
      aciertos: prev.aciertos + aciertosRun
    }));
    setFinalizado(true);
  };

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
      const coincideCat = filtroCategoria === 'TODOS' || s.categoria === filtroCategoria;
      const coincideSemestre = filtroSemestre === 'TODOS' || s.semestre === filtroSemestre;
      const coincideTexto = s.titulo.toLowerCase().includes(busqueda.toLowerCase()) || 
                            s.subtitulo.toLowerCase().includes(busqueda.toLowerCase());
      return coincideCat && coincideSemestre && coincideTexto;
    })
    .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));

  const coloresTarjeta = [
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#002B49] text-[#002B49]',
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#FF6B00] text-[#002B49]',
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#3B6988] text-[#002B49]',
    'bg-white border border-[#D8E2EB] border-t-4 border-t-[#5293B8] text-[#002B49]'
  ];

  const porcentajeGlobal = stats.evaluadas > 0 ? Math.round((stats.aciertos / stats.evaluadas) * 100) : 0;
  const pregActual = simActivo?.preguntas[indicePregunta];
  const yaComprobada = !modoExamen && comprobadasEstudio[indicePregunta];

  return (
    <div className={`min-h-screen font-sans flex flex-col md:flex-row items-start p-3 md:p-4 gap-4 transition-colors ${modoOscuro ? 'bg-zinc-900 text-zinc-100' : 'bg-[#F4F7FA] text-[#002B49]'}`}>

      {/* BARRA LATERAL EN TARJETA REDONDEADA (SIN BUSCADOR DUPLICADO) */}
      <aside className={`w-full md:w-64 md:sticky md:top-4 md:h-[calc(100vh-2rem)] md:overflow-y-auto rounded-3xl border-2 p-4 flex flex-col justify-between shrink-0 transition-colors ${modoOscuro ? 'bg-zinc-950 border-zinc-700' : 'bg-[#fafaf8] border-zinc-900'}`}>
        <div>
          {/* Cabecera Logo + Versión + Modo Oscuro */}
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
              onClick={() => setVista('simuladores')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'simuladores'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-[#073759] text-zinc-300' : 'hover:bg-[#002B49]/10 text-[#002B49]'
              }`}
            >
              <Home size={16} className={vista === 'simuladores' ? 'text-[#FF6B00]' : ''} /> Inicio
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
                vista === 'simuladores' || vista === 'jugando'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-[#073759] text-zinc-300' : 'hover:bg-[#002B49]/10 text-[#002B49]'
              }`}
              >
              <span className="flex items-center gap-3">
                <BookOpen size={16} className={vista === 'simuladores' || vista === 'jugando' ? 'text-[#FF6B00]' : ''} /> Simuladores
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-zinc-950 font-black">
                {simuladores.length}
              </span>
            </button>
            <button
              onClick={() => setVista('proyectos')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold font-mono transition cursor-pointer ${
                vista === 'proyectos'
                  ? 'bg-[#002B49] text-white border border-[#FF6B00]'
                  : modoOscuro ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-200/70 text-zinc-800'
              }`}
            >
              <Briefcase size={16} className={vista === 'proyectos' ? 'text-[#FF6B00]' : ''} /> Proyectos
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
                <span>militar</span>
                <span className="flex-1 border-b border-dotted border-zinc-400"></span>
                <span className="text-emerald-700 font-bold">ok</span>
              </div>
              <div className="flex items-center gap-1">
                <span>edición</span>
                <span className="flex-1 border-b border-dotted border-zinc-400"></span>
                <span className="text-zinc-800 font-bold">2026</span>
              </div>
              <p className="pt-2 text-zinc-950 font-bold">felix@cofe:~$ <span className="animate-pulse">▋</span></p>
            </div>
          </div>
        </div>

        {/* Footer barra lateral: Facebook, WhatsApp, Instagram + Cargar JSON */}
        <div className="mt-6 pt-4 border-t border-zinc-300 dark:border-zinc-800 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {/* FACEBOOK (Cambia TU_USUARIO por tu perfil o página) */}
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

            {/* WHATSAPP (Cambia 593999999999 por tu número con código de país 593) */}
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

            {/* INSTAGRAM (Cambia TU_USUARIO por tu cuenta de Instagram) */}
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
      <main className="flex-1 p-2 md:p-4 max-w-6xl mx-auto w-full">
        
        {/* VISTA: CATÁLOGO DE SIMULADORES */}
        {vista === 'simuladores' && (
          <div className="space-y-6">
            
            {/* 1. HERO BANNER: CENTRO DE COMANDO INTERACTIVO */}
            <div className="bg-[#002B49] text-white border-4 border-zinc-900 rounded-3xl p-6 md:p-8 relative overflow-hidden flex flex-col lg:flex-row items-stretch justify-between gap-6 shadow-[6px_6px_0px_#18181b]">
              <div 
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{ backgroundImage: 'radial-gradient(#a1a1aa 1px, transparent 1px)', backgroundSize: '18px 18px' }}
              ></div>

              <div className="space-y-4 max-w-xl z-10 flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FF6B00] border border-[#FF6B00] rounded-full font-mono text-[11px] font-bold text-[#002B49]">
                    <span className="w-2 h-2 rounded-full bg-[#002B49] animate-ping"></span>
                    SISTEMA DE SIMULACIÓN ACADÉMICA & MILITAR
                  </div>
                  
                  <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.05] mt-3">
                    ENTRENA<span className="text-[#FF6B00]">.</span> EVALÚA<span className="text-[#FF6B00]">.</span><br />
                    DOMINA EL <span className="text-[#FF6B00]">EXAMEN.</span>
                  </h1>
                  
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
              <div className="z-10 flex items-stretch justify-center shrink-0">
                <img
                  src="/computadora.jpeg"
                  alt="Plataforma de Simuladores"
                  className="w-full lg:w-64 h-64 lg:h-full object-cover rounded-2xl border-2 border-zinc-700 shadow-lg"
                />
              </div>
              <div className="z-10 bg-[#073759] border-2 border-[#1E5378] rounded-2xl p-4 lg:w-80 flex flex-col justify-between font-mono text-xs">
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
                  <span className="text-zinc-400 font-bold">MÓDULOS ACTIVOS</span>
                  <span className="text-emerald-400 text-[11px]">● READY</span>
                </div>

                <div className="space-y-2.5 my-3">
                  <button
                    onClick={() => { setFiltroCategoria('UNEMI'); setFiltroSemestre('TODOS'); }}
                    className="w-full text-left p-2.5 rounded-xl bg-[#002B49] hover:bg-[#1E5378] border border-[#1E5378] transition flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <p className="text-indigo-400 font-bold text-[11px]">01 // INGENIERÍA TI</p>
                      <p className="text-white font-bold mt-0.5">Bancos UNEMI</p>
                    </div>
                    <span className="px-2 py-1 rounded bg-indigo-500/20 text-indigo-300 font-bold">
                      {simuladores.filter((s) => s.categoria === 'UNEMI').length}
                    </span>
                  </button>

                  <button
                    onClick={() => { setFiltroCategoria('MILITAR'); setFiltroSemestre('TODOS'); }}
                    className="w-full text-left p-2.5 rounded-xl bg-[#002B49] hover:bg-[#1E5378] border border-[#1E5378] transition flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <p className="text-amber-400 font-bold text-[11px]">02 // DOCTRINA & COIP</p>
                      <p className="text-white font-bold mt-0.5">Inspectoría COFE</p>
                    </div>
                    <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 font-bold">
                      {simuladores.filter((s) => s.categoria === 'MILITAR').length}
                    </span>
                  </button>
                </div>

                <div className="pt-2 border-t border-zinc-800 flex justify-between text-[11px] text-zinc-500">
                  <span>AUTOR: COFE</span>
                  <span>EDICIÓN 2026</span>
                </div>
              </div>
            </div>

            {/* 2. BARRA ÚNICA DE BÚSQUEDA Y FILTRADO */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white text-zinc-900 border-4 border-zinc-900 rounded-2xl p-4 shadow-[4px_4px_0px_#18181b]">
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
                <span className="font-mono text-[10px] text-zinc-500 font-bold uppercase shrink-0">SEMESTRE:</span>
                <select 
                  value={filtroSemestre} 
                  onChange={(e) => setFiltroSemestre(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold font-mono focus:outline-none cursor-pointer"
                >
                  <option value="TODOS">Todos los semestres</option>
                  {semestresDisponibles.map((sem) => (
                    <option key={sem} value={sem}>{sem}</option>
                  ))}
                </select>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {simuladoresFiltrados.map((sim, idx) => {
                const colorFondo = coloresTarjeta[idx % coloresTarjeta.length];

                return (
                  <div key={sim.id} className={`${colorFondo} rounded-3xl p-5 flex flex-col justify-between hover:translate-x-0.5 hover:translate-y-0.5 transition duration-150 shadow-[4px_4px_0px_#18181b]`}>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold font-mono bg-white border-2 border-zinc-900">
                          {sim.categoria} • {sim.semestre}
                        </span>
                        <span className="text-xs font-bold font-mono">{sim.preguntas.length} preguntas</span>
                      </div>
                      <h3 className="text-lg font-black leading-tight uppercase">{sim.titulo}</h3>
                      <p className="text-xs font-mono text-zinc-600 mt-1.5">{sim.subtitulo}</p>
                    </div>

                    <div className="grid grid-cols-12 gap-2 mt-6 pt-4 border-t-2 border-zinc-900">
                      <button
                        onClick={() => iniciarSimulador(sim, false)}
                        className="col-span-5 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-zinc-900 bg-white text-xs font-bold hover:bg-zinc-100 shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        <BookOpen size={14} /> Modo Estudio
                      </button>
                      <button
                        onClick={() => iniciarSimulador(sim, true)}
                        className="col-span-5 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 shadow-[2px_2px_0px_rgba(0,0,0,0.4)] cursor-pointer"
                      >
                        <Play size={14} /> Modo Examen
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.href);
                          alert('Enlace copiado al portapapeles');
                        }}
                        title="Compartir simulador"
                        className="col-span-2 flex items-center justify-center py-2.5 rounded-xl border-2 border-zinc-900 bg-white hover:bg-zinc-100 shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        <Share2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VISTA: DASHBOARD */}
        {vista === 'dashboard' && (
          <div className="space-y-6 text-zinc-900">
            <div className="bg-white border-4 border-zinc-900 rounded-2xl p-6 shadow-[5px_5px_0px_#18181b]">
              <p className="text-xs font-mono text-zinc-500 uppercase font-bold">FELIXCOQUE.DEV • INFORME DE RENDIMIENTO</p>
              <h1 className="text-3xl md:text-4xl font-black tracking-tight mt-1">EL PULSO DE TU PRÁCTICA</h1>
              <p className="text-sm text-zinc-600 mt-1">Métricas en tiempo real de tus simuladores universitarios y militares.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border-4 border-zinc-900 rounded-2xl p-5 shadow-[4px_4px_0px_#18181b]">
                <p className="text-xs font-mono text-zinc-500 uppercase font-bold">• SIMULADORES COMPLETADOS</p>
                <p className="text-4xl font-black mt-2">{stats.completados}</p>
              </div>
              <div className="bg-white border-4 border-zinc-900 rounded-2xl p-5 shadow-[4px_4px_0px_#18181b]">
                <p className="text-xs font-mono text-zinc-500 uppercase font-bold">• PREGUNTAS EVALUADAS</p>
                <p className="text-4xl font-black mt-2">{stats.evaluadas}</p>
              </div>
              <div className="bg-white border-4 border-zinc-900 rounded-2xl p-5 shadow-[4px_4px_0px_#18181b]">
                <p className="text-xs font-mono text-zinc-500 uppercase font-bold">• PUNTUACIÓN GLOBAL</p>
                <p className="text-4xl font-black mt-2">{porcentajeGlobal}%</p>
                <div className="w-full bg-zinc-200 h-2.5 rounded-full mt-2.5 border border-zinc-900 overflow-hidden">
                  <div className="bg-emerald-500 h-full" style={{ width: `${porcentajeGlobal}%` }}></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VISTA: PROYECTOS */}
        {vista === 'proyectos' && (
          <div className="bg-white text-zinc-900 border-4 border-zinc-900 rounded-3xl p-6 shadow-[5px_5px_0px_#18181b] space-y-3">
            <p className="text-xs font-mono text-zinc-500 font-bold uppercase">PORTAFOLIO DE INGENIERÍA</p>
            <h1 className="text-3xl font-black">PROYECTOS DE DESARROLLO</h1>
            <p className="text-sm text-zinc-600">Sección lista para publicar tus aplicaciones web, automatizaciones en Python y sistemas desarrollados durante la carrera.</p>
          </div>
        )}

        {/* VISTA: SOBRE MÍ */}
        {vista === 'sobre-mi' && (
          <div className="bg-white text-zinc-900 border-4 border-zinc-900 rounded-3xl p-6 shadow-[5px_5px_0px_#18181b] space-y-3">
            <p className="text-xs font-mono text-zinc-500 font-bold uppercase">PERFIL PROFESIONAL</p>
            <h1 className="text-3xl font-black">COQUE FÉLIX (COFE)</h1>
            <p className="text-sm text-zinc-700 leading-relaxed">
              Estudiante de Ingeniería en Tecnologías de la Información (UNEMI) y especialista en el ámbito militar e inspectoría. Creador de esta plataforma abierta para facilitar el entrenamiento académico y doctrinal mediante simuladores interactivos.
            </p>
          </div>
        )}

        {/* VISTA: SIMULADOR ACTIVO */}
        {vista === 'jugando' && simActivo && pregActual && (
          <div className="bg-white text-zinc-900 border-4 border-zinc-900 rounded-3xl p-6 max-w-3xl mx-auto shadow-[6px_6px_0px_#18181b]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-zinc-900">
              <div>
                <span className="text-xs font-mono text-zinc-500 font-bold">{modoExamen ? 'MODO EXAMEN CRONOMETRADO' : 'MODO ESTUDIO GUIADO'}</span>
                <h2 className="text-xl font-black uppercase mt-0.5">{simActivo.titulo}</h2>
              </div>
              <div className="flex items-center gap-3">
                {modoExamen && !finalizado && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-100 border-2 border-zinc-900 font-mono text-sm font-bold shadow-[1.5px_1.5px_0px_#18181b]">
                    <Clock size={15} /> {Math.floor(tiempoRestante / 60)}:{String(tiempoRestante % 60).padStart(2, '0')}
                  </span>
                )}
                <button onClick={() => setVista('simuladores')} className="text-xs font-mono font-bold underline text-zinc-500 hover:text-zinc-950 cursor-pointer">
                  Salir
                </button>
              </div>
            </div>

            {!finalizado ? (
              <div className="mt-6">
                <div className="flex justify-between text-xs font-mono text-zinc-500 mb-2 font-bold">
                  <span>Pregunta {indicePregunta + 1} de {simActivo.preguntas.length}</span>
                  <span>{Math.round(((indicePregunta + 1) / simActivo.preguntas.length) * 100)}%</span>
                </div>
                <div className="w-full bg-zinc-200 h-2 rounded-full mb-6 border-2 border-zinc-900 overflow-hidden">
                  <div className="bg-zinc-900 h-full rounded-full" style={{ width: `${((indicePregunta + 1) / simActivo.preguntas.length) * 100}%` }}></div>
                </div>

                {pregActual.tipo === 'multiple' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-3 rounded-md bg-indigo-50 border-2 border-indigo-500 text-indigo-900 text-xs font-mono font-bold">
                    <CheckSquare size={14} /> Selección múltiple
                  </span>
                )}

                <p className="text-base md:text-lg font-bold leading-relaxed mb-4">
                  {pregActual.pregunta}
                </p>

                {pregActual.imagen && (
                  <div className="mb-6 p-3 bg-zinc-50 border-2 border-zinc-900 rounded-xl flex justify-center shadow-[3px_3px_0px_#18181b]">
                    <img src={pregActual.imagen} alt="Esquema o código" className="max-h-72 object-contain rounded-lg" />
                  </div>
                )}

                {pregActual.tipo === 'relacionar' && pregActual.relacion ? (
                  <div className="space-y-3">
                    {pregActual.relacion.izquierda.map((textoIzq, idxIzq) => {
                      const seleccionActual = (respuestasUsuario[indicePregunta] || {})[idxIzq];
                      const correctaDer = pregActual.relacion.pares[idxIzq];
                      const esBien = Number(seleccionActual) === Number(correctaDer);

                      return (
                        <div key={idxIzq} className="p-3.5 rounded-xl border-2 border-zinc-900 bg-zinc-50 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[2px_2px_0px_#18181b]">
                          <span className="text-sm font-bold flex-1">{textoIzq}</span>
                          <select
                            disabled={yaComprobada}
                            value={seleccionActual ?? ''}
                            onChange={(e) => handleSeleccionRelacion(idxIzq, Number(e.target.value))}
                            className={`p-2 rounded-lg border-2 text-xs font-bold font-mono md:w-64 focus:outline-none ${
                              yaComprobada
                                ? esBien ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-red-500 bg-red-50 text-red-900'
                                : 'border-zinc-950 bg-white'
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
                    {!modoExamen && !yaComprobada && (
                      <button
                        onClick={() => setComprobadasEstudio({ ...comprobadasEstudio, [indicePregunta]: true })}
                        className="mt-2 px-4 py-2 border-2 border-zinc-900 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        Comprobar Relaciones
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pregActual.opciones.map((opcion, idx) => {
                      const correctas = pregActual.correctas || [pregActual.correcta ?? 0];
                      const seleccionada = pregActual.tipo === 'multiple'
                        ? (respuestasUsuario[indicePregunta] || []).includes(idx)
                        : respuestasUsuario[indicePregunta] === idx;
                      const esCorrecta = correctas.includes(idx);

                      let estilo = 'border-2 border-zinc-900 hover:bg-zinc-50 bg-white shadow-[2px_2px_0px_#18181b]';
                      if (yaComprobada) {
                        if (esCorrecta) estilo = 'border-2 border-emerald-600 bg-emerald-50 text-emerald-950 font-bold';
                        else if (seleccionada) estilo = 'border-2 border-red-500 bg-red-50 text-red-950';
                      } else if (seleccionada) {
                        estilo = 'border-2 border-zinc-900 bg-zinc-900 text-white shadow-[2px_2px_0px_rgba(0,0,0,0.5)]';
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleSeleccion(idx)}
                          className={`w-full text-left p-4 rounded-xl transition flex items-start gap-3 text-sm cursor-pointer ${estilo}`}
                        >
                          <span className="font-mono font-black mt-0.5">
                            {pregActual.tipo === 'multiple' ? (seleccionada ? '☑' : '☐') : `${String.fromCharCode(65 + idx)}.`}
                          </span>
                          <span className="flex-1 font-medium">{opcion}</span>
                          {yaComprobada && esCorrecta && <CheckCircle2 className="text-emerald-600 shrink-0" size={18} />}
                          {yaComprobada && seleccionada && !esCorrecta && <XCircle className="text-red-500 shrink-0" size={18} />}
                        </button>
                      );
                    })}

                    {pregActual.tipo === 'multiple' && !modoExamen && !yaComprobada && (
                      <button
                        onClick={() => setComprobadasEstudio({ ...comprobadasEstudio, [indicePregunta]: true })}
                        className="mt-2 px-4 py-2 border-2 border-zinc-900 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-[2px_2px_0px_#18181b] cursor-pointer"
                      >
                        Comprobar Selección
                      </button>
                    )}
                  </div>
                )}

                <div className="flex justify-between items-center mt-8 pt-4 border-t-2 border-zinc-900">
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
                      className="flex items-center gap-1 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold shadow-[2px_2px_0px_rgba(0,0,0,0.4)] hover:bg-zinc-800 cursor-pointer"
                    >
                      Siguiente <ChevronRight size={15} />
                    </button>
                  ) : (
                    <button
                      onClick={finalizarSimulador}
                      className="px-5 py-2.5 border-2 border-zinc-900 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-[2px_2px_0px_rgba(0,0,0,0.4)] cursor-pointer"
                    >
                      Finalizar y Calificar
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-4">
                <h3 className="text-2xl font-black uppercase">¡SIMULACIÓN COMPLETADA!</h3>
                <p className="text-sm text-zinc-600">Resultados de {simActivo.titulo}</p>
                <div className="inline-block border-4 border-zinc-900 rounded-2xl px-8 py-5 bg-zinc-50 my-2 shadow-[4px_4px_0px_#18181b]">
                  <p className="text-xs font-mono text-zinc-500 font-bold">CALIFICACIÓN SOBRE 10</p>
                  <p className="text-5xl font-black mt-1">
                    {((simActivo.preguntas.filter((p, i) => esPreguntaCorrecta(p, respuestasUsuario[i])).length / simActivo.preguntas.length) * 10).toFixed(2)}
                  </p>
                </div>
                <div className="flex justify-center gap-3 pt-4">
                  <button
                    onClick={() => iniciarSimulador(simActivo, modoExamen)}
                    className="flex items-center gap-1.5 px-4 py-2.5 border-2 border-zinc-900 rounded-xl text-xs font-bold hover:bg-zinc-100 bg-white shadow-[2px_2px_0px_#18181b] cursor-pointer"
                  >
                    <RotateCcw size={14} /> Reintentar
                  </button>
                  <button
                    onClick={() => setVista('simuladores')}
                    className="px-5 py-2.5 border-2 border-zinc-900 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold shadow-[2px_2px_0px_rgba(0,0,0,0.4)] cursor-pointer"
                  >
                    Volver al Catálogo
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}