"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { getSession } from "@/lib/session";

const allowed = new Set(["pending", "approved", "declined"]);

// Admins only. Changes an account's review status and tells the customer.
export async function setStatus(formData: FormData) {
  const session = await getSession();
  if (!session || session.user.role !== "admin") throw new Error("Not allowed");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !allowed.has(status)) throw new Error("Bad request");

  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.findUserById(id);
  if (!user) throw new Error("Not found");
  await ctx.internalAdapter.updateUser(id, { status });

  if (status === "approved") {
    await sendMail({
      to: user.email,
      subject: "Your DECOM AI account is approved",
      text: `Hi ${user.name},\n\nYour DECOM AI account is approved. Reply to this email or talk to an engineer at ${process.env.BETTER_AUTH_URL ?? ""}/contact to size and request your first machine.\n\nDECOM AI`,
    }).catch(() => {});
  }
  revalidatePath("/admin");
}
