import { setAuthTokenGetter } from "@workspace/api-client-react";
import { getToken } from "@/lib/auth";

// Automatically add token to all requests
setAuthTokenGetter(() => {
  return getToken();
});
