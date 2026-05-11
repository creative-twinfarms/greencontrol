import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, Download, ExternalLink, FileText, Link2, Plus, Save, Trash2, Upload, X } from "lucide-react";

type CertificateItem = {
  name: string;
  verified: boolean;
  expiresAt: string;
  highlighted?: boolean;
  metaLabel?: string;
  onClick?: () => void;
};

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

type CertificateSection = {
  title: string;
  items: CertificateItem[];
};

const certificateSections: CertificateSection[] = [
  {
    title: "CERTIFICADOS",
    items: [
      { name: "USDA Oganic", verified: true, expiresAt: "28/02/2023", highlighted: true },
      { name: "Food Aliance", verified: true, expiresAt: "28/02/2023" },
      { name: "Fair trade International", verified: true, expiresAt: "28/02/2023" },
      { name: "Global GAP", verified: false, expiresAt: "28/02/2023" },
      { name: "Animal Walfare", verified: false, expiresAt: "28/02/2023" },
    ],
  },
  {
    title: "FITOSANITARIOS",
    items: [
      { name: "Certificados Fitosanitarios", verified: false, expiresAt: "28/02/2023" },
    ],
  },
];

type CertificatesTabProps = {
  showAddButton?: boolean;
  focusRecordId?: string | null;
};

const storageKey = "greencontrol:fumigation-events";
const documentsStorageKey = "greencontrol:fumigation-documents";
const referenceToday = new Date(2026, 4, 8);
const expiredSeedRecord: FumigationRecord = {
  id: "seed-expired-fumigation",
  recordName: "Fumigación #0",
  date: new Date(2026, 2, 8).toISOString(),
  time: "08:30",
  sector: "123456",
  product: "Tratamiento preventivo",
  responsible: "Equipo de campo",
  notes: "Registro de ejemplo vencido para validar descarga historica.",
};

const documentRequirements = [
  {
    id: "234653465463",
    title: "DAE",
    helper:
      "Aéreo: 30 días embarques parciales. Contenedor: una vez. Incluye correcciones por 30 días adicionales ajustando valores.",
    owner: "Exportador",
  },
  {
    id: "784219635402",
    title: "BL / AWB / House AWB",
    helper:
      "BL marítimo. En aéreo: AWB si no va consolidado, o House AWB si es consolidado. Al menos registrar el número.",
    owner: "Exportador",
  },
  {
    id: "519836274650",
    title: "Factura electrónica SRI",
    helper: "Valor declarado a aduana.",
    owner: "Exportador",
  },
  {
    id: "907462815336",
    title: "Certificado de Tratamiento",
    helper: "Documento de tratamiento aplicado.",
    owner: "GreenControl",
  },
  {
    id: "368145902771",
    title: "Certificado Fitosanitario de Exportación",
    helper: "Documento fitosanitario asociado al envío.",
    owner: "Exportador",
  },
  {
    id: "642790183554",
    title: "Certificado de origen u otros documentos",
    helper:
      "Incluye requisitos de naviera, Canal de Panamá o exenciones arancelarias solicitadas por el país destino.",
    owner: "Exportador",
  },
];

