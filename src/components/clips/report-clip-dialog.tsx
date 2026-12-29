import { ReportDialog } from "@/components/report/report-dialog";
import type { MemberActionState } from "@/types/member";
import { REPORT_CATEGORY_OPTIONS } from "@/utils/clips";

/**
 * 檢舉 on a clip (spec video-clips 「前台檢舉對話框」). Nothing renders for the member's own clip.
 * `report` is `reportClipAction` bound to the video on the server.
 */
export function ReportClipDialog({
  report,
  videoId,
  title,
  reported,
  canReport,
  disabledReason,
}: {
  report: (state: MemberActionState, form: FormData) => Promise<MemberActionState>;
  videoId: string;
  title: string;
  reported: boolean;
  canReport: boolean;
  /** Reporting is paused or not in the member's role: the button is disabled with this reason. */
  disabledReason: string | null;
}) {
  if (!reported && !canReport) return null;
  return (
    <ReportDialog
      report={report}
      dialogId={`report-clip-${videoId}`}
      title="檢舉影片"
      categories={REPORT_CATEGORY_OPTIONS}
      reported={reported}
      disabledReason={disabledReason}
    >
      檢舉「<span className="text-ink">{title}</span>」。管理員下架這支影片時，你會得到 2 點。
    </ReportDialog>
  );
}
