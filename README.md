# Inspección de campo Finca FRUTESA

Aplicación web instalable (PWA) para inspeccionar el cultivo de banano por sector y lote, **sin señal** y **sin enviar datos a ningún servidor**.

- Lista de chequeo de 42 puntos en 8 labores (labores culturales, protección de fruta, sanidad, malezas y nutrición, riego y drenaje, cosecha, empacadora, SST).
- Hallazgos con fotos, plan de mejora, entregable, responsable, fecha de cierre y seguimiento.
- Firmas en pantalla del supervisor general y del supervisor de campo, con huella de integridad.
- Tablero consolidado por sector y exportación a Excel (informe semanal y consolidado).

## Seguridad
- Los datos viven solo en el navegador del celular (IndexedDB), cifrados con AES-GCM 256 con una llave no exportable generada en el propio dispositivo.
- Política de seguridad de contenido (CSP) estricta: la app no puede conectarse a otros sitios. Sin analítica, sin CDNs, sin rastreo.
- Este repositorio contiene solo el código. **Ninguna inspección se sube aquí.**
- Copias de seguridad cifradas con una clave elegida por el usuario.

## Instalar en el celular
1. Abre la dirección de GitHub Pages en Chrome (Android) o Safari (iPhone) con internet.
2. Menú → "Agregar a la pantalla de inicio" / "Instalar app".
3. Desde ahí funciona sin conexión.
