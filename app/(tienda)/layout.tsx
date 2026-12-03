import type { ReactNode } from "react";
import { connection } from "next/server";

import { getPublicSiteSnapshot } from "@/lib/site/queries";
import { SiteProvider } from "@/lib/site/use-site";
import { AccountSync } from "@/components/cuenta/AccountSync";
import { WhatsAppChat } from "@/components/common/WhatsAppChat";

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  await connection();
  const snapshot = await getPublicSiteSnapshot();
  return (
    <SiteProvider snapshot={snapshot}>
      <div className="storefront">
        <AccountSync />
        <WhatsAppChat 
          phoneNumber={snapshot.settings.whatsapp}
          companyName={snapshot.settings.storeName}
          messages={
            snapshot.settings.whatsappMessages
              ? [
                  { id: "greeting", label: "Quiero hacer un pedido", text: snapshot.settings.whatsappMessages.greeting },
                  { id: "product", label: "Consultar sobre un ejemplar o producto", text: snapshot.settings.whatsappMessages.product },
                  { id: "general", label: "Información general", text: snapshot.settings.whatsappMessages.general },
                ]
              : undefined
          }
        />
        {children}
      </div>
    </SiteProvider>
  );
}
