# Emma

La portada enlaza a `/perfumes`, `/ropa` y `/salud`. El panel de la tienda está en `/admin`.

## Conectar Supabase

1. Copia `.env.example` a `.env.local`. Completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con la URL y la clave publicable del panel **Connect** de Supabase. Configura las mismas variables en el alojamiento de Next.js. Para mostrar el botón de WhatsApp, agrega `EMMA_WHATSAPP` con el código de país y el número juntos, solo con dígitos.
2. Desde la carpeta del proyecto, ejecuta Supabase CLI. La configuración local de la CLI está en `supabase/config.jsonc`.

   ```bash
   npm install
   npx supabase login
   npx supabase link
   npx supabase db push --dry-run --remote
   ```

3. En `link`, selecciona el proyecto de Emma. Revisa que el destino y la [migración del catálogo](supabase/migrations/202612110001_emma_catalog.sql) sean los esperados en la vista previa. Aplica la migración con `npx supabase db push --remote`. Si ya ejecutaste el SQL del catálogo desde el Dashboard, compara primero el esquema existente con la migración y revisa el historial de Supabase antes de volver a aplicarla.
4. En **Authentication → Users**, crea la cuenta de Emma con correo y contraseña, confírmala y copia el UUID. Si este proyecto es exclusivo para la tienda, desactiva el registro público en **Authentication → Sign In / Providers**.
5. Registra el UUID como dueño desde el SQL Editor. Sustituye `UUID_DE_EMMA` por el UUID de la cuenta.

   ```sql
   insert into emma_private.owner_account (user_id)
   values ('UUID_DE_EMMA')
   on conflict (singleton) do update set user_id = excluded.user_id;
   ```

6. Inicia la app con `npm run dev`. Abre `/admin` e inicia sesión con la cuenta creada.

Si la API devuelve `404` al consultar `/rest/v1/emma_categories`, comprueba que la URL de Next.js y el enlace de la CLI correspondan al mismo proyecto. En **Integrations → Data API**, comprueba que la API esté activa y que exponga el esquema `public`. El código `PGRST205` indica que PostgREST no encuentra la tabla en su esquema expuesto.

Emma puede guardar un producto como borrador con solo el nombre. Para publicar necesita una descripción y una foto. El botón **Pasar a borrador** retira el producto del catálogo. Las fotos se suben como JPG, PNG o WebP, hasta 4 MB. El panel convierte y reduce imágenes más grandes cuando el navegador puede abrirlas.

## Mi perfil

Desde `/admin/perfil`, Emma puede actualizar por separado el correo de acceso, la contraseña, el nombre visible y el teléfono de contacto. El teléfono se guarda como dato del perfil. El botón público de WhatsApp usa la variable `EMMA_WHATSAPP`.

Para cambiar el correo en producción, configura la URL del sitio en **Authentication → URL Configuration** y el envío SMTP en Supabase Auth. Con **Secure email change** activo, Supabase solicita confirmar el cambio en el correo actual y en el nuevo.

Para instalar las skills de Supabase para Codex en esta carpeta, ejecuta `npx skills add supabase/agent-skills --agent codex`.
