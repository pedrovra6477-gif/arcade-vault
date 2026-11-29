"use server";

import { Resend } from "resend";

export type ContactField = "name" | "email" | "message";

export type ContactFormState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | { status: "invalid"; fields: ContactField[] }
  | { status: "error"; message: string };

const MAX_NAME = 80;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 2000;

const DEFAULT_FROM = "Arcade Vault <onboarding@resend.dev>";
const GENERIC_ERROR =
  "No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.";

// Formato estricto: sin espacios, comillas, paréntesis ni saltos de línea.
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function sendContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const name = text(formData, "name");
  const email = text(formData, "email");
  const message = text(formData, "message");

  // Honeypot: un bot lo rellena. Se responde "éxito" sin enviar nada.
  if (text(formData, "website") !== "") {
    return { status: "success", name: name.slice(0, MAX_NAME) };
  }

  const fields: ContactField[] = [];
  if (!name || name.length > MAX_NAME) fields.push("name");
  if (!email || email.length > MAX_EMAIL || !EMAIL_RE.test(email)) {
    fields.push("email");
  }
  if (!message || message.length > MAX_MESSAGE) fields.push("message");
  if (fields.length > 0) return { status: "invalid", fields };

  // Las variables se leen aquí, dentro de la acción, nunca en el render.
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;

  if (!apiKey || !to) {
    console.error(
      "[contacto] Falta configuración: " +
        [!apiKey && "RESEND_API_KEY", !to && "CONTACT_TO_EMAIL"]
          .filter(Boolean)
          .join(", "),
    );
    return { status: "error", message: GENERIC_ERROR };
  }

  // Sin saltos de línea en el asunto para evitar inyección de cabeceras.
  const subjectName = name.replace(/[\r\n]+/g, " ");

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${subjectName}`,
      text: `Nombre: ${name}\nCorreo: ${email}\n\nMensaje:\n${message}\n`,
    });

    if (error) {
      console.error("[contacto] Resend rechazó el envío:", error);
      return { status: "error", message: GENERIC_ERROR };
    }
  } catch (err) {
    console.error("[contacto] Fallo al llamar a Resend:", err);
    return { status: "error", message: GENERIC_ERROR };
  }

  return { status: "success", name };
}
