import { redirect } from "next/navigation";

export default function AccountsSetupRedirectPage() {
  redirect("/dashboard/accounts/setup");
}
