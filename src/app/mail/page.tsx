import { cookies } from "next/headers";
import { MailPage } from "@/features/mail/MailPage";
import { WaitForConfirmation } from "@/features/mail/WaitForConfirmation";
import { receiptCookie, validReceipt } from "@/lib/mail/confirmation";
import { createPageMetadata } from "@/lib/seo/metadata";
import { lookupConfirmation } from "@/lib/mail/lookup-confirmation";

export const metadata = createPageMetadata("mail");

type MailRoutePageProps = Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function MailRoutePage({ searchParams }: MailRoutePageProps) {
  if ((await searchParams).confirmed !== "true") return <MailPage />;
  const receipt = (await cookies()).get(receiptCookie)?.value;
  if (!validReceipt(receipt)) return <MailPage />;
  const status = await lookupConfirmation(receipt);
  return (
    <>
      <MailPage confirmed={status === "confirmed"} />
      {status === "pending" && <WaitForConfirmation />}
    </>
  );
}
