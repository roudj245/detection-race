"use client";

import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type AnalysisResult = {
  est_mouton: boolean;
  niveau_confiance: "Faible" | "Moyen" | "Eleve" | string;
  race: string;
  justification_race: string;
  laine: {
    origine_laine: string;
    type_toison: string;
    etat_proprete_note: number;
    etat_proprete_details: string[];
    couleur_laine: string;
    longueur_meche_mm: number | string;
    taux_jarre: "Faible" | "Moyen" | "Eleve" | string;
  };
  avertissements: string[];
  resume: string;
};

const woolFields: Array<[string, keyof AnalysisResult["laine"]]> = [
  ["Origine de la laine", "origine_laine"],
  ["Type de toison", "type_toison"],
  ["Proprete", "etat_proprete_note"],
  ["Details visibles", "etat_proprete_details"],
  ["Couleur dominante", "couleur_laine"],
  ["Longueur de meche", "longueur_meche_mm"],
  ["Taux de jarre", "taux_jarre"],
];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const fileLabel = useMemo(() => {
    if (!file) return "PNG, JPG ou WebP jusqu'a 8 Mo";
    const size = file.size / 1024 / 1024;
    return `${file.name} - ${size.toFixed(2)} Mo`;
  }, [file]);

  function pickFile(nextFile?: File) {
    setError(null);
    setResult(null);

    if (!nextFile) return;

    if (!nextFile.type.startsWith("image/")) {
      setFile(null);
      setError("Veuillez selectionner un fichier image valide.");
      return;
    }

    if (nextFile.size > 8 * 1024 * 1024) {
      setFile(null);
      setError("L'image depasse 8 Mo. Choisissez une image plus legere.");
      return;
    }

    setFile(nextFile);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    pickFile(event.target.files?.[0]);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  }

  async function analyzeImage() {
    if (!file) {
      setError("Ajoutez d'abord une photo de mouton.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "L'analyse a echoue.");
      }

      setResult(payload.analysis);
    } catch (unknownError) {
      setError(unknownError instanceof Error ? unknownError.message : "Erreur inattendue.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <section className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div className="space-y-6">
            <div className="inline-flex rounded-full border border-olive/20 bg-white/60 px-4 py-2 text-sm font-medium text-olive shadow-sm backdrop-blur">
              Analyse ovine algerienne par Gemini Vision
            </div>
            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
                Identifiez un mouton et estimez la qualite visible de sa laine.
              </h1>
              <p className="max-w-2xl text-base leading-8 text-ink/70 sm:text-lg">
                Uploadez une photo claire d&apos;un mouton algerien. L&apos;application estime la race du Nord la plus probable et les criteres visuels de la toison au format JSON structure.
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/70 bg-white/70 p-4 shadow-soft backdrop-blur md:p-6">
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex min-h-[25rem] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[1.5rem] border-2 border-dashed p-5 text-center transition ${
                isDragging ? "border-olive bg-olive/10" : "border-olive/25 bg-wool/70 hover:border-olive/60"
              }`}
            >
              <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={handleInputChange} />
              {previewUrl ? (
                <Image
                  src={previewUrl}
                  alt="Apercu du mouton"
                  width={900}
                  height={650}
                  unoptimized
                  className="h-full max-h-[24rem] w-full rounded-3xl object-cover"
                />
              ) : (
                <div className="space-y-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-olive text-3xl text-white shadow-lg">
                    +
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-ink">Glissez une photo ici</p>
                    <p className="mt-2 text-sm text-ink/60">ou cliquez pour selectionner un fichier</p>
                  </div>
                </div>
              )}
            </label>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="truncate text-sm text-ink/60">{fileLabel}</p>
              <button
                type="button"
                onClick={analyzeImage}
                disabled={!file || isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-olive disabled:cursor-not-allowed disabled:bg-ink/35"
              >
                {isLoading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                {isLoading ? "Analyse en cours" : "Analyser le mouton"}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-3xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <section className="rounded-[2rem] border border-white/70 bg-white/75 p-5 shadow-soft backdrop-blur md:p-7">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-olive">Resultats de l&apos;analyse</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">Diagnostic visuel</h2>
            </div>
            {result && <p className="text-sm text-ink/60">Confiance: {result.niveau_confiance}</p>}
          </div>

          {!result ? (
            <div className="rounded-3xl border border-dashed border-olive/20 bg-wool/60 p-8 text-center text-ink/60">
              Les informations apparaitront ici apres l&apos;analyse.
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <ResultCard title="Validation" value={result.est_mouton ? "Mouton detecte" : "Image incertaine"} detail={result.resume} />
              <ResultCard title="Race estimee" value={result.race} detail={result.justification_race} />
              <ResultCard title="Avertissements" value={result.avertissements.length ? result.avertissements.join(", ") : "Aucun"} />

              <div className="rounded-3xl border border-olive/10 bg-white p-5 lg:col-span-3">
                <h3 className="mb-4 text-lg font-semibold text-ink">Criteres de laine</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {woolFields.map(([label, key]) => (
                    <div key={key} className="rounded-2xl bg-sand/60 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-olive">{label}</p>
                      <p className="mt-2 text-base font-semibold text-ink">{formatValue(result.laine[key], key)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <details className="rounded-3xl border border-olive/10 bg-ink p-5 text-white lg:col-span-3">
                <summary className="cursor-pointer text-sm font-semibold">JSON brut retourne par l&apos;API</summary>
                <pre className="mt-4 overflow-auto rounded-2xl bg-black/25 p-4 text-xs leading-6 text-white/85">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function ResultCard({ title, value, detail }: { title: string; value: string; detail?: string }) {
  return (
    <article className="rounded-3xl border border-olive/10 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">{title}</p>
      <h3 className="mt-3 text-xl font-semibold text-ink">{value}</h3>
      {detail && <p className="mt-3 text-sm leading-6 text-ink/65">{detail}</p>}
    </article>
  );
}

function formatValue(value: AnalysisResult["laine"][keyof AnalysisResult["laine"]], key: keyof AnalysisResult["laine"]) {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "Non visible";
  if (key === "longueur_meche_mm" && value !== "Non visible") return `${value} mm`;
  if (key === "etat_proprete_note") return `${value}/5`;
  return String(value);
}
