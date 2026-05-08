import { useMemo, useState } from "react";
import { useParams } from "react-router";
import { CheckCircle2, FileText, ShieldCheck, Upload } from "lucide-react";

type FumigationRecord = {
  id: string;
  recordName: string;
  date: string;
  time: string;
  sector: string;
  product: string;
  responsible: string;
  notes: string;
};

const eventsStorageKey = "greencontrol:fumigation-events";
const documentsStorageKey = "greencontrol:fumigation-documents";

const externalRequirements: Record<string, { title: string; helper: string; owner: string }> = {
  "907462815336": {
    title: "Certificado de Tratamiento",
    helper: "Documento emitido por GreenControl para respaldar el tratamiento aplicado.",
    owner: "GreenControl",
  },
};

function parseRecords(): FumigationRecord[] {
  const rawRecords = window.localStorage.getItem(eventsStorageKey);

  if (!rawRecords) {
    return [];
  }

  try {
    return JSON.parse(rawRecords) as FumigationRecord[];
  } catch {
    return [];
  }
}

function parseUploadedFiles(): Record<string, Record<string, string>> {
  const rawFiles = window.localStorage.getItem(documentsStorageKey);

  if (!rawFiles) {
    return {};
  }

  try {
    return JSON.parse(rawFiles) as Record<string, Record<string, string>>;
  } catch {
    return {};
  }
}

function formatRecordDate(date: string) {
  return new Date(date).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function ExternalUploadPage() {
  const { recordId, requirementId } = useParams();
  const [fileName, setFileName] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const records = useMemo(() => parseRecords(), []);
  const record = records.find((item) => item.id === recordId);
  const requirement = requirementId ? externalRequirements[requirementId] : null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!record || !requirementId || !fileName) {
      return;
    }

    const uploadedFiles = parseUploadedFiles();
    window.localStorage.setItem(
      documentsStorageKey,
      JSON.stringify({
        ...uploadedFiles,
        [record.id]: {
          ...(uploadedFiles[record.id] ?? {}),
          [requirementId]: fileName,
        },
      })
    );
    setIsSubmitted(true);
  };

  if (!record || !requirement) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f9fafb] px-[16px]">
        <div className="w-full max-w-[460px] rounded-[8px] border border-[#dfe3e8] bg-white p-[22px] text-center shadow-[0px_10px_30px_rgba(22,28,36,0.08)]">
          <p className="font-['Poppins:SemiBold',sans-serif] text-[18px] text-[#161c24]">
            Link no disponible
          </p>
          <p className="mt-[8px] font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.6] text-[#637381]">
            La solicitud no existe o ya no está disponible.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <header className="border-b border-[#dfe3e8] bg-white">
        <div className="mx-auto flex max-w-[860px] items-center gap-[12px] px-[18px] py-[16px]">
          <div className="flex size-[42px] items-center justify-center rounded-[8px] bg-[#e8f5e9] text-[#00512f]">
            <ShieldCheck className="h-[22px] w-[22px]" />
          </div>
          <div>
            <p className="font-['Poppins:SemiBold',sans-serif] text-[16px] text-[#161c24]">
              Portal externo GreenControl
            </p>
            <p className="font-['Poppins:Regular',sans-serif] text-[12px] text-[#637381]">
              Carga documental segura
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[860px] flex-col gap-[16px] px-[18px] py-[24px]">
        <section className="rounded-[8px] border border-[#dfe3e8] bg-white p-[18px] shadow-[0px_10px_30px_rgba(22,28,36,0.06)]">
          <p className="font-['Poppins:SemiBold',sans-serif] text-[20px] text-[#161c24]">
            {record.recordName}
          </p>
          <p className="mt-[4px] font-['Poppins:Regular',sans-serif] text-[13px] text-[#637381]">
            {formatRecordDate(record.date)} · {record.time} · {record.sector}
          </p>
        </section>

        <form
          onSubmit={handleSubmit}
          className="rounded-[8px] border border-[#dfe3e8] bg-white p-[18px] shadow-[0px_10px_30px_rgba(22,28,36,0.06)]"
        >
          <div className="flex items-start gap-[12px]">
            <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[8px] bg-[#f4f6f8] text-[#637381]">
              <FileText className="h-[22px] w-[22px]" />
            </div>
            <div className="min-w-0">
              <p className="font-['Poppins:SemiBold',sans-serif] text-[16px] text-[#161c24]">
                {requirement.title}
              </p>
              <p className="mt-[4px] font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.6] text-[#637381]">
                {requirement.helper}
              </p>
              <p className="mt-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#00512f]">
                Responsable: {requirement.owner}
              </p>
            </div>
          </div>

          <label className="mt-[18px] flex cursor-pointer items-center justify-between gap-[12px] rounded-[8px] border border-dashed border-[#c4cdd5] px-[14px] py-[14px] transition-colors hover:bg-[#f9fafb]">
            <span className="min-w-0 truncate font-['Poppins:Regular',sans-serif] text-[13px] text-[#637381]">
              {fileName || "Seleccionar documento"}
            </span>
            <span className="inline-flex shrink-0 items-center gap-[8px] rounded-[4px] bg-[#00512f] px-[12px] py-[8px] font-['Poppins:Medium',sans-serif] text-[12px] text-white">
              <Upload className="h-[15px] w-[15px]" />
              Subir
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                setFileName(file?.name ?? "");
              }}
            />
          </label>

          <label className="mt-[14px] flex flex-col gap-[6px]">
            <span className="font-['Poppins:Medium',sans-serif] text-[12px] text-[#637381]">
              Comentario opcional
            </span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              className="min-h-[88px] resize-none rounded-[6px] border border-[#dfe3e8] px-[10px] py-[9px] font-['Poppins:Regular',sans-serif] text-[13px] outline-none focus:border-[#00512f]"
              placeholder="Agregar observaciones para el exportador"
            />
          </label>

          <div className="mt-[16px] flex items-center justify-between gap-[12px]">
            {isSubmitted ? (
              <p className="inline-flex items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[13px] text-[#2f855a]">
                <CheckCircle2 className="h-[17px] w-[17px]" />
                Documento enviado
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={!fileName}
              className="h-[40px] rounded-[4px] bg-[#fe8340] px-[16px] font-['Poppins:Medium',sans-serif] text-[13px] text-white transition-colors hover:bg-[#f36f24] disabled:cursor-not-allowed disabled:bg-[#c4cdd5]"
            >
              Enviar documento
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
