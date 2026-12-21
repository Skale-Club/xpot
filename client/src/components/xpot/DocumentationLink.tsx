import { useT } from "@/i18n";
import { commonMessages } from "@/i18n/messages/common";

export function DocumentationLink({ className }: { className: string }) {
  const t = useT(commonMessages);
  const path = t.lang === "en" ? "/" : `/${t.lang}/`;

  return (
    <a href={`https://docs.xpot.place${path}`} className={className}>
      {t("documentation")}
    </a>
  );
}
