# Experimentos reproducibles de SONAR

Esta carpeta conserva la relación entre una pregunta de investigación, la
configuración utilizada, las pruebas ejecutadas y la conclusión obtenida.

Cada experimento debe incluir como mínimo:

```text
identificador y estado
pregunta e hipótesis
alcance y exclusiones
configuración reproducible
entradas y salidas esperadas
métricas y condición de aprobación
resultados observados
interpretación y limitaciones
```

## Regla de evidencia

Una expectativa no es un resultado. Los documentos deben distinguir:

```text
DEFINIDO   → forma parte del contrato
MEDIDO     → fue producido por una prueba ejecutada
INFERIDO   → explicación razonable todavía no aislada experimentalmente
PENDIENTE  → aún no fue comprobado
```

Los resultados pequeños y deterministas pueden almacenarse como JSON o CSV.
No se guardarán grandes colecciones de audio sin justificar su utilidad y su
costo para el repositorio.

## Índice

- [E001 — Baseline reproducible de mensajes](E001-baseline-mensajes/README.md)
- [E002 — Baseline lógico de archivos](E002-baseline-archivos/README.md)
- [E003 — Regiones de decisión de V1 Clean](E003-regiones-decision/README.md)
- [E004 — Robustez: atenuación, duración y muestreo](E004-robustez-canal/README.md)
- [E005 — V1 Clean frente al mapa candidato V2-A](E005-mapa-candidato-v2/README.md)
- [E006 — Tamaño de FFT y zona muerta](E006-fft-y-zona-muerta/README.md)
- [E007 — Primera medición física: tonos aislados](E007-medicion-fisica/README.md) — herramienta lista; medición por aire pendiente
- [E008 — Protocolo de archivos V2 de extremo a extremo](E008-archivos-v2/README.md)
- [E009 — Forma de onda: decodificación y energía audible](E009-forma-de-onda/README.md)

E003 a E006, E008 y E009 guardan resultados sin fecha ni versión de Node: la misma
versión del código produce el mismo archivo, y CI falla si no coinciden.
Ejecutar todos: `npm run experiments`.
