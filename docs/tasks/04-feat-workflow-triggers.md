# Branch: feat/workflow-triggers

## Description

Implementar trigger manual, preview y fan-out de notificaciones siguiendo la semantica exacta del legacy.

## Objetivo

Soportar:

- trigger manual con boton en la UI
- preview de mensaje
- snapshots y render de mensaje
- fan-out de notificaciones

## Alcance DB

- Reutilizar configuracion y eventos ya creados.
- No agregar tablas nuevas salvo que se necesite log tecnico de simulacion.

## Alcance API

- Agregar mutacion tRPC `workflow.trigger`.
- Agregar mutacion o query tRPC `workflow.preview`.
- Si el workflow esta inactivo, no debe abrir eventos.
- Si ya existe un evento abierto, devolver `CONFLICT`.
- Si `metricValue` no se envia, usar `0`.
- Crear snapshot JSON y renderizar el mensaje final.
- Disparar notificaciones en fire-and-forget sin romper la request si fallan.

## Alcance Web

- Agregar boton manual `Trigger`.
- Mostrar feedback de exito o de evento ya abierto.
- Agregar accion de preview del mensaje.

## Fuera de alcance

- Historial completo paginado
- Entrega por canal

## Criterios de aceptacion

- Un workflow `threshold` puede triggerse manualmente.
- Un workflow `variance` puede triggerse manualmente.
- Un workflow inactivo no abre eventos.
- Si hay un evento abierto, el trigger devuelve `CONFLICT`.
- `preview` no crea eventos y no renderiza `eventId`.

## Dependencias

- `feat/workflow-activation`
- `feat/workflow-events`
