# Branch: feat/workflow-in-app

## Description

Implementar feedback in-app del MVP en formato toast, sin Firebase.

## Objetivo

Cuando un workflow se dispare y tenga destinatarios `in-app`, mostrar feedback local en la UI como toast.

## Alcance DB

- No agregar persistencia adicional para este canal.
- Mantener `in_app` como canal valido en la configuracion del workflow.

## Alcance API

- No agregar integracion con Firebase ni Firestore.
- Mantener la API compatible con workflows que tengan recipients `in_app`.
- Si el trigger es exitoso, la API no necesita entregar una notificacion persistida para este canal en MVP.

## Alcance Web

- Mostrar toast local cuando el trigger o la accion correspondiente sea exitosa.
- No construir un notification center completo en esta etapa.
- No depender de infraestructura realtime.
- Usar colores semanticos consistentes con la paleta del producto para `success`, `danger` y `warning`.

## Fuera de alcance

- Envio de email
- Firebase / Firestore
- Reglas complejas de reintento

## Criterios de aceptacion

- El usuario puede ver feedback in-app en la UI en formato toast.
- No se requiere Firebase para esta feature.
- La app sigue aceptando recipients `in_app` en configuracion sin romper compatibilidad de dominio.

## Dependencias

- `feat/workflow-triggers`
