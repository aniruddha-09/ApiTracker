import { prisma } from "./prisma";

export async function getStatusPage(slug: string) {
  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  return prisma.user.findUnique({
    where: { statusPageSlug: slug },
    include: {
      monitors: {
        include: {
          checks: {
            where: { startedAt: { gte: since } },
            orderBy: { startedAt: "asc" },
          },
          incidents: { orderBy: { openedAt: "desc" }, take: 8 },
        },
        orderBy: { name: "asc" },
      },
    },
  });
}

export function utcDayBuckets(now = new Date()) {
  return Array.from({ length: 90 }, (_, index) => {
    const day = new Date(now);
    day.setUTCHours(0, 0, 0, 0);
    day.setUTCDate(day.getUTCDate() - (89 - index));
    const next = new Date(day);
    next.setUTCDate(day.getUTCDate() + 1);
    return { day, next };
  });
}
