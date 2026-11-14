# Crear usuarios internos

Esta función crea una cuenta de Supabase Auth y su perfil en una sola operación. Solo acepta solicitudes cuyo token pertenece a un perfil `admin`.

Configura la clave administrativa como secreto de la función; nunca la agregues a `VITE_*` ni al navegador:

```sh
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...
supabase functions deploy create-internal-user
```

Ejemplo de payload:

```json
{
  "email": "leython.secretario@usuarios.eslider",
  "password": "contraseña-temporal",
  "fullName": "Leython Secretario",
  "role": "operator",
  "writableModules": ["attendance"]
}
```

Para una cuenta de consulta usa `role: "viewer"` y deja `writableModules` vacío. La función confirma el correo porque estas cuentas internas no dependen de un buzón real.
