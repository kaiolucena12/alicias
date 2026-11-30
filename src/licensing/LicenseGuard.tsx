
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type LicenseStatus =
  | "loading"
  | "active"
  | "suspended"
  | "unavailable";

export default function LicenseGuard({
  children,
}: {
  children: ReactNode;
}) {
  const [status, setStatus] =
    useState<LicenseStatus>("loading");

  useEffect(() => {
    let mounted = true;
    let checking = false;

    async function checkLicense() {
      if (checking) return;
      checking = true;

      try {
        const response = await fetch("/api/license", {
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
          throw new Error("LICENSE_UNAVAILABLE");
        }

        const data = await response.json();

        if (typeof data.active !== "boolean") {
          throw new Error("INVALID_RESPONSE");
        }

        if (mounted) {
          setStatus(
            data.active ? "active" : "suspended"
          );
        }
      } catch {
        if (mounted) {
          setStatus("unavailable");
        }
      } finally {
        checking = false;
      }
    }

    checkLicense();

    const interval = setInterval(checkLicense, 30000);

    window.addEventListener("focus", checkLicense);

    return () => {
      mounted = false;
      clearInterval(interval);

      window.removeEventListener(
        "focus",
        checkLicense
      );
    };
  }, []);

  if (status === "active") {
    return <>{children}</>;
  }

  const title =
    status === "loading"
      ? "Validando seu acesso"
      : status === "suspended"
      ? "Acesso temporariamente suspenso"
      : "Validação indisponível";

  const message =
    status === "loading"
      ? "Estamos verificando a licença do seu sistema."
      : status === "suspended"
      ? "Entre em contato com um representante da Argus IT para regularizar sua licença e restabelecer o acesso."
      : "Não foi possível validar sua licença neste momento. Você pode entrar em contato com nosso suporte.";

  // Identificação do cliente

  const clientName = "Alicias Makeup";
  const productName = "Argus Beauty";
  const whatsappNumber = "5581999776309";

  // Mensagem automática do WhatsApp

  const whatsappMessage =
    status === "suspended"
      ? `Olá! Gostaria de falar com um representante da Argus IT.

Empresa: ${clientName}
Sistema: ${productName}
Assunto: Licença temporariamente suspensa.

Gostaria de regularizar minha licença e restabelecer o acesso ao sistema.`
      : `Olá! Gostaria de falar com um representante da Argus IT.

Empresa: ${clientName}
Sistema: ${productName}
Assunto: Erro na validação da licença.

Estou com dificuldades para acessar o sistema e preciso de suporte.`;

  const whatsappUrl =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      whatsappMessage
    )}`;

  return (
    <main className="relative min-h-screen overflow-hidden flex items-center justify-center bg-[#F5F1EB] px-5 py-10">

      {/* Elementos decorativos */}

      <div className="pointer-events-none absolute -top-64 -right-64 h-[600px] w-[600px] rounded-full border border-[#C4A07A]/20" />

      <div className="pointer-events-none absolute -bottom-64 -left-64 h-[600px] w-[600px] rounded-full border border-[#C4A07A]/20" />

      <div className="pointer-events-none absolute -top-48 -right-48 h-[600px] w-[600px] rounded-full border border-[#C4A07A]/10" />

      {/* Container principal */}

      <section className="relative w-full max-w-[480px] rounded-[32px] border border-[#E8DED0] bg-[#FFFEFC] px-8 py-10 text-center shadow-[0_25px_100px_rgba(70,50,30,0.09)] sm:px-12">

        {/* Logo Argus Beauty */}

        <div className="flex justify-center">
          <img
            src="/images/logo.png"
            alt="Argus Beauty"
            className="w-56 max-w-full h-auto max-h-32 object-contain"
          />
        </div>

        {/* Divisor dourado */}

        <div className="mx-auto my-8 h-px w-16 bg-[#C4A07A]" />

        {/* Ícone de segurança */}

        <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full border border-[#E8DED0] bg-[#F8F4ED]">

          {status === "loading" ? (

            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#DCCDBB] border-t-[#A3825C]" />

          ) : (

            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#A3825C"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="10"
                width="14"
                height="11"
                rx="2"
              />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              <path d="M12 14v3" />
            </svg>

          )}

        </div>

        {/* Mensagem principal */}

        <div role="status" aria-live="polite">

          <h1 className="font-serif text-[29px] font-normal leading-tight tracking-tight text-[#332B24]">
            {title}
          </h1>

          <p className="mx-auto mt-5 max-w-[320px] text-sm leading-7 text-[#756D63]">
            {message}
          </p>

        </div>

        {/* Botões de atendimento */}

        {status !== "loading" && (

          <div className="mt-8 flex flex-col gap-3">

            {/* Botão WhatsApp */}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#332B24] px-5 py-4 text-sm font-medium tracking-wide text-white shadow-sm transition-all duration-300 hover:bg-[#514334] active:scale-[0.98]"
            >

              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.377l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884a9.825 9.825 0 016.988 2.9 9.825 9.825 0 012.896 6.994c-.003 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.334.157 11.892a11.86 11.86 0 001.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>

              Falar com um representante

            </a>

            {/* Botão verificar novamente */}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8C9B7] bg-transparent px-5 py-3.5 text-sm font-medium text-[#756451] transition-all duration-300 hover:bg-[#F8F4ED] active:scale-[0.98]"
            >

              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 11a8 8 0 1 0-2.34 5.66L21 13" />
                <path d="M21 20v-7h-7" />
              </svg>

              Verificar novamente

            </button>

          </div>

        )}

        {/* Segurança dos dados */}

        <div className="mt-6 flex items-center justify-center gap-2">

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9A8974"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
            <path d="m9 12 2 2 4-4" />
          </svg>

          <p className="text-[11px] text-[#80766B]">
            Seus dados permanecem preservados.
          </p>

        </div>

        {/* Assinatura institucional Argus IT */}

        <footer className="mt-8 border-t border-[#EEE7DE] pt-6">

          <p className="mb-3 text-[9px] font-medium uppercase tracking-[0.25em] text-[#80766B]">
            Tecnologia desenvolvida por
          </p>

          <img
            src="/images/argus.png"
            alt="Argus IT"
            className="mx-auto w-28 h-auto max-h-14 object-contain opacity-85"
          />

        </footer>

      </section>

    </main>
  );
}
