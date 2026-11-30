import process from "node:process";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import type {
  IncomingMessage,
  ServerResponse,
} from "node:http";

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");

  const send = (status: number, body: object) => {
    res.statusCode = status;
    return res.end(JSON.stringify(body));
  };

  if (req.method !== "POST") {
    return send(405, {
      error: "METHOD_NOT_ALLOWED",
    });
  }

  // Diagnóstico das variáveis obrigatórias

  const requiredVariables = [
    "ARGUS_CONTROL_URL",
    "ARGUS_CLIENT_ID",
    "ARGUS_LICENSE_KEY",
    "ARGUS_SYNC_SECRET",
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
  ];

  const missingVariables =
    requiredVariables.filter(
      (name) => !process.env[name]?.trim()
    );

  if (missingVariables.length > 0) {
    console.error("MISSING_ENV_VARIABLES", {
      missing: missingVariables,
    });

    return send(503, {
      error: "SYNC_NOT_CONFIGURED",
    });
  }

  // Carregar configurações

  const controlUrl =
    process.env.ARGUS_CONTROL_URL!.trim();

  const clientId =
    process.env.ARGUS_CLIENT_ID!.trim();

  const licenseKey =
    process.env.ARGUS_LICENSE_KEY!.trim();

  const syncSecret =
    process.env.ARGUS_SYNC_SECRET!.trim();

  const supabaseUrl =
    process.env.SUPABASE_URL!.trim();

  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();

  // Validar chave de sincronização

  const authorization =
    req.headers.authorization || "";

  const receivedSecret =
    authorization.replace(/^Bearer\s+/i, "").trim();

  const received = Buffer.from(receivedSecret);
  const expected = Buffer.from(syncSecret);

  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    console.error("SYNC_UNAUTHORIZED");

    return send(401, {
      error: "UNAUTHORIZED",
    });
  }

  try {
    console.log("SYNC_AUTHORIZED");

    // Consultar licença no Argus Control

    const url = new URL(
      "/api/license",
      controlUrl
    );

    url.searchParams.set(
      "client_id",
      clientId
    );

    const response = await fetch(url, {
      method: "GET",

      headers: {
        Authorization: `Bearer ${licenseKey}`,
        Accept: "application/json",
      },

      cache: "no-store",

      redirect: "error",

      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error("CONTROL_UNAVAILABLE", {
        status: response.status,
      });

      return send(503, {
        error: "CONTROL_UNAVAILABLE",
      });
    }

    const license = await response.json();

    if (typeof license.active !== "boolean") {
      console.error("INVALID_LICENSE_RESPONSE");

      return send(503, {
        error: "INVALID_LICENSE_RESPONSE",
      });
    }

    // Conectar ao Supabase da Alicia

    const db = createClient(
      supabaseUrl,
      supabaseKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );

    // Atualizar licença no banco de dados

    const result = await db.rpc(
      "argus_set_license",
      {
        p_active: license.active,
      }
    );

    if (result.error) {
      console.error("LICENSE_SYNC_ERROR", {
        code: result.error.code,
        message: result.error.message,
      });

      return send(503, {
        error: "LICENSE_SYNC_ERROR",
      });
    }

    if (result.data !== license.active) {
      console.error("LICENSE_SYNC_NOT_CONFIRMED");

      return send(503, {
        error: "LICENSE_SYNC_NOT_CONFIRMED",
      });
    }

    console.log("LICENSE_SYNC_SUCCESS", {
      active: license.active,
    });

    return send(200, {
      synchronized: true,

      active: license.active,

      status: license.active
        ? "active"
        : "suspended",
    });

  } catch (error) {
    console.error(
      "SYNC_INTERNAL_ERROR",
      error instanceof Error
        ? error.name
        : "UNKNOWN_ERROR"
    );

    return send(503, {
      error: "SYNC_INTERNAL_ERROR",
    });
  }
}
