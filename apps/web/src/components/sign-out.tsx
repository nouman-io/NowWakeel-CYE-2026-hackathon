import { Button } from "./form-fields";
import { signOut } from "@/lib/auth/actions";

export function SignOut() {
  return <form action={signOut}><Button type="submit">Sign out</Button></form>;
}
