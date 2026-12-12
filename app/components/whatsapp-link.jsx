import { whatsappUrl } from "../lib/whatsapp";

export function WhatsAppLink({ number, message, label = "Consultar por WhatsApp", showNumber = false }) {
  if (!number) return null;

  return (
    <a className="contact-button" href={whatsappUrl(number, message)} target="_blank" rel="noreferrer">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M12.04 0a11.89 11.89 0 0 0-10.3 17.84L.05 24l6.3-1.65A11.9 11.9 0 1 0 12.04 0Zm0 2.01a9.88 9.88 0 0 1 0 19.77c-1.77 0-3.51-.48-5.02-1.37l-.36-.22-3.73.98 1-3.63-.24-.37a9.87 9.87 0 0 1 8.35-15.16Zm-2.8 4.4h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.7.3 1.25.48 1.68.62.71.22 1.36.19 1.87.11.57-.08 1.76-.72 2-1.41.25-.7.25-1.3.18-1.42-.08-.13-.27-.2-.57-.35-.3-.15-1.76-.87-2.03-.97-.28-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.46-.88-.79-1.47-1.76-1.64-2.06-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.6-.49-.5-.67-.5Z" />
      </svg>
      <span>{label}{showNumber && <span className="contact-number">+{number}</span>}</span>
    </a>
  );
}
