import { redirect } from "next/navigation"

/**
 * There is no accounts list yet (GET /admin/users is coming). Until it lands, the bare URL goes to the
 * report queue inside the admin shell instead of a 404; account pages stay at /admin/users/{id}.
 */
export default function AdminUsersIndex() {
  redirect("/admin/reports")
}
