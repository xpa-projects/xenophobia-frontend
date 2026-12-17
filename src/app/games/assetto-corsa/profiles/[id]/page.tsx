import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { notFound } from "next/navigation";
import { Heading } from "@/components/brand/typography";
import { PageHeader } from "@/components/brand/page-header";
import { GuideButton } from "@/components/guide/guide-button";
import { Section } from "@/components/brand/section";
import { TextLink } from "@/components/brand/text-link";
import { ProfileAccessNote } from "@/components/racing/profile-access";
import { PrivateQuotaFullNote } from "@/components/racing/private-quota";
import { ProfileForm } from "@/components/racing/profile-form";
import { ProfilePageLayout, SECTION_SCROLL_MARGIN, type ProfileSection } from "@/components/racing/profile-layout";
import { BoundaryNotes } from "@/components/racing/penalty-fields";
import { RuleGroupList } from "@/components/racing/rule-tables";
import { CopyProfileForm, DeleteProfileForm } from "@/components/racing/profile-side-forms";
import { fetchRaceProfile, fetchRaceProfileOptions } from "@/lib/member-session";
import { fetchGuide } from "@/lib/public-content-client";
import type { BopSource, RaceProfileDetail } from "@/types/race-profile";
import { formatTaipeiDateTime } from "@/utils/datetime";
import { boundaryNotes, profileFormValues } from "@/utils/race-profile-form";
import { copyRaceProfileAction, deleteRaceProfileAction, updateRaceProfileAction } from "../actions";

export const metadata: Metadata = pageMetadata({
  title: "賽車設定檔",
  description: "XenoPhobiA 的 Assetto Corsa 賽車設定檔。",
  path: "/games/assetto-corsa/profiles",
  robots: { index: false },
});

const SOURCE_TEXT: Record<BopSource, string> = {
  profile: "設定檔覆寫",
  track: "賽道",
  general: "通用組",
  none: "沒有 BOP",
};

/** Where a car's BOP came from: the table by name when the backend gives it (「Spa 的表」). */
function sourceText(bop: RaceProfileDetail["cars"][number]["effectiveBop"]): string {
  if (bop.source === "track" && bop.tableName) return `${bop.tableName} 的表`;
  return SOURCE_TEXT[bop.source];
}

