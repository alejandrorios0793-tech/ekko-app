# EKKO — Control de transmisión para iglesias

EKKO controla OBS desde el computador o el celular. Con él puedes:

- poner intro y cierre animados;
- mostrar gráficos (predicador, prédica, versículos, avisos, redes);
- usar varias cámaras, o recortar una sola en varias tomas;
- mejorar el audio;
- transmitir a varias plataformas a la vez, incluidas las verticales;
- vigilar que todo esté bien durante el culto.

## 1. Instalación (una sola vez)

1. Instala **OBS Studio** desde https://obsproject.com y ábrelo una vez.
2. En OBS ve a *Herramientas → Ajustes del servidor WebSocket*. Activa **Habilitar servidor WebSocket**, pulsa **Mostrar información de conexión** y copia la contraseña.
3. Abre el instalador de EKKO (`EKKO-Setup`). Si Windows muestra un aviso, toca **Más información → Ejecutar de todas formas**.
4. Sigue el asistente de EKKO y pega la contraseña de OBS cuando la pida.

## Modo sencillo y modo técnico

La primera vez se abre un **asistente** que pide, paso a paso:

- el nombre y el logo de la iglesia;
- el PIN;
- la conexión con OBS;
- las cámaras;
- el micrófono del pastor;
- las plataformas donde se transmite.

Después EKKO muestra el **modo sencillo**, con botones grandes:

- **Empezar**;
- **Siguiente** (cada momento del culto);
- **Cámaras**, **Versículos** y **Textos**;
- **Terminar**.

Arriba siempre aparece una frase que dice qué hacer. Si un pasaje tiene varios versículos, se pasan uno a uno con **Anterior** y **Siguiente**; en el computador también sirven las flechas del teclado.

El **modo técnico** (abajo en la pantalla) tiene todas las opciones y no pide clave. El asistente se puede volver a abrir en *Ajustes*.

## Perfiles de evento

En **Culto → Perfil del evento** puedes guardar un perfil por tipo de evento (Culto dominical, Ayuno, Estudio bíblico, Jóvenes…).

| Lo que guarda un perfil | Lo que no guarda (cambia cada día) |
|---|---|
| Diseño y estilo de los gráficos | Prédica y predicador |
| Fondo de intro y cierre | Versículos |
| Intro y cierre con su música | Avisos |
| Orden del culto con sus cámaras y gráficos | Cámaras y audio |
| Automatizaciones | Plataformas y claves |
| Videos del evento | |
| Plantillas y fondo base del proyector | |

- **Usar** aplica el perfil al instante.
- Un perfil se puede guardar como **borrador**, duplicar, renombrar o borrar.
- En el modo sencillo, antes de empezar, aparece **"Evento de hoy"** para elegirlo con un toque.

## Proyección (videoproyector o TV)

Ver [PROYECCION.md](PROYECCION.md): letras, versículos, imágenes y videos en un segundo monitor, independiente de la transmisión.

## Estilos de los gráficos

Elegante, Sólido, Minimalista y **Moderno** (franjas inclinadas). Todos usan los colores del diseño de tu iglesia.

## 2. Preparar en modo técnico (opcional)

| Pestaña | Qué hacer |
|---|---|
| **Diseño y redes** | Nombre, logo (PNG transparente), colores, tipografía, esquina del logo y de las redes, redes sociales. |
| **Cámaras** | Agrega tus cámaras. Con **Dividir en 2 cámaras** recortas una sola cámara en dos tomas. Elige el perfil de imagen y pulsa **Aplicar en OBS**. |
| **Audio** | Ponle nombre a cada entrada ("Micrófono del pastor") y márcala como **Micrófono**. Activa **Mejorar voz**. |
| **Transmisión** | Agrega YouTube, Facebook, Instagram, TikTok… con su clave. Marca **Vertical** donde aplique. |
| **Intro y final** | Arma las pantallas de la intro (en bucle) y del cierre (una sola vez), incluidos videos. |

En OBS (*Ajustes → Salida*) se recomienda: 1920×1080, 30 fps, 6000 kbps CBR, fotograma clave cada 2 s, y codificador por hardware (NVENC) si lo tienes.

## 3. Cada culto

1. **Culto**: escribe la prédica y el predicador, busca los versículos (ej. `Juan 3:16-18`) y revisa el **Orden del culto**. Pulsa **Guardar culto** para reutilizarlo.
2. **Revisión**: haz la **prueba de red** y luego **Revisar todo**. Si lo necesitas, usa el **asistente de iluminación** y el **verificador de gráficos**.
3. **En vivo**: pulsa **Iniciar transmisión**. EKKO revisa todo, muestra la intro y sale en vivo. Luego avanza con **Siguiente** en el orden del culto o elige la cámara a mano (teclas 1–9).
4. Para terminar, pulsa **Finalizar**. EKKO pregunta si quieres poner el cierre. Si dices que sí, lo reproduce y corta la transmisión solo al acabar.

