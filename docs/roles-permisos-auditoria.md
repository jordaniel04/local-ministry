# Roles, permisos y auditoría

## Roles funcionales

| Nombre visible | Código | Alcance |
|---|---|---|
| Administrador | `admin` | Configura catálogos, rutas, ciclos, planes de notas, usuarios y todos los registros. Puede consultar la auditoría. |
| Gestor | `operator` | Registra operaciones asignadas, como asistencia y formación. No administra usuarios, rutas ni permisos. |
| Consulta | `viewer` | Solo lectura. No crea, edita ni elimina registros. |

Los códigos `secretary` y `pastor` se migran a `operator` y `viewer` para evitar que el modelo dependa de cargos locales. La responsabilidad pastoral sigue siendo una decisión de la iglesia; el rol técnico solo controla el acceso al sistema.

## Permisos por módulo

El rol no basta para decidir si un Gestor puede registrar asistencia. `profile_module_permissions` guarda la autorización explícita por usuario y módulo. Un Gestor solo escribe cuando tiene `can_write = true`; el Administrador conserva acceso total y Consulta nunca escribe.

Módulos disponibles: `attendance`, `formation`, `people`, `ministries`, `reports` y `settings`. Configuración queda reservada al Administrador.

Ejemplo: una persona con rol Gestor puede tener permiso de escritura en `attendance` para tomar asistencia, pero solo lectura en `formation`. Otra puede operar Formación sin acceder a Personas.

## Auditoría

`audit_log` conserva actor, acción, tabla, registro, valores anteriores y nuevos y fecha. Los cambios de perfiles, personas, asistencia, matrículas, exposiciones y notas se registran mediante triggers cuando esas tablas existen en la base desplegada. Solo el Administrador puede consultar la bitácora.

La auditoría sirve para reconstruir quién modificó un registro y cuándo. No reemplaza la revisión pastoral ni debe utilizarse para publicar información sensible.

## Seguridad

La interfaz oculta acciones que el perfil no puede realizar, pero la protección real debe mantenerse en RLS mediante `has_module_write_permission`. Después de aplicar la migración se debe probar cada rol directamente contra Supabase: lectura, escritura permitida, escritura denegada y consulta de auditoría.

## Administración en la aplicación

En Configuración → Seguridad, el Administrador puede cambiar el rol de cada perfil. Al elegir Gestor aparece Asignar módulos, donde se activa o desactiva la escritura en Asistencia, Formación, Personas, Ministerios y Reportes. El correo de acceso y la contraseña permanecen en Supabase Auth.
