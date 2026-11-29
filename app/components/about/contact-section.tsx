"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  sendContact,
  type ContactField,
  type ContactFormState,
} from "../../acerca/actions";
import { Reveal } from "../reveal";

const SHAKE_MS = 400;
const INITIAL_STATE: ContactFormState = { status: "idle" };

function ContactIntro() {
  return (
    <div className="contact-intro">
      <div className="kicker pixel neon-cyan">▸ CONTACTO</div>
      <h2 className="contact-title">CONTÁCTANOS</h2>
      <p className="contact-sub">
        ¿Tienes alguna sugerencia, quieres proponer un juego, o simplemente
        quieres saludar? Escríbenos.
      </p>
      <div className="contact-tips">
        <div className="tip">
          <span className="tip-led"></span>RESPUESTA EN 24-48H
        </div>
        <div className="tip">
          <span className="tip-led y"></span>SUGERENCIAS BIENVENIDAS
        </div>
        <div className="tip">
          <span className="tip-led m"></span>SIN SPAM, JAMÁS
        </div>
      </div>
    </div>
  );
}

function ContactForm({ onReset }: { onReset: () => void }) {
  const [shake, setShake] = useState(false);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerShake = () => {
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
    setShake(true);
    shakeTimer.current = setTimeout(() => setShake(false), SHAKE_MS);
  };

  // Llama al servidor y, si rechaza los datos, sacude el formulario.
  const submitAction = async (
    prev: ContactFormState,
    formData: FormData,
  ): Promise<ContactFormState> => {
    const result = await sendContact(prev, formData);
    if (result.status === "invalid") triggerShake();
    return result;
  };

  const [state, formAction, pending] = useActionState(
    submitAction,
    INITIAL_STATE,
  );
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  useEffect(() => {
    return () => {
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
    };
  }, []);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      // Evita que React invoque la Server Action: no hay llamada al servidor.
      e.preventDefault();
      triggerShake();
    }
  };

  const invalid = (field: ContactField) =>
    state.status === "invalid" && state.fields.includes(field);

  const fieldClass = (field: ContactField) =>
    "field" + (invalid(field) ? " invalid" : "");

  return (
    <form
      className={"contact-form" + (shake ? " shake" : "")}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
    >
      {state.status === "success" ? (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{" "}
              {state.name.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={onReset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className={fieldClass("name")}>
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="px_kai"
              maxLength={80}
              autoComplete="name"
              aria-invalid={invalid("name") || undefined}
            />
          </div>
          <div className={fieldClass("email")}>
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jugador@vault.gg"
              maxLength={254}
              autoComplete="email"
              aria-invalid={invalid("email") || undefined}
            />
          </div>
          <div className={fieldClass("message")}>
            <label htmlFor="contact-message">MENSAJE</label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Cuéntanos qué tienes en mente…"
              maxLength={2000}
              aria-invalid={invalid("message") || undefined}
            ></textarea>
          </div>

          {/* Honeypot: oculto para personas, los bots lo rellenan. */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "-9999px",
              width: 1,
              height: 1,
              overflow: "hidden",
            }}
          >
            <label htmlFor="contact-website">Sitio web</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              defaultValue=""
            />
          </div>

          <div aria-live="polite">
            {state.status === "invalid" && (
              <p className="contact-error" role="alert">
                Revisa los campos marcados: el nombre, un correo válido y el
                mensaje son obligatorios.
              </p>
            )}
            {state.status === "error" && (
              <p className="contact-error" role="alert">
                {state.message}
              </p>
            )}
          </div>

          <button
            className="btn xl press"
            type="submit"
            style={{ width: "100%" }}
            disabled={pending}
          >
            {pending ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      )}
    </form>
  );
}

export function ContactSection() {
  // Cambiar la `key` desmonta el formulario y lo devuelve a `idle` y vacío.
  const [resetKey, setResetKey] = useState(0);

  return (
    <Reveal>
      <section className="about-contact">
        <div className="contact-grid">
          <ContactIntro />
          <ContactForm
            key={resetKey}
            onReset={() => setResetKey((k) => k + 1)}
          />
        </div>
      </section>
    </Reveal>
  );
}
