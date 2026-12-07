# custom-diffu

App de VTEX IO (`rougeb2car.custom-diffu`) con componentes custom para el tema de Rouge.

## Bloques

### `carrusel-shorts`

Carrusel de YouTube Shorts. Cada tarjeta une un Short con el primer producto de una colección, con precio y botón para agregar al carrito.

Uso en el tema (`manifest.json` del tema: `"rougeb2car.custom-diffu": "0.x"`):

```jsonc
"carrusel-shorts#home": {
  "props": {
    "titulo": "Descubrí los universos de Versace",
    "subtitulo": "Conocé nuestros productos en acción",
    "shorts": [
      { "video": "https://www.youtube.com/shorts/VA2YOieNCOo", "coleccion": "3519" }
    ]
  }
}
```

| Prop | Tipo | Descripción |
|---|---|---|
| `titulo` | string | Título del carrusel |
| `subtitulo` | string | Texto debajo del título |
| `shorts` | array | Lista de `{ video, coleccion, portada? }` |
| `shorts[].video` | string | URL del Short (acepta `/shorts/`, `youtu.be`, `watch?v=`) |
| `shorts[].coleccion` | string | ID de colección; se muestra su primer producto |
| `shorts[].portada` | string | Imagen opcional que reemplaza la miniatura de YouTube |

## Desarrollo

```
vtex use <workspace>
vtex link
```
