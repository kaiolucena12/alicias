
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

  const controlUrl =
    process.env.ARGUS_CONTROL_URL?.trim();

  const clientId =
    process.env.ARGUS_CLIENT_ID?.trim();

  const licenseKey =
    process.env.ARGUS_LICENSE_KEY?.trim();

  const supabaseUrl =
    process.env.SUPABASE_URL?.trim();

  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  const syncSecret =
    process.env.ARGUS_SYNC_SECRET?.trim();

  if (
    !controlUrl ||
    !clientId ||
    !licenseKey ||
    !supabaseUrl ||
    !supabaseKey ||
    !syncSecret
  ) {
    return send(503, {
      error: "SYNC_NOT_CONFIGURED",
    });
  }

  // Autenticar a solicitação de sincronização

  const receivedSecret =
    req.headers.authorization
      ?.replace(/^Bearer\s+/i, "")
      .trim() || "";

  const received = Buffer.from(receivedSecret);
  const expected = Buffer.from(syncSecret);

  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return send(401, {
      error: "UNAUTHORIZED",
    });
  }

  try {
    // Consultar o Argus Control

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
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error(
        "CONTROL_UNAVAILABLE",
        response.status
      );

      return send(503, {
        error: "CONTROL_UNAVAILABLE",
      });
    }

    const license = await response.json();

    if (typeof license.active !== "boolean") {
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

    // Atualizar a licença diretamente no banco

    const result = await db.rpc(
      "argus_set_license",
      {
        p_active: license.active,
      }
    );

    if (result.error) {
      console.error(
        "LICENSE_SYNC_ERROR",
        result.error.code
      );

      return send(503, {
        error: "LICENSE_SYNC_ERROR",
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

  } catch {
    console.error("SYNC_INTERNAL_ERROR");

    return send(503, {
      error: "SYNC_INTERNAL_ERROR",
    });
  }
}
