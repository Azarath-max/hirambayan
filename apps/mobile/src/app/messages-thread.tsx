import { useEffect } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// Free chat between lender and borrower was replaced by the structured handoff
// form, so old links/bookmarks to this route land on the new screen instead.
export default function MessagesThreadRedirect() {
  const router = useRouter();
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = param(params.bookingId).trim();

  useEffect(() => {
    if (bookingId) router.replace({ pathname: "/handoff", params: { bookingId } });
    else router.replace("/messages");
  }, [bookingId, router]);

  return null;
}
