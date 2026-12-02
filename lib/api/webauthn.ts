import type { AssertionOptions, AssertionRequest, RegistrationOptions, RegistrationRequest } from "./types";

/** 서버가 보내는 WebAuthn JSON은 바이너리를 base64url 문자열로 담는다. 브라우저 API에는 ArrayBuffer로 넘긴다. */
export function fromBase64Url(text: string): ArrayBuffer {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(text.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return bytes.buffer;
}

export function toBase64Url(buffer: ArrayBuffer): string {
  let binary = "";
  for (const b of new Uint8Array(buffer)) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 이 브라우저가 패스키를 쓸 수 있는지(보안 컨텍스트: https 또는 localhost 필요) */
export const passkeySupported = () => typeof window !== "undefined" && "PublicKeyCredential" in window && !!navigator.credentials;

/** 사용자가 취소했거나 시간이 지난 경우 */
export const isCancelled = (error: unknown) => error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "AbortError");

/** 패스키로 인증한다(로그인 2단계). */
export async function authenticate(options: AssertionOptions): Promise<AssertionRequest> {
  const k = options.publicKey;
  const credential = (await navigator.credentials.get({
    publicKey: {
      challenge: fromBase64Url(k.challenge),
      rpId: k.rpId,
      timeout: k.timeout,
      userVerification: k.userVerification,
      allowCredentials: k.allowCredentials?.map((c) => ({
        type: c.type,
        id: fromBase64Url(c.id),
        transports: c.transports as AuthenticatorTransport[] | undefined,
      })),
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new DOMException("cancelled", "NotAllowedError");
  const r = credential.response as AuthenticatorAssertionResponse;
  return {
    ceremony_id: options.ceremony_id,
    credential: {
      id: credential.id,
      rawId: toBase64Url(credential.rawId),
      type: "public-key",
      authenticatorAttachment: (credential.authenticatorAttachment as "platform" | "cross-platform" | null) ?? null,
      clientExtensionResults: {},
      response: {
        clientDataJSON: toBase64Url(r.clientDataJSON),
        authenticatorData: toBase64Url(r.authenticatorData),
        signature: toBase64Url(r.signature),
        userHandle: r.userHandle ? toBase64Url(r.userHandle) : null,
      },
    },
  };
}

/** 패스키를 새로 등록한다(계정 활성화). */
export async function register(options: RegistrationOptions): Promise<RegistrationRequest> {
  const k = options.publicKey;
  const credential = (await navigator.credentials.create({
    publicKey: {
      rp: k.rp,
      user: { id: fromBase64Url(k.user.id), name: k.user.name, displayName: k.user.displayName },
      challenge: fromBase64Url(k.challenge),
      pubKeyCredParams: k.pubKeyCredParams,
      timeout: k.timeout,
      attestation: k.attestation,
      authenticatorSelection: k.authenticatorSelection,
      excludeCredentials: k.excludeCredentials?.map((c) => ({
        type: c.type,
        id: fromBase64Url(c.id),
        transports: c.transports as AuthenticatorTransport[] | undefined,
      })),
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new DOMException("cancelled", "NotAllowedError");
  const r = credential.response as AuthenticatorAttestationResponse;
  return {
    ceremony_id: options.ceremony_id,
    credential: {
      id: credential.id,
      rawId: toBase64Url(credential.rawId),
      type: "public-key",
      authenticatorAttachment: (credential.authenticatorAttachment as "platform" | "cross-platform" | null) ?? null,
      clientExtensionResults: {},
      response: {
        clientDataJSON: toBase64Url(r.clientDataJSON),
        attestationObject: toBase64Url(r.attestationObject),
        transports: r.getTransports?.() ?? [],
      },
    },
  };
}
