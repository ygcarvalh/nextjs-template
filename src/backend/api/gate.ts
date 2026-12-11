import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/backend/api/session-cookie";
import { applyRotation, rotateSession } from "@/backend/api/session-rotation";
import type { SessionGate } from "@/backend/contract";

export const sessionGate: SessionGate = {
  async open(request, forwarded, requestId) {
    const rotation = await rotateSession(
      {
        access: request.cookies.get(ACCESS_COOKIE)?.value,
        refresh: request.cookies.get(REFRESH_COOKIE)?.value,
      },
      forwarded,
      requestId,
    );
    return {
      signedIn: rotation.signedIn,
      seal: (response) => applyRotation(response, rotation),
    };
  },
};
