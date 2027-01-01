import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function requireUser() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return null;
  }
  return prisma.user.findUnique({ where: { id: userId } });
}

export async function requireUserId() {
  const session = await auth();
  return session?.user?.id ?? null;
}
