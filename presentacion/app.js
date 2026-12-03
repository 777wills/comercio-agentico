// Sustentación en Reveal.js (D154, D159): indicador de sección y acercamientos a los diagramas.

import Reveal from './node_modules/reveal.js/dist/reveal.mjs';
import Notas from './node_modules/reveal.js/dist/plugin/notes.mjs';

const SECCIONES = [
	['problema', 'Problema'],
	['alternativas', 'Alternativas'],
	['decision', 'Decisión'],
	['arquitectura', 'Arquitectura'],
	['evaluacion', 'Evaluación'],
	['costo', 'Costo de la seguridad'],
	['rubrica', 'Rúbrica y cierre']
];

// Cada lámina con data-seccion lleva su propio indicador: viaja con la lámina y sale en el PDF.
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

// ---------- Acercamientos ----------
// Un .lienzo contiene un SVG ancho; cada <span class="fragment" data-foco="x,y,w,h"> (fracciones
// del diagrama) acerca la vista a esa región y muestra el pie con el mismo data-paso.

function transformar(lienzo, foco) {
	const img = lienzo.querySelector('img');
	const W = lienzo.clientWidth;
	const H = lienzo.clientHeight;
	const razon = Number(lienzo.dataset.razon);
	const h = W / razon;
	// El SVG se maqueta a su tamaño natural y se reduce con la transformación: si se maquetara
	// pequeño, el navegador redondea el avance de cada letra y el texto se deforma al acercar.
	const ancho = Number(lienzo.dataset.ancho);
	const base = W / ancho;
	img.style.width = `${ancho}px`;
	img.style.height = `${ancho / razon}px`;
	if (!foco) {
		img.style.transform = `translate(0px, ${(H - h) / 2}px) scale(${base})`;
		return;
	}
	const [x, y, w, alto] = foco.split(',').map(Number);
	const s = Math.min(W / (w * W), H / (alto * h)) * 0.94;
	const tx = W / 2 - s * (x + w / 2) * W;
	const ty = H / 2 - s * (y + alto / 2) * h;
	img.style.transform = `translate(${tx}px, ${ty}px) scale(${s * base})`;
}

function actualizarLienzos(lamina) {
	if (!lamina) return;
	for (const lienzo of lamina.querySelectorAll('.lienzo')) {
		const focos = [...lamina.querySelectorAll('.focos .fragment')];
		const vistos = focos.filter((f) => f.classList.contains('visible'));
		const ultimo = vistos.at(-1);
		transformar(lienzo, ultimo?.dataset.foco || null);
		const paso = ultimo ? ultimo.dataset.paso : '0';
		for (const p of lamina.querySelectorAll('.pie-lienzo p')) {
			p.classList.toggle('visible', p.dataset.paso === paso);
		}
	}
}

// ---------- Video de la demostración ----------

function prepararVideo() {
	const video = document.querySelector('.video video');
	if (!video) return;
	video.addEventListener('loadeddata', () => {
		document.querySelector('.video .falta')?.remove();
	});
}

ponerIndicadores();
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
	transitionSpeed: 'default',
	backgroundTransition: 'fade',
	pdfSeparateFragments: false,
	showNotes: false,
	plugins: [Notas]
}).then(() => {
	// Vista inicial de todos los diagramas sin animación, para que no se vea un alejamiento al entrar.
	for (const lienzo of document.querySelectorAll('.lienzo')) {
		const img = lienzo.querySelector('img');
		img.style.transition = 'none';
		transformar(lienzo, null);
		void img.offsetWidth;
		img.style.transition = '';
	}
	if (document.documentElement.classList.contains('reveal-print')) return;
	actualizarLienzos(Reveal.getCurrentSlide());
	Reveal.on('slidechanged', (e) => actualizarLienzos(e.currentSlide));
	Reveal.on('fragmentshown', () => actualizarLienzos(Reveal.getCurrentSlide()));
	Reveal.on('fragmenthidden', () => actualizarLienzos(Reveal.getCurrentSlide()));
	Reveal.on('resize', () => actualizarLienzos(Reveal.getCurrentSlide()));
});
