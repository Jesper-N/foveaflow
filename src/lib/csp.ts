const encoder = new TextEncoder();

export const sha256Bytes = async (value: string) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));

export const inlineScriptHash = async (script: string) => {
  const bytes = await sha256Bytes(script);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }

  return `sha256-${btoa(binary)}` as const;
};
