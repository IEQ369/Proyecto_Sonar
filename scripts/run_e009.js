// E009 — Forma de onda (roadmap: E3-007). Compara senoidal, cuadrada,
// triangular y diente de sierra con la misma energía: cuánto se decodifica
// y cuánta energía cae en la banda audible por armónicos y aliasing.
import { guardarResultado, importarEnSilencio } from './experimento_util.js';

const c = await importarEnSilencio(
    '../src/web/static/js/simulacion/caracterizacion.js'
);
const { generarMuestrasOnda } = await import('../src/web/static/js/generador_onda.js');

const FORMAS = ['sine', 'square', 'triangle', 'sawtooth'];
const NOMBRES = {
    sine: 'senoidal', square: 'cuadrada', triangle: 'triangular', sawtooth: 'diente de sierra'
};
const RMS_OBJETIVO = 0.1 / Math.SQRT2; // la de una senoidal de amplitud 0,1
const AMPLITUD_RUIDO = 0.05;
const LIMITE_AUDIBLE_HZ = 18000;
const FRECUENCIAS_ESPECTRO = [18500, 19600, 20000, 21000, 22000];

function rms(muestras) {
    let suma = 0;
    for (const muestra of muestras) suma += muestra * muestra;
    return Math.sqrt(suma / muestras.length);
}

/** Amplitud de pico que da a cada forma la misma energía que la senoidal. */
function amplitudEquivalente(tipo, sampleRate) {
    const unidad = generarMuestrasOnda({
        frecuencia: 19000, duracion: 0.2, tipo, amplitud: 1, sampleRate, fadeTime: 0
    });
    return RMS_OBJETIVO / rms(unidad);
}

/**
 * Reparte la energía de un tono entre la banda de datos (≥ 18 kHz) y la banda
 * audible (< 18 kHz), con una FFT larga y ventana Blackman.
 */
function repartoDeEnergia(tipo, frecuenciaHz, sampleRate) {
    const fftSize = 16384;
    const muestras = generarMuestrasOnda({
        frecuencia: frecuenciaHz,
        duracion: fftSize / sampleRate,
        tipo,
        amplitud: amplitudEquivalente(tipo, sampleRate),
        sampleRate,
        fadeTime: 0
    });
    const magnitudes = c.calcularMagnitudes(muestras, { fftSize });
    const binHz = sampleRate / fftSize;
    let audible = 0;
    let datos = 0;
    let picoAudible = { frecuenciaHz: null, potencia: 0 };

    for (let bin = 1; bin < magnitudes.length; bin++) {
        const potencia = magnitudes[bin] ** 2;
        const hz = bin * binHz;

        if (hz < LIMITE_AUDIBLE_HZ) {
            audible += potencia;
            if (hz >= 20 && potencia > picoAudible.potencia) {
                picoAudible = { frecuenciaHz: hz, potencia };
            }
        } else {
            datos += potencia;
        }
    }

    const db = (valor) => Number((10 * Math.log10(valor)).toFixed(1));
    const total = audible + datos;

    return {
        frecuenciaHz,
        energiaAudiblePorcentaje: Number((100 * audible / total).toFixed(2)),
        audibleRespectoADatosDb: audible > 0 ? db(audible / datos) : null,
        componenteAudibleMasFuerteHz: picoAudible.frecuenciaHz === null
            ? null
            : Math.round(picoAudible.frecuenciaHz),
        componenteAudibleMasFuerteDb: picoAudible.potencia > 0
            ? db(picoAudible.potencia / datos)
            : null
    };
}

const formas = {};

for (const tipo of FORMAS) {
    formas[tipo] = { nombre: NOMBRES[tipo], porTasa: {} };

    for (const sampleRate of [48000, 44100]) {
        const amplitud = amplitudEquivalente(tipo, sampleRate);
        const decodificacion = [1, 0.1, 0.06, 0.05, 0.04].map((ganancia) => {
            const m = c.medirSistema('v1-clean', {
                sampleRate,
                tipo,
                amplitud,
                ganancia,
                amplitudRuido: ganancia === 1 ? 0 : AMPLITUD_RUIDO,
                repeticiones: ganancia === 1 ? 1 : 5
            });
            return {
                ganancia,
                snrDb: ganancia === 1
                    ? null
                    : Number((20 * Math.log10(RMS_OBJETIVO * ganancia / (AMPLITUD_RUIDO / Math.sqrt(3)))).toFixed(1)),
                correctos: m.correctos,
                total: m.total,
                tasaErrorSimbolo: m.tasaErrorSimbolo
            };
        });

        formas[tipo].porTasa[sampleRate] = {
            amplitudDePico: Number(amplitud.toFixed(4)),
            decodificacion,
            espectro: FRECUENCIAS_ESPECTRO
                .filter((hz) => hz < sampleRate / 2)
                .map((hz) => repartoDeEnergia(tipo, hz, sampleRate))
        };
    }
}

const informe = {
    schemaVersion: 1,
    experimentId: 'E009',
    titulo: 'Forma de onda: decodificación y energía audible',
    alcance: 'Simulación digital determinista. Mide la señal que genera el '
        + 'software; el altavoz puede añadir distorsión propia.',
    configuracion: {
        rmsComun: Number(RMS_OBJETIVO.toFixed(4)),
        amplitudRuido: AMPLITUD_RUIDO,
        limiteAudibleHz: LIMITE_AUDIBLE_HZ,
        fftEspectro: 16384
    },
    formas
};
const ruta = guardarResultado(
    'docs/experiments/E009-forma-de-onda/results/latest.json',
    informe
);

console.log('E009 — forma de onda con la misma energía');
for (const [tipo, forma] of Object.entries(formas)) {
    for (const [tasa, r] of Object.entries(forma.porTasa)) {
        console.log(`  ${forma.nombre.padEnd(16)} ${tasa} Hz | `
            + r.decodificacion.map((d) => `${d.snrDb ?? 'limpio'}:${d.correctos}/${d.total}`).join(' ')
            + ' | audible: ' + r.espectro.map((e) => `${e.frecuenciaHz / 1000}k→${e.energiaAudiblePorcentaje}%@${e.componenteAudibleMasFuerteHz}`).join(' '));
    }
}
console.log(`Resultado: ${ruta}`);
