import { TXLINE_BASE_URL, API_TOKEN, getJWT } from "./txline-client";
import { logAgentEvent } from "./agentLog";

export async function connectStream(endpoint: string, handler: (data: any) => void) {
  const url = `${TXLINE_BASE_URL}/api/${endpoint}/stream`;
  console.log(`🔌 Connecting to ${url}...`);

  const connect = async () => {
    try {
      const jwt = await getJWT();
      console.log(`🔐 Fresh JWT obtained for ${endpoint}`);

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${jwt}`,
          "X-Api-Token": API_TOKEN,
          Accept: "text/event-stream",
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        throw new Error(`Stream failed: ${response.status}`);
      }

      console.log(`✅ Connected to ${endpoint} stream`);
      logAgentEvent({
        actionType: "stream_connected",
        title: `Connected to TxLINE ${endpoint} stream`,
        detail: `Live ${endpoint} feed is now streaming. Agent will react to incoming events in real time.`,
        status: "success",
      });
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("data:")) {
            const jsonStr = line.slice(5).trim();
            if (jsonStr && jsonStr !== "[DONE]") {
              try {
                const data = JSON.parse(jsonStr);
                handler(data);
              } catch {
                // ignore parse errors
              }
            }
          }
        }
      }
    } catch (err) {
      console.error(`❌ ${endpoint} stream error:`, err);
      logAgentEvent({
        actionType: "stream_error",
        title: `Lost connection to ${endpoint} stream`,
        detail: err instanceof Error ? err.message : String(err),
        status: "error",
      });
    }

    console.log(`🔄 Reconnecting ${endpoint} in 5s...`);
    logAgentEvent({
      actionType: "stream_reconnecting",
      title: `Reconnecting to ${endpoint} stream`,
      detail: "Retrying in 5 seconds — agent stays resilient to transient network drops.",
      status: "warning",
    });
    setTimeout(() => connect(), 5000);
  };

  connect();
}