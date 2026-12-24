import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { PageHeader } from "@/components/brand/page-header";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { GuideButton } from "@/components/guide/guide-button";
import { CreateRaceEventForm, RulesSourcePicker, type RulesSource } from "@/components/racing/event-rules";
import { fetchRaceEventOptions } from "@/lib/member-session";
import { fetchGuide } from "@/lib/public-content-client";
import type { RaceEventOptions } from "@/types/race-event";
import type { ProfileDefaults, ProfileParams } from "@/types/race-profile";
import { parseRulesSource, profileFormValues } from "@/utils/race-profile-form";
import { createRaceEventAction } from "../actions";

export const metadata: Metadata = pageMetadata({
  title: "開設賽事",
  description: "開設 XenoPhobiA 的 Assetto Corsa 賽車賽事。",
  path: "/games/assetto-corsa/new",
  robots: { index: false },
});

const PAGE = "/games/assetto-corsa/new";

/** A template with only practice is a time attack (the backend's rule, for the time fields' tags only). */
const practiceOnly = (sessions: ProfileDefaults["sessions"]) => !sessions.race && !sessions.qualify;

/** What `?from=` loads: the rules, where they came from and whether it is a timed event; null = nothing yet. */
function loaded(options: RaceEventOptions, from: string | undefined) {
  const choice = parseRulesSource(from);
  if (choice?.kind === "profile") {
    const profile = options.profiles.find((item) => item.id === choice.id);
    if (!profile?.params || profile.version === undefined) return null;
    const source: RulesSource = {
      kind: "profile",
      id: profile.id,
      name: profile.name,
      version: profile.version,
      visibility: profile.visibility,
    };
    return {
      source,
      params: profile.params as ProfileDefaults & Partial<ProfileParams>,
      timed: profile.timeAttack,
      missing: profile.preview.missing,
    };
  }
  if (choice?.kind === "template") {
    const template = options.templates?.find((item) => item.code === choice.id);
    if (!template) return null;
    const source: RulesSource = { kind: "template", code: template.code, name: template.label };
    return { source, params: template.defaults, timed: practiceOnly(template.defaults.sessions), missing: null };
  }
  return null;
}

/**
 * Opening a racing event (spec race-events「開設賽事頁」「開場時調整規則」): one page. A GET form loads a profile or
 * a template (`?from=profile:<id>` / `?from=template:<code>`), then one form holds the event, the rules (editable)
 * and 這次的調整. Nothing loaded = only the note and a disabled open button.
 */
export default async function NewRaceEventPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [read, hostGuide, { from }] = await Promise.all([
    fetchRaceEventOptions(),
    fetchGuide("race-host").catch(() => null),
    searchParams,
  ]);
  const options = read.status === "ok" ? read.data : null;
  const current = options ? loaded(options, from) : null;

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/games/assetto-corsa" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> Assetto Corsa 賽事
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow="GAMES / ASSETTO CORSA / NEW"
            title="開設賽事"
            description={
              read.status === "ok"
                ? "從設定檔或範本帶入規則，可以直接調整再開場；開場時規則會拍成快照，之後改設定檔不影響這場。"
                : read.status === "signed-out"
                  ? "開設賽事需要先登入會員。"
                  : "目前的角色不能開設賽車賽事。需要的話請聯絡管理員。"
            }
            actions={
              read.status === "signed-out" ? (
                <TextLink href="/member/login">會員登入</TextLink>
              ) : read.status === "ok" && hostGuide ? (
                <GuideButton guide={hostGuide} label="怎麼管理？" />
              ) : undefined
            }
          />
        </div>
        {options && (
          <div className="mt-section-tight flex flex-col gap-section-tight">
            {options.servers.length === 0 ? (
              <p className="text-body text-ink-secondary">
                目前沒有可以開賽事的 AC 伺服器，請管理員先在後台設定格位上限。
              </p>
            ) : !options.rulesOptions || !options.saveChoices ? (
              <p className="text-body text-ink-secondary">網站正在更新，請稍後再開設賽事。</p>
            ) : (
              <>
                <RulesSourcePicker
                  action={PAGE}
                  profiles={options.profiles.map((profile) => ({
                    value: `profile:${profile.id}`,
                    label: `${profile.name}（${profile.visibility === "private" ? "私人" : "共用"}・${
                      profile.trackName ?? "賽道已不在清單"
                    }${profile.timeAttack ? "・計時賽" : ""}）`,
                  }))}
                  templates={(options.templates ?? []).map((template) => ({
                    value: `template:${template.code}`,
                    label: `範本：${template.label}`,
                  }))}
                  selected={current ? (from ?? "") : ""}
                />
                {current ? (
                  <div className="flex flex-col gap-6">
                    {current.missing && (current.missing.track || current.missing.carCount > 0) && (
                      <ul role="note" className="flex flex-col gap-1 text-body text-warning" data-missing-content>
                        {current.missing.track && <li>這份設定檔的賽道已不在清單，請另選賽道。</li>}
                        {current.missing.carCount > 0 && (
                          <li>有 {current.missing.carCount} 台車已不在車種清單，開場時會從規則移除。</li>
                        )}
                      </ul>
                    )}
                    <CreateRaceEventForm
                      key={from}
                      action={createRaceEventAction}
                      options={options}
                      rulesOptions={options.rulesOptions}
                      saveChoices={options.saveChoices}
                      source={current.source}
                      initial={profileFormValues(current.params)}
                      timed={current.timed}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-4" data-rules-empty>
                    <p className="text-body text-ink-secondary">請先選設定檔或範本</p>
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center rounded-sm bg-cta px-5 py-3 text-body font-medium text-cta-ink opacity-60"
                    >
                      開設賽事
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Section>
    </main>
  );
}
