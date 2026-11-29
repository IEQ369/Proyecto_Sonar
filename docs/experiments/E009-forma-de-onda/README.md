# E009 — Forma de onda: decodificación y energía audible

**Estado:** ejecutado el 2026-11-29 · **Roadmap:** M3, E3-007 · **Alcance:**
simulación digital determinista. Mide la señal que genera el software; el
altavoz puede añadir distorsión propia.

## Pregunta

`generador_onda.js` permite senoidal, cuadrada, triangular y diente de sierra.
Con la misma energía, ¿alguna decodifica mejor que la senoidal? ¿Y cuánta
energía deja en la banda audible?

## Método

- Las cuatro formas se generan con `generarMuestrasOnda`, como en la
  aplicación, ajustando la amplitud para que todas tengan la misma energía
  (RMS 0,0707, la de una senoidal de amplitud 0,1).
- **Decodificación:** los 38 caracteres de V1 Clean con el receptor real, sin
  ruido y con ruido uniforme a varias SNR (5 repeticiones por carácter).
- **Energía audible:** FFT de 16 384 puntos de un tono de 18,5 a 22 kHz;
  energía por debajo de 18 kHz frente a la de la banda de datos.

Reproducir: `npm run experiment:e009`. Datos en
[results/latest.json](results/latest.json).

## Resultados — MEDIDO

Caracteres correctos de 190 a 48 kHz (en canal limpio, todas dan 38 de 38):

| Forma | −12,2 dB | −16,7 dB | −18,2 dB | −20,2 dB |
|---|---|---|---|---|
| Senoidal (la que usa la app) | 190 | 152 | 97 | 33 |
| Triangular | 190 | 148 | 87 | 21 |
| Cuadrada | 189 | 112 | 57 | 17 |
| Diente de sierra | 185 | 65 | 27 | 10 |

Energía que cae en la banda audible (< 18 kHz) para un tono de 20 kHz a 48 kHz:

| Forma | Energía audible | Componente audible más fuerte |
|---|---|---|
| Senoidal | ≈ 0 % (−155 dB) | — |
| Triangular | 2,3 % | 12 kHz, −20 dB respecto a la señal |
| Cuadrada | 18,3 % | 12 kHz, −14 dB |
| Diente de sierra | 36,4 % | 8 kHz, −9 dB |

1. **Ninguna forma decodifica mejor que la senoidal.** Con la misma energía,
   las demás reparten parte de ella fuera del tono que el receptor busca.
2. **Las formas no senoidales se vuelven audibles.** Sus armónicos superan
   Nyquist y se pliegan a frecuencias audibles: el tercer armónico de una
   cuadrada de 20 kHz (60 kHz) aparece a 12 kHz en audio de 48 kHz.
3. Ocurre igual a 44,1 kHz, con otras frecuencias de plegado.

## Interpretación — INFERIDO

La senoidal, que es la que usan hoy la aplicación, `/laboratorio/` y
`/archivos_v2/`, es la elección correcta para un canal que pretende no oírse.
`generarMuestrasOnda` calcula las otras formas muestra a muestra, sin limitar
su banda; si algún día se usan, habría que generarlas con un `OscillatorNode`
(que sí limita la banda) o filtrarlas, y medir de nuevo.

Por eso no se propone ningún cambio: el experimento confirma la decisión
actual y deja documentado el riesgo.

## Limitaciones

No modela la distorsión del altavoz, que también genera armónicos y productos
audibles con una senoidal pura a volumen alto. Eso solo se mide por aire.
