import process from "node:process";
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

  if (req.method !== "GET") {
    return send(405, {
      error: "METHOD_NOT_ALLOWED",
    });
  }

  try {
    const controlUrl = process.env.ARGUS_CONTROL_URL;
    const clientId = process.env.ARGUS_CLIENT_ID;
    const licenseKey = process.env.ARGUS_LICENSE_KEY;

    // Diagnóstico das variáveis de ambiente

    if (!controlUrl || !clientId || !licenseKey) {
      return send(503, {
        error: "LICENSE_NOT_CONFIGURED",
        diagnostics: {
          ARGUS_CONTROL_URL: Boolean(controlUrl),
          ARGUS_CLIENT_ID: Boolean(clientId),
          ARGUS_LICENSE_KEY: Boolean(licenseKey),
        },
      });
    }

    const url = new URL("/api/license", controlUrl);

    url.searchParams.set("client_id", clientId);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${licenseKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return send(503, {
        error: "LICENSE_UNAVAILABLE",
        http_status: response.status,
      });
    }

    const data = await response.json();

    if (typeof data.active !== "boolean") {
      return send(503, {
        error: "INVALID_LICENSE_RESPONSE",
      });
    }

    return send(200, {
      active: data.active,
      status: data.active
        ? "active"
        : "suspended",
    });

  } catch {
    return send(503, {
      error: "LICENSE_UNAVAILABLE",
    });
  }
}