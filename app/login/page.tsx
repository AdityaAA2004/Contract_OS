import { redirect } from "next/navigation";

// Delegates to the Route Handler which can set the PKCE cookie before redirecting to WorkOS
export default function LoginPage() {
  redirect("/api/auth/login");
}
