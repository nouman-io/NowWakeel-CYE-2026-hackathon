import { identityRequest, type Identity } from "./identity";
import { authClient } from "./server";

export async function emailChangeAccess(writable = false) {
  const auth = await authClient(writable);
  const session = (await auth?.auth.getSession())?.data.session;
  if (!auth || !session) return null;
  const { data: identity } = await identityRequest<Identity>("/me", session.access_token);
  if (!identity) return null;
  const { roles, restricted } = identity.permissions;
  if (restricted || roles.includes("admin") || roles.includes("reviewer")) return null;
  if (!identity.profileComplete && !roles.includes("lawyer")) return null;
  const { data, error } = await auth.auth.getUser();
  if (error || !data.user?.email || data.user.id !== identity.id) return null;
  return { auth, user: data.user, email: data.user.email };
}
