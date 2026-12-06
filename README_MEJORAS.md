# EcuaNews frontend — entrega de transformación integral

Se conserva la página principal, la identidad visual, los módulos y el panel existentes.

## Mejoras incluidas
- Protección CSP en la página y panel, compatible con los scripts inline y las dependencias HTTPS existentes.
- Endpoint del panel fijado al backend oficial para impedir exfiltración del token mediante `?api=`.
- Control de concurrencia en la carga de noticias para impedir que respuestas atrasadas reemplacen filtros más recientes.
- Service worker limitado a borrar cachés antiguas propias (`ecuanews-*`), sin afectar cachés de otras aplicaciones del mismo origen.
- Versión de caché renovada para invalidar recursos previos y orientación PWA adaptable.

## Publicación
Sube el contenido de esta carpeta al repositorio GitHub Pages conservando las rutas y archivos existentes. El backend debe estar desplegado y su variable `CORS_ORIGINS` debe incluir el origen exacto `https://rdm-tv.github.io`.
