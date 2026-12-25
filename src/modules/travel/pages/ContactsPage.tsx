import { Link } from "@tanstack/react-router";
import { Building2, Clock, FileText, Mail, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolvePublicSupportEmail, SITE_BRAND } from "@/lib/site-config";
import { useApp } from "@/modules/shared/store";
import { PageHeader } from "@/modules/shared/ui/primitives";
import { TravelShell } from "../TravelShell";

export function ContactsPage() {
  const app = useApp();
  const supportEmail = resolvePublicSupportEmail(
    app.settings.operatorContactEmail,
    app.settings.supportEmail,
  );
  const legalName = app.settings.operatorLegalName?.trim() || SITE_BRAND;
  const legalStatus = app.settings.operatorStatus?.trim() || "";
  const edrpou = app.settings.operatorEdrpou?.trim() || "";
  const legalAddress = app.settings.operatorAddress?.trim() || "";

  return (
    <TravelShell>
      <div className="space-y-6">
        <nav aria-label="Хлібні крихти" className="text-xs text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link to="/" search={{}} className="hover:text-foreground">
                Головна
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-foreground">Контакти</li>
          </ol>
        </nav>

        <PageHeader
          title="Контакти та підтримка ROVVELA"
          description="Офіційні канали зв'язку з командою платформи щодо технічної підтримки, співпраці з власниками житла та юридичних запитів."
        />

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F4C45]">
              <Mail className="size-4 shrink-0" />
              Служба підтримки користувачів
            </div>
            <h2 className="mt-2 font-display text-lg font-semibold text-foreground">
              Зв&apos;язатися з нами електронною поштою
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              З питань роботи платформи, облікового запису, бронювань, розміщення оголошень або
              захисту персональних даних звертайтеся на офіційну адресу підтримки:
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${supportEmail}`}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F4C45] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
              >
                <Mail className="size-4" />
                {supportEmail}
              </a>
              <Button variant="outline" asChild className="min-h-[42px]">
                <Link to="/account/support">Тікети у кабінеті</Link>
              </Button>
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="size-3.5 shrink-0" />
              Орієнтовний час відповіді на звернення — у робочий час, до 1–2 робочих днів.
            </p>
          </section>

          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F4C45]">
              <Building2 className="size-4 shrink-0" />
              Відомості про Оператора платформи
            </div>
            <h2 className="mt-2 font-display text-lg font-semibold text-foreground">{legalName}</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex flex-wrap justify-between gap-2 border-b pb-2">
                <dt className="text-muted-foreground">Статус</dt>
                <dd className="font-medium text-foreground">
                  {legalStatus || "Заповнюється Оператором перед комерційним запуском"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b pb-2">
                <dt className="text-muted-foreground">ЄДРПОУ / РНОКПП</dt>
                <dd className="font-mono text-foreground">{edrpou || "Уточнюється Оператором"}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b pb-2">
                <dt className="text-muted-foreground">Юридична адреса</dt>
                <dd className="text-right font-medium text-foreground">
                  {legalAddress || "Україна (детальна адреса вказується Оператором)"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">Електронна пошта</dt>
                <dd>
                  <a href={`mailto:${supportEmail}`} className="font-medium text-[#0F4C45] hover:underline">
                    {supportEmail}
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="rounded-2xl border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-foreground">
                <ShieldCheck className="size-4 text-[#0F4C45]" />
                Важлива інформація про розрахунки
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                ROVVELA є інформаційною онлайн-платформою для пошуку та бронювання житла в
                Україні. Оплата за проживання здійснюється безпосередньо між мандрівником і
                власником житла на узгоджених умовах.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild className="min-h-[40px]">
                <Link to="/about">
                  <MapPin className="size-3.5" /> Про платформу
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="min-h-[40px]">
                <Link to="/legal">
                  <FileText className="size-3.5" /> Юридичні документи
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </TravelShell>
  );
}
