# Branch: feat/workflow-events

## Description

Crear el modelo de eventos, su ciclo abierto/resuelto y la regla anti-duplicados.

## Objetivo

Persistir eventos por workflow con:

- timestamp
- valores que causaron el disparo
- estado `OPEN` o `RESOLVED`
- relacion al workflow origen

## Alcance DB

- Agregar modelo `WorkflowEvent`.
- Guardar `triggerSnapshot` como string JSON.
- Guardar `resolvedAt`.
- Preparar indices utiles para buscar por workflow y estado.

## Alcance API

- Crear servicio o helper interno para abrir eventos.
- Crear `event.getById` y `event.resolve`.
- Implementar regla: si existe un evento `OPEN` para el workflow, no crear otro.
- Mantener esta regla a nivel de aplicacion y, si hace falta, reforzarla con transaccion.

## Alcance Web

- Sin UI grande en esta branch.
- Como maximo, exponer datos minimos para que `history` consuma despues.

## Fuera de alcance

- Comentarios
- Simulacion del disparo
- Filtros y paginacion visibles en UI
- Entrega in-app o email

## Criterios de aceptacion

- Se puede crear un evento abierto.
- Se puede resolver un evento abierto.
- No se crean duplicados si ya existe uno abierto para el mismo workflow.

## Dependencias

- `feat/workflow-config`
