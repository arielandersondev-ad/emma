"use client";

import { useState, useTransition } from "react";
import { maxPhotoSize, photoTypes } from "../lib/categories";

async function preparePhoto(data) {
  const file = data.get("photo");
  if (!(file instanceof File) || !file.size || (file.size <= maxPhotoSize && Object.hasOwn(photoTypes, file.type))) return;

  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error();
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const jpg = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!jpg || jpg.size > maxPhotoSize) throw new Error();
    data.set("photo", jpg, "foto.jpg");
  } finally {
    image.close();
  }
}

export function ActionForm({ action, children, resetAfterSave = false }) {
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();

  function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form, event.nativeEvent.submitter);
    setResult(null);

    startTransition(async () => {
      try {
        await preparePhoto(data);
      } catch {
        setResult({ error: "No pudimos preparar la foto. Elige una imagen JPG, PNG o WebP de hasta 4 MB." });
        return;
      }

      try {
        const response = await action(data);
        setResult(response);
        if (response?.message) {
          if (resetAfterSave) form.reset();
          else if (form.elements.namedItem("photo")) form.elements.namedItem("photo").value = "";
        }
      } catch (error) {
        if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
        setResult({ error: "No pudimos completar la operación. Intenta de nuevo." });
      }
    });
  }

  return (
    <form className="admin-form" onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending}>{children}</fieldset>
      <div aria-live="polite" className="form-status">
        {pending && <p>Guardando…</p>}
        {result?.error && <p className="form-error">{result.error}</p>}
        {result?.message && <p>{result.message}</p>}
      </div>
    </form>
  );
}
