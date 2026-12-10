import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getEffectiveAccountId } from "@/lib/auth";
import { PageHeader, Card, EmptyState } from "@/components/ui";
import { FileUploadForm } from "@/components/portal/file-upload-form";
import { resolveFileUrls } from "@/lib/storage";

const FOLDERS = ["WEBOLDAL", "WEBSHOP", "AUTOMATIZACIO", "EGYEDI_RENDSZER", "EGYEB"] as const;
const FOLDER_LABELS: Record<string, string> = {
  WEBOLDAL: "Weboldal anyagok",
  WEBSHOP: "Webshop anyagok",
  AUTOMATIZACIO: "AI automatizáció anyagok",
  EGYEDI_RENDSZER: "Egyedi szoftver anyagok",
  EGYEB: "Egyéb",
};

export default async function PortalFilesPage() {
  const accountId = (await getEffectiveAccountId())!;
  const files = await prisma.fileAsset.findMany({ where: { accountId }, orderBy: { uploadedAt: "desc" } });
  const resolvedUrls = await resolveFileUrls(files.map((f) => f.fileUrl));

  return (
    <div>
      <PageHeader title="Anyagok feltöltése" subtitle="Minden anyag, ami a weboldalad, webshopod, AI automatizációd vagy egyedi szoftvered elkészítéséhez kell – nem kell rendszerezned, csak töltsd fel" />

      <Card className="mb-6">
        <FileUploadForm />
      </Card>

      {FOLDERS.map((folder) => {
        const items = files.filter((f) => f.folder === folder);
        return (
          <div key={folder} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold text-zinc-700">{FOLDER_LABELS[folder]}</h2>
            {items.length === 0 ? (
              <EmptyState text="Még nincs feltöltött anyag" />
            ) : (
              <div className="space-y-1.5">
                {items.map((f) => {
                  const url = resolvedUrls[f.fileUrl] ?? f.fileUrl;
                  return (
                    <a
                      key={f.id}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-2 hover:bg-zinc-50"
                    >
                      {f.fileType === "image" ? (
                        <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-zinc-100">
                          <Image src={url} alt={f.fileName} fill className="object-cover" unoptimized />
                        </div>
                      ) : (
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-zinc-100 text-lg">
                          {f.fileType === "video" ? "🎬" : "📄"}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-800">{f.fileName}</p>
                        <p className="text-xs text-zinc-400">{f.uploadedAt.toLocaleDateString("hu-HU")}</p>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
