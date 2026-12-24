import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { EventRulesForm, RulesSourcePicker, type RulesSource } from "@/components/racing/event-rules";
import { fetchRaceEventOptions, fetchRaceEventRules } from "@/lib/member-session";
import { pageMetadata } from "@/lib/page-metadata";
import type { EventRulesForm as RulesFormData, RaceEventOptions } from "@/types/race-event";
import type { ProfileDefaults, ProfileParams } from "@/types/race-profile";
import { rulesSourceOf, rulesSourceText } from "@/utils/race-event";
import { parseRulesSource, profileFormValues } from "@/utils/race-profile-form";
import { setRaceEventRulesAction } from "../../../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return pageMetadata({
    title: "修改規則",
    description: "修改 Assetto Corsa 賽事的規則。",
    path: `/games/assetto-corsa/events/${id}/rules`,
    robots: { index: false },
  });
}

type Rules = ProfileDefaults & Partial<ProfileParams>;

/** Which rules the form starts from: `?from=` (改從設定檔帶入), else the event's own. */
function startingRules(form: RulesFormData, options: RaceEventOptions, from: string | undefined) {
  const choice = parseRulesSource(from);
  const timed = (rules: Rules) => !rules.sessions.race && !rules.sessions.qualify;
  const eventTimed = timed(form.params as Rules);
  if (choice?.kind === "profile") {
    const profile = options.profiles.find((item) => item.id === choice.id);
    if (profile?.params && profile.version !== undefined && profile.timeAttack === eventTimed) {
      const source: RulesSource = {
        kind: "profile",
        id: profile.id,
        name: profile.name,
        version: profile.version,
        visibility: profile.visibility,
      };
      return { source, params: profile.params as Rules, loaded: true };
    }
  }
  if (choice?.kind === "template") {
    const template = options.templates?.find((item) => item.code === choice.id);
    if (template && timed(template.defaults) === eventTimed) {
      const source: RulesSource = { kind: "template", code: template.code, name: template.label };
      return { source, params: template.defaults as Rules, loaded: true };
    }
  }
  return form.source ? { source: form.source, params: form.params as Rules, loaded: false } : null;
}

/**
 * Changing an event's rules before the server starts (spec race-events「開服前修改規則」「修改規則時標出 BOP 的
 * 變化」): the event's rules in the profile form, 改從設定檔帶入 through `?from=`, each car whose BOP the table
 * would change marked, and 這次的調整. Only the event's managers; anyone else gets a note and a way back.
 */
export default async function RaceEventRulesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const [read, optionsRead] = await Promise.all([fetchRaceEventRules(id), fetchRaceEventOptions()]);
  if (read.status === "not-found") notFound();
  const eventHref = `/games/assetto-corsa/events/${id}`;
  const form = read.status === "ok" ? read.data : null;
  const options = optionsRead.status === "ok" ? optionsRead.data : null;
  const start = form && options ? startingRules(form, options, from) : null;
  const eventTimed = form ? !form.params.sessions.race && !form.params.sessions.qualify : false;
  const sameKind = (timeAttack: boolean) => timeAttack === eventTimed;
  const missingCars =
    start && options?.rulesOptions
      ? (start.params.cars ?? []).filter((car) => !options.rulesOptions?.cars.some((item) => item.id === car.carId))
          .length
      : 0;

  const note =
    read.status === "signed-out"
      ? "修改規則需要先登入會員。"
      : read.status === "denied"
        ? "只有這場賽事的開場者可以修改規則。"
        : form && !form.editable
          ? "伺服器已經開啟或賽事已結束，不能再修改規則。"
          : !options?.rulesOptions || !options.saveChoices
            ? "目前無法載入規則的選項，請稍後再試。"
            : null;

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href={eventHref} className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> {form ? `${form.code} ${form.title}` : "回到賽事"}
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="GAMES / ASSETTO CORSA / RULES"
            title="修改規則"
            description={
              form
                ? `${rulesSourceText(rulesSourceOf(form))}。送出後依目前的 BOP 表重做規則，報名名單、狀態與時間不變。`
                : undefined
            }
            actions={read.status === "signed-out" ? <TextLink href="/member/login">會員登入</TextLink> : undefined}
          />
        </div>
        {note ? (
          <p role="note" className="mt-section-tight text-body text-ink-secondary" data-rules-note>
            {note}
            <TextLink href={eventHref} className="ml-2">
              回到賽事頁
            </TextLink>
          </p>
        ) : (
          form &&
          options?.rulesOptions &&
          options.saveChoices && (
            <div className="mt-section-tight flex flex-col gap-section-tight">
              <RulesSourcePicker
                action={`${eventHref}/rules`}
                label="改從設定檔帶入"
                profiles={options.profiles
                  .filter((profile) => sameKind(profile.timeAttack))
                  .map((profile) => ({
                    value: `profile:${profile.id}`,
                    label: `${profile.name}（${profile.visibility === "private" ? "私人" : "共用"}・${
                      profile.trackName ?? "賽道已不在清單"
                    }）`,
                  }))}
                templates={(options.templates ?? [])
                  .filter((template) =>
                    sameKind(!template.defaults.sessions.race && !template.defaults.sessions.qualify),
                  )
                  .map((template) => ({ value: `template:${template.code}`, label: `範本：${template.label}` }))}
                selected={start?.loaded ? (from ?? "") : ""}
              />
              {start ? (
                <div className="flex flex-col gap-6">
                  {missingCars > 0 && (
                    <p role="note" className="text-body text-warning" data-missing-content>
                      有 {missingCars} 台車已不在車種清單，送出時會從規則移除。
                    </p>
                  )}
                  <EventRulesForm
                    key={from ?? "event"}
                    action={setRaceEventRulesAction.bind(null, id)}
                    rulesOptions={options.rulesOptions}
                    saveChoices={options.saveChoices}
                    source={start.source}
                    initial={profileFormValues(start.params)}
                    bopChanges={start.loaded ? [] : form.bopChanges}
                  />
                </div>
              ) : (
                <p className="text-body text-ink-secondary" data-rules-empty>
                  這場賽事原本的設定檔已不在或看不到，請先改從設定檔或範本帶入。
                </p>
              )}
            </div>
          )
        )}
      </Section>
    </main>
  );
}
