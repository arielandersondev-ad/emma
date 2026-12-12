# Emma

La portada enlaza a `/perfumes`, `/ropa` y `/salud`. El panel de la tienda está en `/admin`.

## Conectar Supabase

1. Copia `.env.example` a `.env.local`. Completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con la URL y la clave publicable del panel **Connect** de Supabase. Configura las mismas variables en el alojamiento de Next.js. Para mostrar el botón de WhatsApp, agrega `EMMA_WHATSAPP` con el número en formato internacional, con o sin `+`.
2. Desde la carpeta del proyecto, ejecuta Supabase CLI. La configuración local de la CLI está en `supabase/config.jsonc`.

   ```bash
   npm install
   npx supabase login
   npx supabase link
   npx supabase db push --dry-run --remote
   ```

3. En `link`, selecciona el proyecto de Emma. Revisa el destino y las migraciones pendientes. Aplica las migraciones con `npx supabase db push --remote`. Si ya ejecutaste SQL del catálogo desde el Dashboard, compara primero el esquema existente con las migraciones y revisa el historial de Supabase antes de volver a aplicarlas.
4. En **Authentication → Users**, crea la cuenta de Emma con correo y contraseña, confírmala y copia el UUID. Si este proyecto es exclusivo para la tienda, desactiva el registro público en **Authentication → Sign In / Providers**.
5. Registra el UUID como dueño desde el SQL Editor. Sustituye `UUID_DE_EMMA` por el UUID de la cuenta.

   ```sql
   insert into emma_private.owner_account (user_id)
   values ('UUID_DE_EMMA')
   on conflict (singleton) do update set user_id = excluded.user_id;
   ```

6. Inicia la app con `npm run dev`. Abre `/admin` e inicia sesión con la cuenta creada.

Si la API devuelve `404` al consultar `/rest/v1/emma_categories`, comprueba que la URL de Next.js y el enlace de la CLI correspondan al mismo proyecto. En **Integrations → Data API**, comprueba que la API esté activa y que exponga el esquema `public`. El código `PGRST205` indica que PostgREST no encuentra la tabla en su esquema expuesto.

## Productos y consultas

Aplica la [migración de las fichas de producto](supabase/migrations/20261212143000_emma_product_details.sql) antes de desplegar el panel con los campos nuevos. Los productos existentes conservan sus fotos y descripciones. En el modal, su stock se muestra como **Cantidad por confirmar** hasta que Emma lo guarde.

Un borrador se puede guardar con solo el nombre. Para publicar, ingresa el stock, agrega una foto y completa la descripción o alguna característica. Un stock de `0` se muestra como **Agotado**. El precio es opcional y está en bolivianos. El botón **Pasar a borrador** retira el producto del catálogo.

Al tocar la foto pública de un producto se abre su ficha. El botón de WhatsApp prepara la consulta con el nombre y los datos del producto. Emma actualiza el stock desde el panel.

Las fotos se suben como JPG, PNG o WebP, hasta 4 MB. El panel convierte y reduce imágenes más grandes cuando el navegador puede abrirlas.

## Mi perfil

Desde `/admin/perfil`, Emma puede actualizar por separado el correo de acceso, la contraseña, el nombre visible y el teléfono de contacto. El teléfono se guarda como dato del perfil. El botón público de WhatsApp usa la variable `EMMA_WHATSAPP`.

Para cambiar el correo en producción, configura la URL del sitio en **Authentication → URL Configuration** y el envío SMTP en Supabase Auth. Con **Secure email change** activo, Supabase solicita confirmar el cambio en el correo actual y en el nuevo.

Para instalar las skills de Supabase para Codex en esta carpeta, ejecuta `npx skills add supabase/agent-skills --agent codex`.
