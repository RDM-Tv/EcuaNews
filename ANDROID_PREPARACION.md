# EcuaNews · Preparación Android (PWA/TWA)

Esta entrega deja la web mejor preparada para instalarse como PWA y empaquetarse después mediante Trusted Web Activity (TWA). No genera APK/AAB porque eso requiere elegir y configurar el identificador de paquete, firma/keystore, cuenta de Google Play y validar el dominio.

## Incluido
- Manifest con `start_url`, `scope`, `display: standalone`, iconos 192/512, categorías y accesos directos a Noticias, Resumen y Coberturas.
- Service worker v11 para invalidar la caché anterior y mantener el modo sin conexión.
- Diseño web responsive existente preservado.
- URL pública de EcuaNews como origen previsto para la futura TWA.

## Antes de generar Android
1. Confirmar dominio final HTTPS y que no cambiará.
2. Elegir `applicationId` definitivo, por ejemplo `ecuanews.ec` (verificar disponibilidad antes de usarlo).
3. Crear proyecto Android con Bubblewrap/TWA usando el dominio final.
4. Generar `assetlinks.json` con la huella SHA-256 del certificado de firma y publicarlo en `/.well-known/assetlinks.json`.
5. Probar navegación externa, enlaces profundos, modo sin conexión, permisos de notificación y comportamiento en Android 10+.
6. Crear y respaldar keystore; no incluirlo en repositorios ni ZIP públicos.
7. Generar AAB firmado y realizar pruebas internas antes de Play Store.

## Restricciones
Las notificaciones web requieren permiso y soporte del navegador; no se solicita permiso automáticamente. La experiencia offline depende de que el usuario haya visitado antes la web y de la caché disponible. La TWA no reemplaza las pruebas de un APK/AAB real.
