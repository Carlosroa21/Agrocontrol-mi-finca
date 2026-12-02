# Especificación de Seguridad de Firestore — AgroControl

## 1. Invariantes de Datos
1. Todo documento pertenece exclusivamente a un productor (`ownerId == request.auth.uid`) con correo verificado (`email_verified == true`).
2. Ningún usuario puede leer, listar, crear, modificar o eliminar documentos de otro productor (`existing().ownerId == request.auth.uid`).
3. Las siembras (`cropCycles`) deben vincularse a un `plotId` existente cuyo propietario sea el mismo usuario autenticado.
4. Ninguna escritura puede omitir campos obligatorios, inyectar campos no autorizados ("Shadow Fields") ni exceder los límites de longitud definidos en `firebase-blueprint.json`.
5. Los campos `ownerId` y `createdAt` son inmutables tras su creación, y `createdAt`/`updatedAt` deben coincidir estrictamente con `request.time`.
6. Los datos personales de clientes (`customers`: teléfono, nombre, zona) están completamente aislados al propietario.
7. Los estados terminales (`cropCycles.status == 'finalizado'` y ventas totalmente cerradas `deliveryStatus == 'entregado' && paymentStatus == 'cobrado'`) quedan bloqueados contra alteraciones posteriores.

## 2. Payloads de Prueba ("Dirty Dozen")
1. **Identity Spoofing en Creación**: Crear lote con `ownerId: "otro-usuario-123"` -> `PERMISSION_DENIED`.
2. **Email No Verificado**: Intentar escribir con `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Crear cosecha con campo extra `approvedByAdmin: true` -> `PERMISSION_DENIED`.
4. **ID Poisoning**: Leer o crear documento con ID de 250 caracteres o caracteres inválidos (`../admin`) -> `PERMISSION_DENIED`.
5. **Orphaned CropCycle**: Crear siembra referenciando un `plotId` inexistente o perteneciente a otro usuario -> `PERMISSION_DENIED`.
6. **Client-Side Timestamp Forgery**: Crear venta con `createdAt` distinto de `request.time` -> `PERMISSION_DENIED`.
7. **Owner Mutation on Update**: Actualizar gasto intentando cambiar `ownerId` -> `PERMISSION_DENIED`.
8. **Immutable CreatedAt Tampering**: Actualizar inventario intentando modificar `createdAt` -> `PERMISSION_DENIED`.
9. **Value Type & Boundary Poisoning**: Enviar `quantity: -5` en cosecha o `notes` de 5,000 caracteres -> `PERMISSION_DENIED`.
10. **PII Cross-User Read**: Consultar `/customers/{id}` perteneciente a otro `ownerId` -> `PERMISSION_DENIED`.
11. **Unscoped List Query**: Ejecutar `getDocs(collection(db, 'sales'))` sin filtro `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
12. **Terminal State Bypass**: Intentar modificar monto o estado de una venta ya entregada y cobrada -> `PERMISSION_DENIED`.
