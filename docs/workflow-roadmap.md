# Workflow Roadmap

## Objetivo

Dividir la implementacion del sistema de workflows en branches cortos, con alcance claro por capa:

- `db`
- `api`
- `web`

El objetivo es avanzar en pasos pequenos, con dependencias explicitas y sin mezclar configuracion, disparo, historial y canales de entrega en una sola branch.

La compatibilidad de comportamiento la define [workflow-porting-spec.md](./workflow-porting-spec.md).
Este roadmap define orden de entrega, no reemplaza la spec.

## Estado actual

Hoy el repo ya tiene una base minima:

- entidad `Workflow` en Prisma
- CRUD basico en tRPC para listar, crear, borrar y cambiar estado simple
- vista web que lista workflows

Todavia no existen:

- configuracion completa de disparos `threshold` o `variance`
- destinatarios por canal
- activacion real del workflow
- eventos abiertos/resueltos
- historial paginado y filtrable
- entrega in-app o email
- seed script formal con setup claro
- builder visual tipo canvas

## Orden recomendado

1. `feat/workflow-config`
   Base de configuracion del workflow, esquema de datos, formulario y validaciones.
2. `feat/workflow-activation`
   Activar y desactivar workflows desde API y UI.
3. `feat/workflow-events`
   Modelo de eventos, estado abierto/resuelto y regla anti-duplicados.
4. `feat/workflow-triggers`
   Trigger manual, preview, snapshot y fan-out de notificaciones.
5. `feat/workflow-history`
   Listado paginado, filtros y resolucion desde la UI.
6. `feat/workflow-email`
   Canal de entrega por email.
7. `feat/workflow-in-app`
   Feedback local in-app en formato toast, sin Firebase.

## Reglas transversales

- Toda la API debe exponerse por tRPC.
- Todos los inputs deben validarse con Zod.
- Los contratos Zod deben compartirse entre API y web.
- El frontend debe mantenerse en Next.js App Router.
- La persistencia sigue con Prisma.
- En `feat/workflow-config` debe quedar resuelto el seed inicial y las instrucciones de setup.
- El comportamiento de trigger debe seguir la spec legacy: manual only, sin evaluacion automatica.
- `comments` queda fuera del MVP aunque exista en el legacy.
- Firebase / Firestore queda fuera del MVP.
- Ninguna branch debe romper `pnpm build`.
- Cada feature debe poder probarse de forma aislada.
- Ninguna feature puede dejar la app rota, aunque el cambio sea pequeno y toque solo `web` o solo `api`.
- Cada branch debe cerrar con una verificacion minima de los items implementados en esa etapa.

## Lineamientos de UI web

- El builder visual debe implementarse con XYFlow open source / React Flow: `https://xyflow.com/open-source`.
- La UI web del MVP debe usar tema dark por defecto.
- La UI no debe caer en estilos genericos o default; tiene que verse cuidada y consistente.

Paleta base:

- `bg-primary`: `#101922`
- `bg-surface`: `#313f48`
- `text-primary`: `#fffbf5`
- `accent-primary`: `#f8c26a`
- `accent-secondary`: `#c27f55`

Colores semanticos para toast:

- `toast-success`: `#5fa77b`
- `toast-danger`: `#d36c62`
- `toast-warning`: `#f8c26a`

Uso esperado:

- `#101922` para fondo principal
- `#313f48` para cards, paneles, nodos y overlays
- `#fffbf5` para texto principal
- `#f8c26a` y `#c27f55` para acentos, bordes activos y highlights

## Regla de entrega por feature

Cada branch debe ser integrable por si sola.

Eso implica:

- si una branch agrega un cambio en `api`, la app debe seguir levantando y las pantallas no deben quedar inutilizables
- si una branch agrega un cambio en `web`, no debe depender de codigo futuro para renderizar sin romper
- cada item entregado debe poder probarse manualmente o con test en la misma branch
- no se deben dejar flujos a medio conectar esperando la branch siguiente

## Dependencias

- `feat/workflow-activation` depende de `feat/workflow-config`
- `feat/workflow-events` depende de `feat/workflow-config`
- `feat/workflow-triggers` depende de `feat/workflow-activation` y `feat/workflow-events`
- `feat/workflow-history` depende de `feat/workflow-events`
- `feat/workflow-email` depende de `feat/workflow-triggers`
- `feat/workflow-in-app` depende de `feat/workflow-triggers`

## Cambios respecto al primer borrador

- Antes se proponia evaluar `threshold` y `variance` en backend. Ahora se elimina esa idea porque la spec legacy define trigger manual unicamente y eso es lo que hay que portar.
- Antes se proponia `active = false` por defecto. Ahora queda `active = true` para mantener compatibilidad con los contratos del legacy.
- Antes se sugirio validar email por formato. Ahora no se valida formato en schema porque el legacy solo valida `target` como string no vacio.
- `comment` existia en el legacy, pero ahora queda fuera del MVP por alcance.
- Antes se pensaba una UI de formulario simple. Ahora el plan asume builder tipo canvas porque la serializacion del canvas forma parte del comportamiento a portar.
- `email` va antes que `in-app` por prioridad de entrega del MVP, no por una dependencia tecnica distinta.
- En el MVP, `in-app` se resuelve como toast local y no requiere Firebase ni un notification center completo.

## Branches sugeridas

- `feat/workflow-config`
- `feat/workflow-activation`
- `feat/workflow-events`
- `feat/workflow-triggers`
- `feat/workflow-history`
- `feat/workflow-email`
- `feat/workflow-in-app`