function parseFumigationRecords(): FumigationRecord[] {
  const rawRecords = window.localStorage.getItem(storageKey);

  if (!rawRecords) {
    return [expiredSeedRecord];
  }

  try {
    const records = (JSON.parse(rawRecords) as FumigationRecord[]).map((record) => ({
      ...record,
      recordName: record.id === expiredSeedRecord.id ? expiredSeedRecord.recordName : record.recordName,
      sector: record.id === expiredSeedRecord.id ? expiredSeedRecord.sector : record.sector,
    }));
    return records.some((record) => record.id === expiredSeedRecord.id) ? records : [expiredSeedRecord, ...records];
  } catch {
    return [expiredSeedRecord];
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

function getExpirationDate(date: string) {
  const expirationDate = new Date(date);
  expirationDate.setDate(expirationDate.getDate() + 30);
  return expirationDate;
}

function isRecordExpired(record: FumigationRecord) {
  return getExpirationDate(record.date) < referenceToday;
}

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function CertificateRow({ name, verified, expiresAt, metaLabel = "Expira", onClick }: CertificateItem) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-[12px] rounded-[12px] bg-white px-[16px] py-[16px] text-left transition-colors hover:bg-[#fafbfc] md:px-[20px]"
    >
      <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[10px] bg-transparent">
        <FileText className={`h-[24px] w-[24px] ${verified ? "text-[#f2b632]" : "text-[#98a2b3]"}`} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-['Poppins:Medium',sans-serif] text-[14px] leading-[1.4] text-[#1f2937] md:text-[15px]">
          {name}
        </p>
        <p
          className={`mt-[2px] font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.4] ${
            verified ? "text-[#3f855b]" : "text-[#667085]"
          }`}
        >
          {verified ? "Verificado" : "No verificado"}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-[12px] pl-[8px]">
        <p className="hidden font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.4] text-[#667085] md:block">
          {metaLabel} {expiresAt}
        </p>
        <ChevronRight className="h-[18px] w-[18px] text-[#fe8340]" />
      </div>
    </button>
  );
}

export function CertificatesTab({ showAddButton = true, focusRecordId }: CertificatesTabProps) {
  const [fumigationRecords, setFumigationRecords] = useState<FumigationRecord[]>(() => parseFumigationRecords());
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(focusRecordId ?? null);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, Record<string, string>>>(() => parseUploadedFiles());
  const [saveMessage, setSaveMessage] = useState("");
  const [linkMessage, setLinkMessage] = useState("");

  useEffect(() => {
    setFumigationRecords(parseFumigationRecords());
    setUploadedFiles(parseUploadedFiles());
  }, []);

  useEffect(() => {
    window.localStorage.setItem(documentsStorageKey, JSON.stringify(uploadedFiles));
  }, [uploadedFiles]);

  useEffect(() => {
    if (focusRecordId) {
      setSelectedRecordId(focusRecordId);
    }
  }, [focusRecordId]);

  const selectedRecord = useMemo(
    () => fumigationRecords.find((record) => record.id === selectedRecordId) ?? null,
    [fumigationRecords, selectedRecordId]
  );

  const selectedRecordFiles = selectedRecord ? uploadedFiles[selectedRecord.id] ?? {} : {};
  const uploadedCount = Object.values(selectedRecordFiles).filter(Boolean).length;
  const selectedRecordExpired = selectedRecord ? isRecordExpired(selectedRecord) : false;

  const handleDownloadZip = () => {
    if (!selectedRecord) {
      return;
    }

    const lines = documentRequirements.map((requirement) => {
      const fileName = selectedRecordFiles[requirement.id] || "Sin adjuntar";
      return `${requirement.id} | ${requirement.title} | ${fileName}`;
    });

    downloadFile(
      `${selectedRecord.recordName.replace(/\s+/g, "-").toLowerCase()}-documentos.zip`,
      lines.join("\n"),
      "application/zip"
    );
  };

  const handleDownloadExpiredPdf = () => {
    if (!selectedRecord) {
      return;
    }

    const content = [
      selectedRecord.recordName,
      `Fecha de cita: ${formatRecordDate(selectedRecord.date)} ${selectedRecord.time}`,
      `Expira: ${formatRecordDate(getExpirationDate(selectedRecord.date).toISOString())}`,
      "",
      "IDs de requisitos:",
      ...documentRequirements.map((requirement) => `${requirement.id}: ${requirement.title}`),
    ].join("\n");

    downloadFile(
      `${selectedRecord.recordName.replace(/\s+/g, "-").toLowerCase()}-ids.pdf`,
      content,
      "application/pdf"
    );
  };

  const getExternalUploadLink = (requirementId: string) => {
    if (!selectedRecord) {
      return "";
    }

    return `${window.location.origin}/external-upload/fumigacion/${selectedRecord.id}/${requirementId}`;
  };

  const copyExternalUploadLink = async (requirementId: string) => {
    const link = getExternalUploadLink(requirementId);

    try {
      await navigator.clipboard.writeText(link);
      setLinkMessage("Link copiado para GreenControl");
    } catch {
      setLinkMessage(link);
    }

    window.setTimeout(() => setLinkMessage(""), 2400);
  };

  return (
    <div className="flex w-full flex-col gap-[28px]">
      {fumigationRecords.length > 0 ? (
        <section className="w-full">
          <h3 className="mb-[12px] font-['Poppins:SemiBold',sans-serif] text-[14px] uppercase tracking-[0.4px] text-[#2f5d42]">
            FUMIGACIONES
          </h3>

          <div className="flex flex-col gap-[4px]">
            {fumigationRecords.map((record) => (
              <CertificateRow
                key={record.id}
                name={record.recordName}
                verified={false}
                expiresAt={formatRecordDate(getExpirationDate(record.date).toISOString())}
                metaLabel="Expira"
                onClick={() => setSelectedRecordId(record.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {certificateSections.map((section) => (
        <section key={section.title} className="w-full">
          <h3 className="mb-[12px] font-['Poppins:SemiBold',sans-serif] text-[14px] uppercase tracking-[0.4px] text-[#2f5d42]">
            {section.title}
          </h3>

          <div className="flex flex-col gap-[4px]">
            {section.items.map((item) => (
              <CertificateRow key={`${section.title}-${item.name}`} {...item} />
            ))}
          </div>
        </section>
      ))}

      {showAddButton ? (
        <button className="inline-flex w-fit items-center gap-[8px] font-['Poppins:SemiBold',sans-serif] text-[14px] text-[#fe8340] transition-colors hover:text-[#e67537]">
          <span>Agregar certificado</span>
          <Plus className="h-[16px] w-[16px]" />
        </button>
      ) : null}

      {selectedRecord ? (
        <div className="fixed inset-0 z-[90]">
          <button
            type="button"
            aria-label="Cerrar expediente"
            className="absolute inset-0 bg-black/35"
            onClick={() => setSelectedRecordId(null)}
          />
          <aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-[560px] flex-col bg-white shadow-[-18px_0px_46px_rgba(22,28,36,0.22)]">
            <div className="flex items-start justify-between border-b border-[#dfe3e8] px-[20px] py-[18px]">
              <div>
                <p className="font-['Poppins:SemiBold',sans-serif] text-[18px] text-[#161c24]">
                  {selectedRecord.recordName}
                </p>
                <p className="mt-[4px] font-['Poppins:Regular',sans-serif] text-[13px] text-[#637381]">
                  {formatRecordDate(selectedRecord.date)} · {selectedRecord.time} · {selectedRecord.sector}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecordId(null)}
                className="flex size-[36px] items-center justify-center rounded-full text-[#637381] transition-colors hover:bg-[#f4f6f8]"
                aria-label="Cerrar"
              >
                <X className="h-[20px] w-[20px]" />
              </button>
            </div>

            <div className="border-b border-[#dfe3e8] px-[20px] py-[14px]">
              <div className="flex items-center justify-between">
                <p className="font-['Poppins:Medium',sans-serif] text-[13px] text-[#161c24]">
                  Documentación requerida
                </p>
                {selectedRecordExpired ? (
                  <span className="rounded-full bg-[#fff4e5] px-[10px] py-[4px] font-['Poppins:SemiBold',sans-serif] text-[12px] text-[#b45309]">
                    Vencido
                  </span>
                ) : (
                  <span className="rounded-full bg-[#e8f5e9] px-[10px] py-[4px] font-['Poppins:SemiBold',sans-serif] text-[12px] text-[#00512f]">
                    {uploadedCount}/{documentRequirements.length}
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-[20px] py-[16px]">
              {selectedRecordExpired ? (
                <div className="rounded-[8px] border border-[#ffd59a] bg-[#fff8ed] p-[16px]">
                  <p className="font-['Poppins:SemiBold',sans-serif] text-[15px] text-[#b45309]">
                    Este registro ya expiró
                  </p>
                  <p className="mt-[6px] font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.6] text-[#637381]">
                    Pasaron más de 30 días desde la cita. La documentación ya no puede modificarse desde este expediente.
                  </p>
                  <div className="mt-[14px] rounded-[6px] border border-[#ffd59a] bg-white p-[12px]">
                    <p className="mb-[8px] font-['Poppins:SemiBold',sans-serif] text-[13px] text-[#161c24]">
                      IDs de requisitos
                    </p>
                    <div className="flex flex-col gap-[6px]">
                      {documentRequirements.map((requirement) => (
                        <div key={requirement.id} className="flex items-start gap-[8px]">
                          <span className="min-w-[92px] rounded-[4px] bg-[#f4f6f8] px-[6px] py-[3px] font-['Poppins:Medium',sans-serif] text-[11px] text-[#00512f]">
                            {requirement.id}
                          </span>
                          <span className="font-['Poppins:Regular',sans-serif] text-[12px] leading-[1.45] text-[#637381]">
                            {requirement.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadExpiredPdf}
                    className="mt-[14px] inline-flex h-[38px] items-center gap-[8px] rounded-[4px] bg-[#00512f] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-white transition-colors hover:bg-[#006d3f]"
                  >
                    <Download className="h-[16px] w-[16px]" />
                    Descargar PDF
                  </button>
                </div>
              ) : (
              <div className="flex flex-col gap-[12px]">
                {documentRequirements.map((requirement) => {
                  const uploadedFile = selectedRecordFiles[requirement.id];

                  return (
                    <div key={requirement.id} className="rounded-[8px] border border-[#dfe3e8] bg-white p-[14px]">
                      <div className="flex items-start justify-between gap-[12px]">
                        <div className="min-w-0">
                          <p className="font-['Poppins:SemiBold',sans-serif] text-[14px] text-[#161c24]">
                            {requirement.title}
                          </p>
                          <p className="mt-[4px] font-['Poppins:Regular',sans-serif] text-[12px] leading-[1.55] text-[#637381]">
                            {requirement.helper}
                          </p>
                          <p className="mt-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#00512f]">
                            Sube: {requirement.owner}
                          </p>
                        </div>
                        {uploadedFile ? (
                          <CheckCircle2 className="mt-[2px] h-[20px] w-[20px] shrink-0 text-[#2f855a]" />
                        ) : null}
                      </div>

                      {requirement.owner === "GreenControl" ? (
                        <div className="mt-[12px] flex flex-wrap items-center gap-[8px] rounded-[6px] bg-[#f4f6f8] px-[10px] py-[9px]">
                          <button
                            type="button"
                            onClick={() => copyExternalUploadLink(requirement.id)}
                            className="inline-flex h-[32px] items-center gap-[6px] rounded-[4px] border border-[#c4cdd5] bg-white px-[10px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#161c24] transition-colors hover:bg-[#fafbfc]"
                          >
                            <Link2 className="h-[14px] w-[14px]" />
                            Solicitar a GreenControl
                          </button>
                          <a
                            href={getExternalUploadLink(requirement.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-[32px] items-center gap-[6px] rounded-[4px] px-[8px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#00512f] transition-colors hover:bg-[#e8f5e9]"
                          >
                            <ExternalLink className="h-[14px] w-[14px]" />
                            Abrir portal
                          </a>
                          {linkMessage ? (
                            <p className="font-['Poppins:Regular',sans-serif] text-[12px] text-[#2f5d42]">
                              {linkMessage}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      <label className="mt-[12px] flex cursor-pointer items-center justify-between gap-[10px] rounded-[6px] border border-dashed border-[#c4cdd5] px-[12px] py-[10px] transition-colors hover:bg-[#f9fafb]">
                        <span className="min-w-0 truncate font-['Poppins:Regular',sans-serif] text-[12px] text-[#637381]">
                          {uploadedFile || "Adjuntar documento"}
                        </span>
                        <span className="flex shrink-0 items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#fe8340]">
                          <Upload className="h-[15px] w-[15px]" />
                          Subir
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) {
                              return;
                            }
                            setUploadedFiles((currentFiles) => ({
                              ...currentFiles,
                              [selectedRecord.id]: {
                                ...(currentFiles[selectedRecord.id] ?? {}),
                                [requirement.id]: file.name,
                              },
                            }));
                          }}
                        />
                      </label>
                      {uploadedFile ? (
                        <button
                          type="button"
                          onClick={() =>
                            setUploadedFiles((currentFiles) => {
                              const nextRecordFiles = { ...(currentFiles[selectedRecord.id] ?? {}) };
                              delete nextRecordFiles[requirement.id];
                              return {
                                ...currentFiles,
                                [selectedRecord.id]: nextRecordFiles,
                              };
                            })
                          }
                          className="mt-[8px] inline-flex items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#b42318] transition-colors hover:text-[#8a1c14]"
                        >
                          <Trash2 className="h-[14px] w-[14px]" />
                          Borrar archivo
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              )}
            </div>
            {!selectedRecordExpired ? (
              <div className="flex items-center justify-between gap-[10px] border-t border-[#dfe3e8] px-[20px] py-[14px]">
                <p className="font-['Poppins:Regular',sans-serif] text-[12px] text-[#2f5d42]">
                  {saveMessage}
                </p>
                <div className="flex items-center gap-[10px]">
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    className="inline-flex h-[38px] items-center gap-[8px] rounded-[4px] border border-[#c4cdd5] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-[#161c24] transition-colors hover:bg-[#f4f6f8]"
                  >
                    <Download className="h-[16px] w-[16px]" />
                    Descargar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveMessage("Cambios guardados");
                      window.setTimeout(() => setSaveMessage(""), 1800);
                    }}
                    className="inline-flex h-[38px] items-center gap-[8px] rounded-[4px] bg-[#00512f] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-white transition-colors hover:bg-[#006d3f]"
                  >
                    <Save className="h-[16px] w-[16px]" />
                    Guardar cambios
                  </button>
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
