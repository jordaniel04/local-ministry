# ESLIDER Ministry Manager

App PWA (React + TypeScript + Vite + Supabase) para gestionar el ministerio de formación de ESLIDER.

## Estructura y documentación

El proyecto usa una arquitectura **desacoplada**: el código vive en Git y la documentación en Google Drive. Así Drive no sincroniza `.git/` ni `node_modules/` (evita corrupción y bloqueos) y Git no rastrea archivos externos.

| Qué | Dónde | Quién lo versiona |
|---|---|---|
| Código (`src/`, `supabase/`, `tests/`, configuración) | Este repositorio local | Git |
| Documentación (`docs/`: roadmap, arquitectura, base de datos, casos de uso…) | Carpeta de Google Drive | Google Drive |
| Contexto del ministerio (`contexto/`: alcance, ruta, ciclo, notas, exposiciones, líderes) | Carpeta `Clases EsLider` de Google Drive (solo lectura) | Google Drive |
| `CLAUDE.md`, `README.md`, `CHANGELOG.md` | Raíz del repositorio | Git |

`docs/` es un **enlace simbólico** a la carpeta de Drive y está en `.gitignore` (`/docs`).

### Vincular `docs/` a Drive (una sola vez por máquina)

Requisitos: Google Drive para escritorio con la unidad montada, y CMD **como Administrador** (o Windows con «Modo de desarrollador» activado).

```bat
cd /d C:\Info\JD\Iglesia\EsLider\local-ministry
mklink /D docs "G:\Mi unidad\Iglesia\Ministerios\EsLider\docs-proyecto"
mklink /D contexto "G:\Mi unidad\Iglesia\Ministerios\EsLider\Clases EsLider"
```

`mklink` falla si `docs\` ya existe como carpeta real: primero hay que mover su contenido a Drive y borrar la carpeta local.

Verificación: `dir docs` debe mostrar `<SYMLINKD>` y `git status` no debe listar nada de `docs/`.

Si Drive no está montado, `docs/` queda como enlace roto; la app sigue compilando porque no depende de esa carpeta.

### Activar y desactivar el Modo de desarrollador (para crear enlaces sin administrador)

Windows exige privilegios de administrador para crear enlaces simbólicos, salvo que el **Modo de desarrollador** esté activo. Este modo no concede permisos de administrador; solo permite crear enlaces sin elevación y habilita algunas herramientas de desarrollo. Ten en cuenta que facilita instalar apps fuera de la Microsoft Store, así que conviene desactivarlo cuando no lo uses.

**Activar**
1. Abre **Configuración** (Windows + I).
2. Ve a **Sistema → Para programadores** (en Windows 10: **Actualización y seguridad → Para programadores**).
3. Activa **Modo de desarrollador** y confirma la advertencia.
4. Cierra y vuelve a abrir CMD. Ya puedes ejecutar `mklink /D` sin «Ejecutar como administrador».

**Comprobar si está activo** (no requiere administrador):
```bat
reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock" /v AllowDevelopmentWithoutDevLicense
```
Si el valor es `0x1`, está activo. Si el valor es `0x0` o no aparece, está desactivado.

**Desactivar**
1. Abre **Configuración → Sistema → Para programadores**.
2. Desactiva **Modo de desarrollador**.
3. Los enlaces que ya creaste siguen funcionando; solo dejarás de poder crear enlaces nuevos sin administrador.

## Plantilla de Vite (referencia)

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
