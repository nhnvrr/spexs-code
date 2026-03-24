# Branch: feat/workflow-email

## Description

Implementar el canal de entrega por email usando Resend y preservando la semantica de fallo no bloqueante.

## Objetivo

Cuando un workflow se dispare y tenga destinatarios `email`, enviar el mensaje con Resend.

## Alcance DB

- El almacenamiento de logs es opcional.
- La compatibilidad critica esta en el envio y el manejo de errores.

## Alcance API

- Integrar un adapter de Resend.
- Generar envio al abrir un evento.
- Enviar con subject `Alert: {workflow.name}`.
- Loguear error de entrega.
- No validar formato email en schema; solo usar `target` no vacio.
- Si falta `RESEND_API_KEY`, loggear warning y seguir.

## Alcance Web

- No requiere gran UI adicional si la configuracion ya existe.
- Como opcional, mostrar ultimo estado de entrega dentro del historial.

## Fuera de alcance

- Campanas de email
- Retry avanzado o cola distribuida

## Criterios de aceptacion

- Un evento abierto genera intentos de email para sus destinatarios.
- Los envios o errores quedan registrados.
- La configuracion minima para el proveedor queda documentada.
- Un error de Resend no rompe el trigger del workflow.

## Dependencias

- `feat/workflow-triggers`
