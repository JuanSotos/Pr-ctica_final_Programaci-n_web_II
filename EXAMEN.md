## Qué detecté

El modelo `DeliveryNote.js` (línea 25) declara un campo `deleted: { type: Boolean, default: false }` y un índice compuesto `{ company: 1, deleted: 1 }` (línea 30), lo que indica que la arquitectura fue diseñada para soft delete. Sin embargo, el controlador `deliverynote.controller.js` (línea 96) usa `findOneAndDelete()`, que elimina el documento físicamente de la colección. Esto hace que el campo `deleted` y el índice compuesto sean completamente inútiles: nunca se marcan documentos como `deleted: true`, porque se eliminan antes de poder hacerlo.

## Cómo lo arreglé

Reemplacé `findOneAndDelete({ _id, company })` por `findOneAndUpdate({ _id, company, deleted: false }, { deleted: true }, { new: true })`. Ahora el endpoint DELETE no borra el documento de MongoDB, sino que marca su campo `deleted` como `true`. El resto de endpoints (listado, detalle, PDF) ya filtraban por `deleted: false`, así que el albarán "borrado" deja de aparecer en la API pero sigue existiendo en la base de datos para auditoría.

## Por qué mi solución es correcta

1. **Auditoría**: En un sistema multi-tenant donde se generan PDFs de albaranes, el soft delete preserva el historial completo. Si un auditor o el cliente necesita verificar un albarán que se generó y luego se "eliminó", el documento sigue disponible en la base de datos con toda su información intacta.

2. **Integridad referencial**: Los albaranes están referenciados por `_id` desde otros documentos (proyectos, clientes) y desde PDFs generados. Si se borra físicamente un albarán, cualquier `populate()` que intente resolver esa referencia devolverá `null`, rompiendo la cadena de datos. Con soft delete, el documento sigue existiendo y las referencias siguen siendo válidas.

3. **Reversibilidad**: El soft delete permite deshacer un borrado accidental simplemente cambiando `deleted` de `true` a `false`. Con hard delete, el documento desaparece permanentemente y no hay forma de recuperarlo sin un backup de la base de datos.

## Respuestas a las preguntas socráticas

1. Si un albarán se borra físicamente con `findOneAndDelete` y luego otra ruta intenta hacer `populate` de ese albarán desde un proyecto, Mongoose devuelve `null` en el campo del albarán porque el documento ya no existe en la colección. Esto puede causar errores en el frontend o en la lógica de negocio que no espera valores nulos. Si se hubiera hecho soft delete, el `populate` resolvería correctamente al documento (que sigue existiendo con `deleted: true`), manteniendo la integridad de los datos. La diferencia es crucial en sistemas donde múltiples entidades referencian albaranes.

2. No, no tiene sentido tal como está implementado. El campo `deleted` en el modelo nunca llega a valer `true` porque `findOneAndDelete` elimina el documento antes de que se pueda marcar. Actualmente, el campo `deleted` solo sirve como filtro en los endpoints de lectura (`listDeliveryNotes`, `getDeliveryNote`, `downloadDeliveryNotePdf`), pero es redundante porque todos los documentos tienen `deleted: false` (los que tendrían `true` ya fueron eliminados físicamente). Es código muerto que solo genera confusión.

3. Con hard delete (`findOneAndDelete`), MongoDB usa el índice compuesto `{ company: 1, deleted: 1 }` en las consultas de lectura que filtran por `{ company, deleted: false }`, pero el componente `deleted` del índice es inútil porque todos los documentos vivos tienen `deleted: false`. Si se implementara soft delete correctamente, el índice sería fundamental: permitiría a MongoDB filtrar eficientemente entre documentos activos y borrados para una misma compañía, optimizando consultas como "dame todos los albaranes activos de esta empresa" sin hacer un collection scan.

4. Si un albarán se borra físicamente antes de ser firmado, cuando el sistema intenta responder "¿cuántos albaranes sin firmar hay este mes?", ese albarán simplemente no aparece en el conteo: el sistema respondería con un número menor al real, dando información incorrecta. Con soft delete, el albarán borrado seguiría en la base de datos con `deleted: true`, y una consulta administrativa podría incluirlo en el conteo (filtrando por `deleted: true` y ausencia de firma), dando una respuesta completa y precisa del histórico real.

5. El comportamiento observable que cambia es que el documento ya no desaparece de la colección MongoDB después del DELETE. Con `findOneAndDelete`, un `DeliveryNote.findById(id)` posterior devuelve `null`. Con `findOneAndUpdate({ deleted: true })`, el mismo `findById(id)` devuelve el documento con `deleted: true`. Un test puede detectar esta diferencia consultando directamente el modelo con `findById` y verificando que el documento existe y que su campo `deleted` es `true`, en lugar de verificar que ha desaparecido completamente.

## Proceso

Tiempo total invertido: 20 horas
Herramientas usadas: Visual Studio Code, Node.js, Express 5, Mongoose, MongoDB Atlas, Jest, Supertest, PDFKit, Zod, Docker, Git/GitHub
