import { cookies } from "next/headers";
import { photoBucket, sessionCookie, supabaseFetch, supabaseReady } from "../../lib/supabase";

export async function GET(request, { params }) {
  const name = (await params).path.join("/");
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!supabaseReady || !/^(categorias|productos)\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) {
    return new Response(null, { status: 404, headers });
  }

  const path = `/storage/v1/object/authenticated/${photoBucket}/${name}`;
  const token = (await cookies()).get(sessionCookie)?.value;
  try {
    let image = await supabaseFetch(path);
    if (!image.ok && token) image = await supabaseFetch(path, { token });
    if (!image.ok) return new Response(null, { status: image.status >= 500 ? 502 : 404, headers });

    const format = name.split(".").pop();
    return new Response(image.body, {
      headers: { ...headers, "Content-Type": `image/${format === "jpg" ? "jpeg" : format}` },
    });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
