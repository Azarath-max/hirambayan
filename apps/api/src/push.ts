import { prisma } from "./prisma.js";

type PushMessage = { to: string; title: string; body: string; data?: Record<string, string> };

export async function sendExpoPush(messages: PushMessage[]) {
  const valid = messages.filter((m) => /^ExponentPushToken\[.+\]|^ExpoPushToken\[.+\]/.test(m.to));
  if (valid.length === 0) return;
  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(valid),
    });
  } catch (err) {
    console.error("Expo push send failed", err);
  }
}

export async function pushToUser(userId: string, title: string, body: string, data?: Record<string, string>) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { expoPushToken: true } as any });
  const token = (user as any)?.expoPushToken as string | null | undefined;
  if (!token) return;
  await sendExpoPush([{ to: token, title, body, data }]);
}