## 4. Desde el celular (Android)

- El celular debe estar en la **misma red Wi-Fi** que el PC.
- Ve a **Ajustes** en EKKO, escanea el código QR e ingresa el PIN.
- En Chrome abre el menú ⋮ y elige **Agregar a pantalla principal**. EKKO queda como una app.

## Cómo funciona

- **Gráficos**: OBS muestra la fuente de navegador `EKKO · Gráficos` (`http://127.0.0.1:7777/overlay.html`) encima de cada cámara. EKKO la crea sola.
- **Escenas**: EKKO crea en OBS escenas con el prefijo `EKKO ·`. Tus otras escenas no se tocan.
- **Multistream**: OBS envía una sola señal a EKKO (`rtmp://127.0.0.1:1935/live`). EKKO la reenvía a cada plataforma:
  - las horizontales se copian sin recodificar;
  - las verticales se recortan a 9:16 y se codifican con la GPU.
  - Si una plataforma se cae, EKKO reintenta solo.
- **Audio**: solo filtros nativos de OBS: supresión de ruido, nivelador, compresor y limitador.
- **Imagen**: filtros nativos de OBS de color y nitidez. Para reducir ruido de video hace falta una GPU NVIDIA RTX o el plugin gratuito *obs-shaderfilter*.
- **Biblia**: vienen incluidas la Reina-Valera 1909 (dominio público) y la Versión Biblia Libre (© 2025 Jonathan Gallagher, CC BY-SA 4.0), las dos de eBible.org, y funcionan sin internet. En *Ajustes → Biblias → Subir una Biblia* cada iglesia puede agregar la suya desde un archivo de MyBible, MySword, e-Sword, XML, USFM, JSON, CSV o texto. Ver `server/biblia/LICENCIAS.md`.
- **Datos**: la configuración está en `data/config.json`, los archivos en `data/media` y los cultos guardados en `data/sessions`.

Puertos que usa EKKO: **7777** (panel) y **1935** (RTMP local).

## Alabanzas del culto
- **Culto → Alabanzas de hoy**: busca por título o letra y agrega las canciones en orden. En **En vivo** solo salen esas; debajo hay un buscador para cualquier otra.
- **Estrofas**: en la barra del proyector (y en “Ver todas las estrofas” de la letra en el video) se abre una ventana con todas las diapositivas. Tocas una y sale; la ventana queda abierta. Las estrofas nunca pasan solas.
- **Diseño y redes → Letra de alabanza en la transmisión**: estilo y colores propios, tamaño del texto (se achica solo si la estrofa es larga), posición izquierda/centro/derecha y altura.
- Al quitar la letra del video también se quita del proyector si es la misma canción, y al revés.
- **Cultos guardados** se abren en una ventana con buscador, para que no llenen la pantalla.

## Abrir EKKO
- Usa el acceso directo **EKKO** del escritorio (o EKKO.vbs): abre EKKO sin la ventana negra, abre OBS y muestra el panel en su propia ventana.
- **EKKO.bat** hace lo mismo pero con la ventana de comandos visible, para revisar errores. El registro queda en data/logs/ekko.log.
- En **Ajustes → Que funcione solo** activas: abrir OBS solo, volver a abrir OBS si se cierra en pleno culto, y abrir EKKO al encender el computador. También están Reiniciar y Cerrar EKKO.
- En **Ajustes → Copia de seguridad** descargas todo en un .zip y lo restauras en otro computador. Al restaurar, lo anterior queda en la carpeta data-antes-de-restaurar.

## Instalador
- Para armarlo: `node scripts/build-installer.js` (necesita Inno Setup 6). Sale en **dist/EKKO-Setup-<versión>.exe**, con Node incluido.
- Instala para el usuario, sin pedir administrador, en %LOCALAPPDATA%ProgramsEKKO. Crea el acceso directo con el logo y, si se marca, abre EKKO al encender el computador.
- Para actualizar se instala la versión nueva encima: cierra EKKO solo y no toca la carpeta data.
- Al desinstalar pregunta si se borran también los datos (por defecto, No).

## Licencia
EKKO es un programa gratuito hecho por **PANCA STUDIO** ([panca.studio](https://panca.studio)).
Es software libre bajo la licencia **GNU GPL versión 3 o posterior** (ver el archivo LICENSE): puedes usarlo, compartirlo y modificarlo, y si distribuyes una versión modificada también debe ser libre y con la misma licencia.
