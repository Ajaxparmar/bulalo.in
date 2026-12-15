"use server";

import { redirect } from "next/navigation";
import { loginDestination } from "@/app/lib/login";

export async function loginAction(formData: FormData) {
  redirect(await loginDestination(formData));
}
