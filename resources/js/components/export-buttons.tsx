import { FileSpreadsheetIcon, FileTextIcon } from "lucide-react";
import { route } from "ziggy-js";

import { DownloadButton } from "@/components/download-button";
import type { QueryValue } from "@/lib/url";

interface ExportButtonsProps {
  /** Route that takes a `{format}` parameter, e.g. "users.export" (TableExport::FORMATS). */
  routeName: string;
  /** The list's active query (`state.query` from useTableQuery), so the file matches the table. */
  params: Record<string, QueryValue>;
}

/** Excel and PDF download buttons for a list's toolbar. */
export function ExportButtons({ routeName, params }: ExportButtonsProps) {
  return (
    <>
      <DownloadButton
        href={route(routeName, { format: "xlsx" })}
        params={params}
        icon={FileSpreadsheetIcon}
      >
        Excel
      </DownloadButton>
      <DownloadButton href={route(routeName, { format: "pdf" })} params={params} icon={FileTextIcon}>
        PDF
      </DownloadButton>
    </>
  );
}
