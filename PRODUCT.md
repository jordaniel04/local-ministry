# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Administración del Ministerio de Formación de ESLIDER: Admin (Jorge), Secretario y Pastor (solo lectura). Se usan sobre todo desde el celular, en campo y con una mano. Los líderes tendrán acceso propio en fases futuras.

## Product Purpose
Gestionar el Ministerio de Formación: registrar miembros y visitantes, asignar tareas a líderes, hacer seguimiento 1:1, llevar la formación (rutas, ciclos, matrícula, asistencia, notas, exposiciones) y los reportes trimestrales. El éxito es que quien abre la app sepa de inmediato cómo va la formación.

## Operating Context
PWA instalable (React + Supabase). Dominio: miembro, visitante, líder, ministerio (~15), consolidado, discipulado 1/2/3, sesión 1:1. Contexto del ministerio de solo lectura en `contexto/`.

## Capabilities and Constraints
Tailwind CSS v4 + shadcn/ui; paleta única centralizada en `src/theme.css`; modo claro y oscuro. Textos en español. Pregunta principal del dashboard: «¿Cómo va la formación?».

## Brand Commitments
Se conserva la identidad actual (paleta y estilo del rediseño de noviembre 2026). El rediseño simplifica y aclara; no reemplaza la identidad.

## Product Principles
- Simple pero entendible: una pregunta por pantalla y una acción principal.
- Primero el celular, con una sola mano.
- La formación va primero; el resto, a un toque.
- Español claro, sin jerga técnica.

## Accessibility & Inclusion
Etiquetas accesibles en controles, foco visible y contraste suficiente en claro y oscuro.
