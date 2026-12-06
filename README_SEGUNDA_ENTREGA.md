# EcuaNews — Frontend, segunda entrega

Se conserva la interfaz existente. La sección Servicios → Indicadores ahora presenta un estado de frescura por tarjeta y la hora de última verificación devuelta por la API.

La fecha de verificación corresponde a la consulta realizada por EcuaNews; no debe interpretarse como fecha de publicación oficial del indicador. Los estados dependen de los umbrales que calcula el backend 3.2.0.

Para ver la mejora, despliega este frontend junto con el backend de la segunda entrega. Si solo se actualiza el frontend, el servidor anterior no incluirá `estado_frescura` ni `edad_horas` y las tarjetas mostrarán el estado de dato no verificado.
