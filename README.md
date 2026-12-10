# EKKO

Programa gratuito para que una iglesia transmita el culto en vivo. Funciona en Windows, encima de [OBS Studio](https://obsproject.com/es), y se maneja con botones grandes desde el computador o desde el celular.

**Página y descarga:** [panca.studio/ekko](https://panca.studio/ekko)

## Qué hace

- Modo sencillo para voluntarios: Empezar, Siguiente y Terminar.
- Versículos, predicador, prédica, avisos y redes en pantalla.
- Letra de alabanzas en el video y en el proyector.
- Varias cámaras, o una sola recortada en varias tomas.
- Varias plataformas a la vez, incluidas las verticales.
- Intro y cierre animados, y avisos si algo falla.
- Dos Biblias incluidas, y cada iglesia puede subir la suya.

## Qué se necesita

- Windows 10 u 11 de 64 bits.
- OBS Studio 28 o más nuevo.
- Una cámara e internet estable.

## Instalar

1. Instala OBS Studio.
2. Descarga el instalador de EKKO y ábrelo. Como EKKO no tiene firma digital, Windows puede mostrar un aviso: toca **Más información → Ejecutar de todas formas**. Descárgalo solo desde los enlaces de esta página.
3. Sigue el asistente. La guía completa está en [LEEME.md](LEEME.md).

Para controlarlo desde el celular, escanea el código que aparece en **Ajustes**. No hay que instalar ninguna aplicación.

## Trabajar con el código

Necesitas Node.js 24 y OBS.

```bash
npm install
npm start
```

El panel abre en `http://localhost:7777`. El instalador se arma con `node scripts/build-installer.js --publico` y necesita Inno Setup 6.

La conexión con la cuenta de YouTube usa una llave de Google que no está en este repositorio. Sin ella, esa parte no aparece y se transmite con la clave de transmisión. Para usar la tuya, guárdala como `server/google-oauth.json` (tipo «App de escritorio»).

## Privacidad

Los datos de cada iglesia quedan en su computador. PANCA no tiene un servidor que los reciba. Detalle en [panca.studio/privacidad](https://panca.studio/privacidad#ekko).

## Licencia

EKKO es software libre bajo la [GNU GPL versión 3 o posterior](LICENSE). Hecho por [PANCA STUDIO](https://panca.studio). El nombre y el logo de EKKO no hacen parte de esa licencia.

Las Biblias incluidas tienen su propia licencia: ver [server/biblia/LICENCIAS.md](server/biblia/LICENCIAS.md). El instalador incluye Node.js y [FFmpeg](https://ffmpeg.org) (GPL).
