# Branch: feat/workflow-history

## Description

Agregar la vista de historial con paginacion, filtros y resolucion desde UI.

## Objetivo

Permitir al usuario consultar y operar el historial de eventos.

## Alcance DB

- Reutilizar `WorkflowEvent`.
- Ajustar indices si la consulta paginada lo necesita.

## Alcance API

- Agregar query paginada de historial.
- Agregar `event.getById` si no estuvo listo en la branch anterior.
- Soportar filtros por `workflowId`.
- Soportar filtros por `status`.
- Reutilizar o exponer mutacion para resolver evento abierto.

## Alcance Web

- Crear vista de historial.
- Agregar paginacion.
- Agregar filtros por workflow y estado.
- Permitir resolver un evento abierto desde tabla o modal simple.

## Fuera de alcance

- Comentarios
- Motor de envio in-app
- Motor de envio email

## Criterios de aceptacion

- El historial se puede paginar.
- El historial se puede filtrar por workflow.
- El historial se puede filtrar por estado.
- Un evento abierto puede resolverse desde la UI.

## Dependencias

- `feat/workflow-events`
