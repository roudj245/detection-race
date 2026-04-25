# Kebch Analyzer

Application Next.js qui analyse une photo de mouton algerien avec Gemini Vision et retourne une estimation structuree de la race et des criteres visibles de laine.

## Arborescence

```txt
app/
  api/analyze/route.ts
  globals.css
  layout.tsx
  page.tsx
.env.example
package.json
tailwind.config.ts
postcss.config.mjs
next.config.mjs
tsconfig.json
```

## Configuration

1. Installez les dependances:

```bash
npm install
```

2. Creez `.env.local` a partir de `.env.example` et ajoutez votre cle Gemini:

```bash
GOOGLE_AI_API_KEY=votre_cle_google_ai
GOOGLE_AI_MODEL=gemini-2.5-flash
```

3. Lancez le serveur de developpement:

```bash
npm run dev
```

Ouvrez ensuite `http://localhost:3000`.

## Fonctionnement

La page principale permet d'uploader une image, affiche un apercu, puis envoie le fichier a `/api/analyze`. La route API valide le fichier, convertit l'image en base64 et appelle `@google/genai` avec un prompt strict demandant un JSON parseable.
