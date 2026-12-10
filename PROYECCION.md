# EKKO · Proyección

Segunda salida visual para el **videoproyector o el televisor de la iglesia**: letras de canciones, versículos, anuncios, imágenes, videos y cuenta regresiva. Es **independiente de la transmisión**: lo que se ve en el proyector y lo que va a YouTube o Facebook pueden ser cosas distintas al mismo tiempo.

## Cómo funciona

- EKKO detecta los monitores con Windows y abre una ventana propia de **Microsoft Edge** (o Chrome si no hay Edge) en modo pantalla completa sobre el monitor elegido. Esa ventana muestra `http://127.0.0.1:7777/projection.html`.
- La ventana usa un perfil de navegador aparte (`data/projector-browser`), así no se mezcla con tu navegador normal.
- Las diapositivas llegan por WebSocket: la página **no se recarga** al cambiar de diapositiva y **no roba el foco** del operador. Solo se reemplaza lo que cambió, con una transición suave. El fondo se mantiene entre diapositivas, así un video de fondo no se reinicia.
- **No usa OBS**: no crea ni cambia escenas, fuentes, claves ni salidas. La transmisión sigue igual al abrir, cerrar o cambiar el proyector.
- Si se quiere la letra también en la transmisión, se puede agregar a mano en OBS una fuente de navegador con `http://127.0.0.1:7777/projection.html`. EKKO no lo hace solo.

## Qué afecta a qué

| Acción | Proyector | Transmisión |
|---|---|---|
| Preparar, mostrar, siguiente, anterior | ✔ | — |
| Pantalla negra, recuperar | ✔ | — |
| Plantillas de proyección (fondo, letra, colores, márgenes) | ✔ | — |
| Abrir o cerrar el proyector | ✔ | — |
| Editar versículos, avisos o el nombre y logo de la iglesia | ✔ (el contenido se actualiza) | ✔ (porque son los mismos datos) |
| Gráficos, cámaras, logo y lower thirds de la transmisión | — | ✔ |

Lo único compartido son los **datos**: versículos, avisos, biblioteca de medios y nombre y logo de la iglesia. Las **salidas visuales** son totalmente independientes.

## Uso

1. **Proyección → elige la pantalla** del proyector (por ejemplo "Pantalla 1 · derecha") y toca **Abrir proyector**. Si no tienes un segundo monitor, usa **Ventana de prueba**: abre una ventana pequeña.
2. **Forma rápida, al estilo Holyrics:**
   - Toca una canción, un versículo o una imagen (se agrega sola a la lista).
   - En el centro aparecen **todas sus diapositivas**, incluidos los coros repetidos.
   - **Toca una y sale en el proyector.** Si el proyector estaba cerrado, se abre solo.
   - Luego usa **Siguiente / Anterior**.
   - Si prefieres preparar sin mostrar, cambia "Al tocar una diapositiva" a **Solo preparar**.
   - **Fondo** (arriba de las diapositivas) le pone a esa canción su propio fondo: color, degradado, degradado animado, imagen o video.
3. **Biblioteca (izquierda):**
   - **Canciones:** crear, editar, buscar por título o letra, favoritas, categorías e importar `.txt`.
   - **Versículos:** son los mismos de Culto; también puedes buscar una cita y agregarla.
   - **Imágenes y Videos:** la biblioteca de EKKO, sin copias.
   - **Otros:** diapositiva de texto, anuncios, cuenta regresiva y pantalla de espera.
   - Toca **+ Lista** para agregar a la **Lista del culto**.
3. **Toca un elemento de la lista** para **prepararlo**: aparece en "Preparado (no se ve todavía)". Elige la diapositiva en la tira.
4. **Mostrar en el proyector** lo pasa a la pantalla. **Siguiente** y **Anterior** avanzan; al final de una canción pasan al siguiente elemento de la lista.
5. **Pantalla negra** oculta todo. **Volver a mostrar** o **Recuperar última** lo devuelve, incluso después de reiniciar EKKO.
6. **Plantillas:** fondo (color, degradado, imagen o video), letras, tamaño, alineación, posición, colores, márgenes, sombra, contorno, mayúsculas y transición. Cada elemento de la lista puede usar una plantilla distinta.

**Atajos en el computador** (en la pantalla Proyección):

| Tecla | Acción |
|---|---|
| Av Pág, Espacio o Shift+→ | Siguiente |
| Re Pág o Shift+← | Anterior |
| B | Pantalla negra |
| Enter | Mostrar lo preparado |

**Modo sencillo:** el botón **Proyector** abre la lista con botones grandes de Anterior y Siguiente y Pantalla negra.

### Canciones

- Cada canción tiene **secciones** (Estrofa, Coro, Pre-coro, Puente, Final) y un **orden al proyectar**, por ejemplo Estrofa 1 → Coro → Estrofa 2 → Coro.
- Una **línea en blanco** dentro de la letra crea una nueva diapositiva. Si un bloque tiene más de 4 líneas, se parte solo (ajustable en `settings.linesPerSlide` de `data/projection.json`).
- **Importar .txt:** título en la primera línea y `Autor:` opcional. Las secciones se marcan con `[Coro]`, `[Estrofa 1]` o `Coro:`. Para varias canciones en un archivo, sepáralas con una línea `===`.
- EKKO **no descarga letras de internet**. Importa solo canciones que la iglesia tenga derecho a usar, por ejemplo con licencia CCLI o de dominio público.

**Importar desde otros programas.** EKKO detecta el formato solo. Se pueden elegir varios archivos a la vez.

