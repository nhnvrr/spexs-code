# Branch: feat/workflow-activation

## Description

Agregar el ciclo de activacion y desactivacion del workflow sin mezclar todavia la logica de eventos o historial.

## Objetivo

Permitir prender y apagar workflows desde la API y la UI.

## Alcance DB

- Reutilizar `isActive` agregado en `feat/workflow-config`.
- No agregar nuevas tablas salvo que se necesite auditoria simple.

## Alcance API

- Agregar mutacion tRPC `setActive` o `toggleActive`.
- Validar que solo cambie el flag de activacion.
- Asegurar que los workflows inactivos no puedan dispararse en etapas siguientes.

## Alcance Web

- Mostrar badge de activo/inactivo en el listado.
- Agregar accion para activar o desactivar.
- Refrescar estado sin recargar la pagina completa.

## Fuera de alcance

- Simulacion manual
- Persistencia de eventos
- Filtros de historial

## Criterios de aceptacion

- El usuario puede activar un workflow.
- El usuario puede desactivar un workflow.
- El estado visible en UI coincide con base de datos.

## Dependencias

- `feat/workflow-config`