/** What an event opened now would use for each car (spec race-profiles「設定檔頁顯示實際的 BOP」). */
function EffectiveBop({ profile }: { profile: RaceProfileDetail }) {
  return (
    <ul className="divide-y divide-line-subtle border-y border-line-subtle">
      {profile.cars.map((car) => {
        const bop = car.effectiveBop;
        return (
          <li key={car.carId} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
            <span className="text-body text-ink">
              {car.name ?? "已刪除的車種"}
              {car.maxCount !== null && <span className="text-caption text-ink-muted">・最多 {car.maxCount} 台</span>}
              {(car.skins ?? []).length > 0 && (
                <span className="text-caption text-ink-muted" data-car-skins>
                  ・車漆 {car.skins.map((skin) => skin.name).join("、")}
                </span>
              )}
            </span>
            <span className="text-body text-ink-secondary" data-bop-source={bop.source}>
              {bop.source === "none" ? "沒有 BOP" : `${bop.ballastKg} kg・${bop.restrictor}%（${sourceText(bop)}）`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** One racing profile: its real BOP, then the edit form (or the rules read only, per the backend's canEdit), copy and delete. */
export default async function RaceProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [read, optionsRead, hostGuide] = await Promise.all([
    fetchRaceProfile(id),
    fetchRaceProfileOptions(),
    fetchGuide("race-host").catch(() => null),
  ]);
  if (read.status === "signed-out" || read.status === "denied") return <ProfileAccessNote reason={read.status} />;
  if (read.status === "not-found") notFound();
  if (optionsRead.status !== "ok") return <ProfileAccessNote reason="denied" />;
  const profile = read.data;
  const options = optionsRead.data;
  const missingCars = profile.cars.filter((car) => profile.missing.carIds.includes(car.carId));

  // The page's blocks after the form (or the read-only rules), in the contents too (spec race-profiles「前台的設定檔頁」).
  const after: ProfileSection[] = [
    {
      id: "profile-bop",
      label: "實際的 BOP",
      content: (
        <section aria-labelledby="profile-bop-title">
          <Heading level={2} id="profile-bop-title">
            實際的 BOP
          </Heading>
          <p className="mt-2 text-caption text-ink-secondary">
            {profile.track.name ?? "賽道已不在清單"}・現在開場時每台車會用的數字；沒有覆寫的車依 BOP 表帶入。
          </p>
          <div className="mt-4">
            <EffectiveBop profile={profile} />
          </div>
        </section>
      ),
    },
    {
      id: "profile-copy",
      label: "複製",
      content: (
        <section aria-labelledby="profile-copy-title" className="max-w-xl">
          <Heading level={2} id="profile-copy-title">
            複製
          </Heading>
          <p className="mt-2 text-caption text-ink-secondary">複製一份同樣的規則；要換共用或私人，也是用複製。</p>
          <div className="mt-4 empty:hidden">
            <PrivateQuotaFullNote quota={options.privateQuota} />
          </div>
          <div className="mt-6">
            <CopyProfileForm
              action={copyRaceProfileAction.bind(null, profile.id)}
              visibilities={options.visibilities}
              defaultName={`${profile.name} 的複本`.slice(0, 40)}
            />
          </div>
        </section>
      ),
    },
    {
      id: "profile-delete",
      label: "刪除",
      content: (
        <section aria-labelledby="profile-delete-title" className="max-w-xl">
          <Heading level={2} id="profile-delete-title">
            刪除
          </Heading>
          {profile.canDelete ? (
            <div className="mt-6">
              <DeleteProfileForm
                action={deleteRaceProfileAction.bind(null, profile.id, profile.version)}
                name={profile.name}
              />
            </div>
          ) : (
            <p className="mt-2 text-caption text-ink-secondary">共用設定檔只能由管理員刪除，需要時請聯絡管理員。</p>
          )}
        </section>
      ),
    },
  ];

  const notes = boundaryNotes(
    options.tracks.find((track) => track.id === profile.params.trackId),
    profile.params.penalties.items,
    options.penaltyItems,
  );
  const rulesSection: ProfileSection = {
    id: "profile-rules",
    label: "規則",
    content: (
      <section aria-labelledby="profile-rules-title">
        <Heading level={2} id="profile-rules-title">
          規則
        </Heading>
        <p role="note" className="mt-2 text-caption text-ink-secondary">
          修改共用設定檔需要管理員開放權限，可以先複製成私人設定檔。
        </p>
        <div className="mt-6">
          <RuleGroupList
            rules={{
              params: profile.params,
              track: {
                folder: profile.track.folder ?? "",
                layout: profile.track.layout ?? "",
                name: profile.track.name ?? "賽道已不在清單",
              },
              cars: [],
              labels: profile.labels,
            }}
            profileName={profile.name}
            headingLevel="h3"
            idPrefix="profile-rules"
            className="md:grid-cols-2"
          />
        </div>
        {notes.length > 0 && (
          <div className="mt-6">
            <BoundaryNotes notes={notes} />
          </div>
        )}
      </section>
    ),
  };

  return (
    <main id="main">
      <Section spacing="tight" labelledBy="page-title">
        <TextLink href="/games/assetto-corsa/profiles" className="text-body text-ink-secondary hover:text-ink">
          <span aria-hidden="true">←</span> 賽車設定檔
        </TextLink>
        <div className="mt-10">
          <PageHeader
            eyebrow={`RACING / PROFILES / ${profile.visibility === "private" ? "PRIVATE" : "SHARED"}`}
            title={profile.name}
            description={`${profile.visibility === "private" ? "私人" : "共用"}・第 ${profile.version} 版・最後由 ${
              profile.updatedBy ?? "已離開的會員"
            } 於 ${formatTaipeiDateTime(profile.updatedAt)} 修改`}
            actions={hostGuide ? <GuideButton guide={hostGuide} label="怎麼設定？" /> : undefined}
          />
        </div>

        {(profile.missing.track || missingCars.length > 0 || profile.missing.bopTrack) && (
          <div role="alert" className="mt-8 border-l-2 border-destructive pl-3 text-body text-destructive">
            {profile.missing.track && <p>這份設定檔的賽道已不在賽道清單，請改選一條賽道再儲存。</p>}
            {missingCars.length > 0 && (
              <p>有 {missingCars.length} 台已刪除的車種不在車種清單，儲存時會從設定檔移除。</p>
            )}
            {profile.missing.bopTrack && (
              <p>BOP 表選的賽道已不在賽道清單，目前跟著設定檔的賽道；儲存時會改回跟著賽道。</p>
            )}
          </div>
        )}

        <div className="mt-section-tight">
          {profile.canEdit ? (
            <ProfileForm
              key={profile.version}
              action={updateRaceProfileAction.bind(null, profile.id)}
              options={options}
              initial={profileFormValues(profile.params, { name: profile.name, visibility: profile.visibility })}
              version={profile.version}
              submitLabel="儲存設定檔"
              after={after}
            />
          ) : (
            <ProfilePageLayout toc={[rulesSection, ...after].map(({ id, label }) => ({ id, label }))}>
              {[rulesSection, ...after].map((section) => (
                <div key={section.id} id={section.id} className={SECTION_SCROLL_MARGIN}>
                  {section.content}
                </div>
              ))}
            </ProfilePageLayout>
          )}
        </div>
      </Section>
    </main>
  );
}
