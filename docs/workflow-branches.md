# Workflow Branch Plan

## Objetivo

Tener una guia unica con el nombre de cada branch, su descripcion y el paso a paso recomendado para implementar la funcionalidad sin mezclar capas ni alcances.

La referencia de comportamiento es `docs/workflow-porting-spec.md`.
En el MVP de este repo, `comment` queda fuera de alcance.

## Regla obligatoria para todas las branches

Cada feature debe:

- poder probarse por si sola
- no dejar la app rota
- quedar integrable desde `main` sin depender de una branch futura para funcionar

Esto aplica incluso si el cambio es pequeno y toca solo `web` o solo `api`.

Al cerrar una branch, debe existir una verificacion minima de:

- build
- flujo manual del cambio implementado
- manejo de error basico si corresponde

## Lineamientos de UI web

- Usar XYFlow open source / React Flow para el workflow builder: `https://xyflow.com/open-source`.
- Mantener tema dark como direccion visual base.
- Aplicar esta paleta como base del producto:
  - `#101922`
  - `#313f48`
  - `#fffbf5`
  - `#f8c26a`
  - `#c27f55`

- Usar colores semanticos de toast:
  - `success`: `#5fa77b`
  - `danger`: `#d36c62`
  - `warning`: `#f8c26a`

## 1. feat/workflow-config

### Description

Base de configuracion del workflow: tipos de disparo, mensaje, destinatarios, contratos compartidos y builder canvas.

### Step by step

1. Crear el paquete o modulo compartido de schemas Zod y helpers de interpolacion.
2. Extender Prisma con `active`, trigger fields, `outputMessage` y `Recipient`.
3. Agregar enums para tipo de trigger, operador y canal.
4. Mantener `active` con default `true`.
5. Crear `workflow.create`, `workflow.update`, `workflow.getById` y `workflow.list`.
6. Hacer que `workflow.list` devuelva count de recipients y `getById` devuelva recipients completos.
7. Implementar el builder canvas con nodos `trigger`, `message` y `recipient`.
8. Serializar canvas a payload compartido.
9. Agregar seed y setup.

## 2. feat/workflow-activation

### Description

Activacion y desactivacion de workflows desde API y UI, siguiendo `toggleActive`.

### Step by step

1. Reutilizar el flag `active`.
2. Crear mutacion tRPC `workflow.toggleActive`.
3. Reflejar badge y accion toggle en el listado.
4. Conectar el toggle desde la UI.
5. Preservar el error `BAD_REQUEST` al disparar workflows inactivos.

## 3. feat/workflow-events

### Description

Persistencia de eventos, con estados abierto/resuelto y regla anti-duplicados.

### Step by step

1. Crear `WorkflowEvent` en Prisma.
2. Guardar `triggerSnapshot` como string JSON.
3. Guardar `triggeredAt`, `resolvedAt` y estado.
4. Agregar `event.getById` y `event.resolve`.
5. Implementar regla de un solo evento abierto por workflow.
6. Agregar cascada desde workflow a events.

## 4. feat/workflow-triggers

### Description

Trigger manual, preview y fan-out de notificaciones.

### Step by step

1. Crear `workflow.trigger({ workflowId, metricValue? })`.
2. Crear `workflow.preview({ workflowId, metricValue? })`.
3. No evaluar automatico `threshold` ni `variance`; usar config solo para snapshot y render.
4. Si `metricValue` no llega, usar `0`.
5. Crear evento abierto si no existe uno abierto y si el workflow esta activo.
6. Renderizar `outputMessage` con `eventId` solo en trigger.
7. Disparar notificaciones con `Promise.allSettled`.
8. Agregar boton manual de trigger en la UI.

## 5. feat/workflow-history

### Description

Vista de historial con paginacion, filtros y resolucion desde la interfaz.

### Step by step

1. Crear `event.list` con `page`, `pageSize`, `workflowId` y `status`.
2. Ordenar eventos por `triggeredAt desc`.
3. Incluir workflow name.
4. Construir tabla de eventos con filtros y paginacion.
5. Crear accion o modal de resolve sin comentarios.
6. Reflejar `resolvedAt` y estado luego de resolver.

## 6. feat/workflow-email

### Description

Canal de entrega por email usando Resend, alineado al legacy.

### Step by step

1. Crear adapter de Resend.
2. Enviar solo a recipients con `channel = email`.
3. Usar subject `Alert: {workflow.name}`.
4. Si falta `RESEND_API_KEY`, loggear warning y seguir.
5. Si falla el provider, loggear y no romper el trigger.
6. Documentar `RESEND_API_KEY` y `RESEND_FROM_EMAIL`.

## 7. feat/workflow-in-app

### Description

Feedback in-app del MVP en formato toast, sin Firebase ni persistencia adicional.

### Step by step

1. Definir el comportamiento de `in_app` en MVP como feedback local.
2. Cuando el trigger sea exitoso, mostrar toast en la UI.
3. Mantener `in_app` como canal valido en configuracion para compatibilidad de dominio.
4. No agregar Firebase, Firestore ni infraestructura realtime en esta etapa.
5. No construir notification center completo.
6. Dejar documentada la diferencia con el legacy.

## Dependencias

- `feat/workflow-activation` depende de `feat/workflow-config`
- `feat/workflow-events` depende de `feat/workflow-config`
- `feat/workflow-triggers` depende de `feat/workflow-activation` y `feat/workflow-events`
- `feat/workflow-history` depende de `feat/workflow-events`
- `feat/workflow-email` depende de `feat/workflow-triggers`
- `feat/workflow-in-app` depende de `feat/workflow-triggers`

## Archivos detallados

- `docs/tasks/01-feat-workflow-config.md`
- `docs/tasks/02-feat-workflow-activation.md`
- `docs/tasks/03-feat-workflow-events.md`
- `docs/tasks/04-feat-workflow-triggers.md`
- `docs/tasks/05-feat-workflow-history.md`
- `docs/tasks/06-feat-workflow-email.md`
- `docs/tasks/07-feat-workflow-in-app.md`
