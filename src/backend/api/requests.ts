import "server-only";
import { apiGet } from "@/backend/api/client";
import type { RequestLog } from "@/backend/contract";
import { toApiQuery } from "@/features/requests/filters";
import { type RequestPage, requestPageSchema } from "@/features/requests/types";

export const apiRequests: RequestLog = {
  async list(filters) {
    const page = await apiGet<RequestPage>(`/requests?${toApiQuery(filters)}`);
    const parsed = requestPageSchema.safeParse(page);
    return parsed.success ? parsed.data : null;
  },
};