| Programa | Qué archivo importar |
|---|---|
| **OpenLP** | En OpenLP, *Exportar canciones* en formato **OpenLyrics** (`.xml`). EKKO toma título, autores, secciones y orden. No lee directamente la base de datos de OpenLP. |
| **OpenLyrics** | Archivos `.xml` del estándar abierto OpenLyrics. |
| **OpenSong** | Los archivos de canción de la carpeta `Songs` (XML, normalmente sin extensión). Toma secciones `[V1]`, `[C]` y el orden de *presentation*; ignora acordes y comentarios. |
| **CCLI SongSelect** | Con la licencia de la iglesia, descarga la canción como **texto** (`.txt`) o **`.usr`** y súbela. |

CCLI no ofrece una conexión directa abierta: su API es solo para socios de CCLI, así que la importación es por archivo.

### Letras en la transmisión

Además del proyector, la letra puede ir **en la transmisión** con un diseño propio: centrada abajo, con una nota musical y el nombre de la canción, distinta a los títulos y versículos.

- **Dónde está:** En vivo → pestaña **Alabanzas** (en el modo sencillo, el botón **Alabanzas**). Se pasa con Siguiente/Anterior, igual que los versículos.
- **Seguir al proyector:** con esta opción, la letra de la transmisión avanza sola junto con la del proyector. Viene apagada, porque las dos salidas son independientes.

### Fondo base y fondos animados

- **Fondo base** (botón en Proyección): es lo que se ve cuando no hay nada proyectado, en lugar de negro. Puede ser degradado animado, degradado, color, una foto o **fotos en secuencia** (con tiempo ajustable), con el logo de la iglesia encima si quieres.
- **Pantalla negra:** sigue disponible para cuando la pidas.
- **Quitar contenido:** vuelve al fondo base.
- **Plantillas:** también pueden usar el **degradado animado**, que se mueve suave y consume pocos recursos.

### Versículos

Son los mismos de Culto, con la referencia y el texto guardados por separado. La búsqueda usa la Biblia en línea que ya tenía EKKO (bolls.life; RV1960, NTV, LBLA, PDT, RV2004, BTX3), y cada capítulo consultado se guarda para usarlo sin internet. Revisa que la iglesia pueda proyectar la versión elegida. También se puede escribir un versículo a mano en Culto.

Un pasaje con varios versículos se proyecta uno por diapositiva. Un versículo largo se parte por frases.

### Formatos

| Tipo | Formatos |
|---|---|
| Imágenes | JPG, PNG, WebP, GIF |
| Videos | MP4 (H.264 + AAC) o WebM |

Otros formatos, como MOV con códecs raros o HEVC, pueden no reproducirse. EKKO avisa al operador y la proyección sigue funcionando. Los videos suenan por la salida de audio del computador; se puede silenciar cada video desde la lista.

## Datos que se guardan

Se guardan en `data/projection.json`:

- canciones;
- plantillas;
- listas del culto;
- pantalla elegida;
- última diapositiva.

Los medios **no se copian**: se usan los de `data/media`. Las plantillas nuevas que traigan versiones futuras se agregan solas, sin borrar las que ya modificaste.

## Monitores

- La lista de pantallas viene de Windows. El botón ⟳ la actualiza.
- EKKO no deja abrir el proyector en pantalla completa sobre la **pantalla principal** (la del operador) cuando hay más de una. Para eso está la Ventana de prueba.
- Mientras el proyector está abierto, EKKO revisa los monitores cada 8 segundos. Si se desconecta el del proyector, **cierra la ventana** para que no caiga sobre la pantalla del operador, y avisa. Cuando el monitor vuelve, **la reabre sola**.
- Si alguien cierra la ventana por accidente, basta con tocar **Abrir proyector**: la diapositiva actual se recupera sola. No hay que reiniciar OBS ni la transmisión.

## Pruebas realizadas (14 oct 2026)

Hechas en este computador, que tiene 3 monitores de 1920×1080:

- **Flujo completo por la API:** crear canción, lista, preparar, mostrar, siguiente y anterior (incluido el paso a otro elemento), pantalla negra y recuperar. El proyector **no recibe nada al preparar**, solo al mostrar.
- **Ventana real en el monitor derecho (Pantalla 1):** quedó exactamente en x=1920, y=-117, de 1920×1080, en pantalla completa y **sin quedar en primer plano**, es decir, sin robar el foco. Al pedir abrirla otra vez no se duplicó. Al cerrarla no quedó ningún proceso.
- **Transmisión:** la escena de OBS, el estado de transmisión y el diseño de los gráficos quedaron **iguales** antes y después de usar la proyección.
- **Persistencia:** la lista y las plantillas se conservaron tras reiniciar EKKO, y "Recuperar última" volvió a mostrar la diapositiva.
- **Medio ausente:** un video que no existe mostró el aviso al operador sin bloquear; "Siguiente" siguió funcionando.
- **Funciones existentes:** gráficos, Biblia y lista de comprobación siguen respondiendo.

**No probado físicamente:** desconectar el cable del monitor del proyector. La lógica de cierre y reapertura existe, pero se probó sin desenchufar un monitor real.

## Probar con un segundo monitor real

1. Conecta el proyector o TV y configúralo en Windows como **Extender** (no Duplicar).
2. En EKKO, ve a **Proyección → ⟳** para buscar pantallas, elige la del proyector y toca **Abrir proyector**.
3. Agrega una canción o un texto a la lista, tócalo y luego **Mostrar en el proyector**. Prueba Siguiente, Pantalla negra y Recuperar.
4. Mientras tanto, revisa que OBS siga transmitiendo igual.
