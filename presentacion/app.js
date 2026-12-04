// Sustentación en Reveal.js (D154, D159).
//
// Modelo de lámina: todo el contenido está visible desde el inicio; cada avance (fragmento
// invisible .marca) sube el «paso» de la lámina y resalta lo que se está explicando:
//   data-en="1 3"   → clase .enfocado en esos pasos; .atenuado en los demás pasos > 0
//   data-desde="2"  → clase .visto a partir de ese paso (marcas, chulos, sellos)
// Al entrar a una lámina se reinicia la clase .entrada (animaciones de llegada y contadores).

import Reveal from './node_modules/reveal.js/dist/reveal.mjs';
import Notas from './node_modules/reveal.js/dist/plugin/notes.mjs';

const SECCIONES = [
	['problema', 'Problema'],
	['alternativas', 'Alternativas'],
	['decision', 'Decisión'],
	['arquitectura', 'Arquitectura'],
	['evaluacion', 'Evaluación'],
	['costo', 'Costo'],
	['rubrica', 'Rúbrica y cierre'],
	['demo', 'Demostración']
];

const enPdf = () => document.documentElement.classList.contains('reveal-print');

function ponerIndicadores() {
	for (const lamina of document.querySelectorAll('.slides section[data-seccion]')) {
		const actual = SECCIONES.findIndex(([id]) => id === lamina.dataset.seccion);
		const barra = document.createElement('nav');
		barra.className = 'indicador';
		barra.setAttribute('aria-label', 'Sección de la exposición');
		SECCIONES.forEach(([, nombre], i) => {
			const paso = document.createElement('span');
			paso.className = 'paso' + (i < actual ? ' hecho' : i === actual ? ' actual' : '');
			paso.textContent = nombre;
			barra.append(paso);
		});
		lamina.prepend(barra);
	}
}

// Índices de escalonamiento para las animaciones de llegada (--i) en cada grupo .escalonar.
function escalonar() {
	for (const grupo of document.querySelectorAll('.escalonar')) {
		[...grupo.children].forEach((hijo, i) => hijo.style.setProperty('--i', i));
	}
	document
		.querySelectorAll('[data-orden]')
		.forEach((el) => el.style.setProperty('--i', el.dataset.orden));
}

function pasoDe(lamina) {
	return lamina.querySelectorAll('.marca.visible').length;
}

function aplicarPaso(lamina) {
	if (!lamina) return;
	const paso = pasoDe(lamina);
	lamina.dataset.paso = paso;
	for (const el of lamina.querySelectorAll('[data-en]')) {
		const activo = el.dataset.en.split(/\s+/).map(Number).includes(paso);
		el.classList.toggle('enfocado', activo);
		el.classList.toggle('atenuado', paso > 0 && !activo);
	}
	for (const el of lamina.querySelectorAll('[data-desde]')) {
		el.classList.toggle('visto', paso >= Number(el.dataset.desde));
	}
	for (const p of lamina.querySelectorAll('.pie [data-paso]')) {
		p.classList.toggle('visible', p.dataset.paso.split(/\s+/).map(Number).includes(paso));
	}
}

// ---------- Contadores ----------
// <span class="contar" data-hasta="186.35" data-decimales="2">186,35</span>: el HTML ya trae el
// valor final (lo que sale en el PDF); al entrar a la lámina cuenta desde cero.

const formato = (v, d) =>
	v.toLocaleString('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });

function contar(lamina) {
	for (const el of lamina.querySelectorAll('.contar')) {
		const hasta = Number(el.dataset.hasta);
		const d = Number(el.dataset.decimales || 0);
		const demora = Number(el.dataset.demora || 0);
		const dur = 1300;
		const t0 = performance.now() + demora;
		const avanzar = (t) => {
			const x = Math.min(1, Math.max(0, (t - t0) / dur));
			const e = 1 - Math.pow(1 - x, 3);
			el.textContent = formato(hasta * e, d);
			if (x < 1) requestAnimationFrame(avanzar);
		};
		el.textContent = formato(0, d);
		requestAnimationFrame(avanzar);
	}
}

// Reinicia las animaciones de llegada y las de SMIL (partículas) de la lámina.
function entrar(lamina) {
	if (!lamina) return;
	lamina.classList.remove('entrada');
	void lamina.offsetWidth;
	lamina.classList.add('entrada');
	contar(lamina);
	for (const svg of lamina.querySelectorAll('svg.vivo')) {
		try {
			svg.setCurrentTime(0);
		} catch {
			/* sin SMIL */
		}
	}
	aplicarPaso(lamina);
}

// ---------- Video de la demostración ----------

function prepararVideo() {
	const video = document.querySelector('.video video');
	if (!video) return;
	// En el PDF el video no se dibuja: se imprime su imagen de portada.
	if (/print-pdf/.test(location.search) && video.poster) {
		const img = document.createElement('img');
		img.src = video.poster;
		img.alt = 'CotIA: recomendación de la consulta en vivo';
		img.addEventListener('load', () => document.querySelector('.video .falta')?.remove());
		video.replaceWith(img);
		return;
	}
	video.addEventListener('loadeddata', () => document.querySelector('.video .falta')?.remove());
}

ponerIndicadores();
escalonar();
prepararVideo();
window.Reveal = Reveal; // para depurar y para las capturas automáticas

Reveal.initialize({
	width: 1280,
	height: 720,
	margin: 0.03,
	center: false,
	hash: true,
	controls: false,
	progress: true,
	slideNumber: false,
	transition: 'fade',
	backgroundTransition: 'fade',
	pdfSeparateFragments: false,
	showNotes: false,
	plugins: [Notas]
}).then(() => {
	if (enPdf()) {
		document.querySelectorAll('[data-desde]').forEach((el) => el.classList.add('visto'));
		return;
	}
	entrar(Reveal.getCurrentSlide());
	Reveal.on('slidechanged', (e) => entrar(e.currentSlide));
	Reveal.on('fragmentshown', () => aplicarPaso(Reveal.getCurrentSlide()));
	Reveal.on('fragmenthidden', () => aplicarPaso(Reveal.getCurrentSlide()));
});
