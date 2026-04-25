import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_RACES = ["Ouled Djellal", "El Hamra", "Rembi", "Berbere"];
const EXCLUDED_RACES = ["D'men", "Sidahou", "Ifillene"];

const systemPrompt = `
Tu es un expert ovin algerien specialise dans les races du Nord de l'Algerie et l'evaluation visuelle de la laine.

Analyse UNIQUEMENT la photo fournie. Tu dois repondre exclusivement avec un objet JSON valide, sans Markdown, sans texte autour, sans commentaire.

Contraintes absolues:
1. Identifie uniquement une race de mouton du Nord de l'Algerie produisant de la laine.
2. Races autorisees: ${ALLOWED_RACES.join(", ")}.
3. Races formellement interdites: ${EXCLUDED_RACES.join(", ")}.
4. Ne retourne jamais une race interdite. Si l'animal ressemble a une race du Sud, choisis la race autorisee la plus proche visuellement ou indique "Indeterminee (Nord attendu)".
5. Si l'image ne montre pas clairement un mouton vivant, mets "est_mouton" a false, garde les champs laine a "Non visible" quand l'estimation n'est pas possible, et explique le probleme dans "avertissements".
6. "origine_laine" doit toujours etre "Tonte (vivant)" quand un mouton vivant est visible.
7. Les valeurs numeriques doivent rester plausibles et exprimees sans unite dans le JSON.

Retourne exactement cette structure JSON:
{
  "est_mouton": true,
  "niveau_confiance": "Faible | Moyen | Eleve",
  "race": "Ouled Djellal | El Hamra | Rembi | Berbere | Indeterminee (Nord attendu)",
  "justification_race": "justification courte basee sur les elements visibles",
  "laine": {
    "origine_laine": "Tonte (vivant)",
    "type_toison": "Toison entiere | Toison morceaux | Non visible",
    "etat_proprete_note": 1,
    "etat_proprete_details": ["Paille", "Foin", "Marques de peinture de marquage"],
    "couleur_laine": "couleur dominante visible ou Non visible",
    "longueur_meche_mm": 0,
    "taux_jarre": "Faible | Moyen | Eleve | Non visible"
  },
  "avertissements": [],
  "resume": "synthese courte en francais"
}

Regles de remplissage:
- "etat_proprete_note" est une note estimee de 1 a 5: 1 tres sale, 5 tres propre.
- "etat_proprete_details" contient seulement les elements detectes visuellement parmi Paille, Foin, Marques de peinture de marquage. Tableau vide si rien n'est visible.
- "longueur_meche_mm" est une estimation approximative de la longueur de la meche en millimetres. Mets 0 si non visible.
- Le JSON doit etre parseable par JSON.parse.
`.trim();

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GOOGLE_AI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GOOGLE_AI_API_KEY est manquante. Ajoutez-la dans .env.local puis relancez le serveur." },
        { status: 500 },
      );
    }

    const formData = await request.formData();
    const image = formData.get("image");

    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Aucune image valide n'a ete envoyee." }, { status: 400 });
    }

    if (!image.type.startsWith("image/")) {
      return NextResponse.json({ error: "Le fichier envoye doit etre une image." }, { status: 400 });
    }

    if (image.size > MAX_IMAGE_SIZE) {
      return NextResponse.json({ error: "L'image depasse la limite de 8 Mo." }, { status: 413 });
    }

    const bytes = await image.arrayBuffer();
    const base64Image = Buffer.from(bytes).toString("base64");
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: process.env.GOOGLE_AI_MODEL ?? "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: systemPrompt },
            {
              inlineData: {
                mimeType: image.type,
                data: base64Image,
              },
            },
          ],
        },
      ],
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text ?? "";
    const analysis = parseGeminiJson(rawText);

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Gemini analysis failed", error);

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Gemini n'a pas retourne un JSON valide. Reessayez avec une image plus claire." },
        { status: 502 },
      );
    }

    const providerError = getProviderErrorMessage(error);

    if (providerError) {
      return NextResponse.json({ error: providerError }, { status: 502 });
    }

    return NextResponse.json(
      { error: "Impossible d'analyser l'image pour le moment. Verifiez la cle API et reessayez." },
      { status: 500 },
    );
  }
}

function parseGeminiJson(text: string) {
  const cleanedText = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleanedText);
}

function getProviderErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("PERMISSION_DENIED") || message.includes("denied access")) {
    return "Acces Gemini refuse pour cette cle API. Creez une nouvelle cle dans Google AI Studio ou verifiez que le projet a acces a l'API Gemini.";
  }

  if (message.includes("API_KEY_INVALID") || message.includes("API key not valid")) {
    return "Cle API Gemini invalide. Remplacez GOOGLE_AI_API_KEY dans .env.local puis relancez le serveur.";
  }

  if (message.includes("not found") && message.includes("models/")) {
    return "Modele Gemini indisponible pour cette cle. Essayez GOOGLE_AI_MODEL=gemini-2.5-flash ou listez les modeles accessibles.";
  }

  if (message.includes("RESOURCE_EXHAUSTED") || message.includes("quota")) {
    return "Quota Gemini epuise ou limite atteinte. Verifiez le quota du projet Google AI.";
  }

  return null;
}
