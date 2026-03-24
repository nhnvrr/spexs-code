# Branch: feat/workflow-config

## Description

Agregar la configuracion completa del workflow siguiendo el contrato del legacy y dejar lista la base tecnica compartida entre API y web.

## Objetivo

Permitir crear y editar workflows con:

- nombre
- tipo de disparo `threshold` o `variance`
- configuracion especifica por tipo
- mensaje de salida en texto libre con placeholders
- destinatarios por canal `in-app` y `email`
- estado inicial de activacion en `true`
- builder canvas con serializacion compatible

## Alcance DB

- Extender `Workflow` para soportar el modelo legacy.
- Agregar enums para `triggerType`, `operator` y `recipientChannel`.
- Definir `Recipient` como relacion separada por workflow.
- Agregar `active` con default `true`.
- Agregar script de seed con workflows de ejemplo y destinatarios de ejemplo.
- Documentar setup de base de datos y seed.

## Alcance API

- Crear schemas Zod compartidos y helper de interpolacion.
- Redisenar `create` y `update` con input Zod usando union discriminada por `triggerType`.
- Agregar `getById` completo si falta informacion en la lectura actual.
- Agregar `update` de configuracion del workflow.
- Hacer que `workflow.list` devuelva count de recipients y `getById` devuelva recipients completos.
- No agregar validacion de formato email; `target` solo debe ser no vacio.

## Alcance Web

- Implementar el builder canvas con XYFlow open source / React Flow (`https://xyflow.com/open-source`) y nodos `trigger`, `message` y `recipient`.
- Mostrar campos dinamicos por tipo de disparo.
- Permitir agregar multiples destinatarios por canal.
- Serializar canvas al payload compartido del workflow.
- Mostrar errores de validacion de forma clara.
- Aplicar tema dark y la paleta definida en el roadmap como base visual del builder y de la pantalla de workflow.

## Fuera de alcance

- Logica real de disparo
- Historial
- Resolucion de eventos
- Envio de notificaciones

## Criterios de aceptacion

- Se puede crear un workflow `threshold`.
- Se puede crear un workflow `variance`.
- Se puede editar un workflow existente.
- Los destinatarios quedan persistidos por workflow y por canal.
- `active` default es `true`.
- La UI guarda desde el canvas, no desde un formulario plano.
- El builder usa XYFlow open source / React Flow.
- La UI respeta el tema dark y la paleta definida para el producto.
- Existe seed ejecutable y documentado.

## Dependencias

- Base: `main`
