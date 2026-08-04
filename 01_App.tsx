import { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, assurerUnivers, assurerSectionsInitiales, assurerTypesInitiaux } from "@/db/db";
import { snapshotQuotidienSiNecessaire } from "@/db/backups";
import { RoueProvider, useRoue } from "@/state/RoueContext";
import { CreationRapideProvider } from "@/state/CreationRapideContext";

import BarreBasse from "@/components/layout/BarreBasse";
import Entete from "@/components/layout/Entete";
import TiroirGauche from "@/components/layout/TiroirGauche";
import BoutonRoueFlottant from "@/components/layout/BoutonRoueFlottant";
import PanneauCreationRapide from "@/components/layout/PanneauCreationRapide";
import Roue from "@/components/roue/Roue";

import Accueil, { EcrireHub } from "@/components/accueil/Accueil";
import Ecrire from "@/components/ecrire/Ecrire";
import Fiche from "@/components/fiche/Fiche";
import Chronologie from "@/components/chronologie/Chronologie";
import Carte from "@/components/carte/Carte";
import Codex from "@/components/codex/Codex";
import EcrireTexte from "@/components/textes/EcrireTexte";
import CodexFiche from "@/components/codex/CodexFiche";
import Parametres from "@/components/parametres/Parametres";
import Archives from "@/components/archives/Archives";
import Recherche from "@/components/recherche/Recherche";

function Layout() {
  const [tiroirOuvert, setTiroirOuvert] = useState(false);
  const { ouverte: roueOuverte } = useRoue();

  return (
    <div style={{ paddingBottom: "var(--barre-basse-h)" }}>
      <Entete onOuvrirTiroir={() => setTiroirOuvert(true)} />
      {tiroirOuvert && <TiroirGauche onFermer={() => setTiroirOuvert(false)} />}

      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/ecrire" element={<EcrireHub />} />
        <Route path="/ecrire/:sceneId" element={<Ecrire />} />
        <Route path="/fiche/:id" element={<Fiche />} />
        <Route path="/chronologie" element={<Chronologie />} />
        <Route path="/carte" element={<Carte />} />
        <Route path="/texte/:texteId" element={<EcrireTexte />} />
        <Route path="/codex" element={<Codex />} />
        <Route path="/codex/:id" element={<CodexFiche />} />
        <Route path="/parametres/*" element={<Parametres />} />
        <Route path="/archives" element={<Archives />} />
        <Route path="/recherche" element={<Recherche />} />
      </Routes>

      <BarreBasse />
      <BoutonRoueFlottant />
      <PanneauCreationRapide />
      {roueOuverte && <Roue />}
    </div>
  );
}

export default function App() {
  const [pret, setPret] = useState(false);

  useEffect(() => {
    (async () => {
      await assurerUnivers();
      await assurerTypesInitiaux();
      await assurerSectionsInitiales();
      await snapshotQuotidienSiNecessaire();
      // Zéro réseau, zéro compte : la seule protection des données, c'est le stockage local.
      // On demande au navigateur de le rendre persistant (jamais évincé automatiquement,
      // même si l'appareil manque de place) — sans jamais bloquer le démarrage si ça échoue.
      try {
        await navigator.storage?.persist?.();
      } catch {
        // silencieux : certains navigateurs n'exposent pas l'API, tant pis
      }
      setPret(true);
    })();
  }, []);

  const univers = useLiveQuery(() => db.univers.get("univers"));

  useEffect(() => {
    if (!univers) return;
    document.documentElement.setAttribute("data-theme", univers.theme === "clair" ? "clair" : "sombre");
  }, [univers]);

  if (!pret) return null;

  return (
    <RoueProvider>
      <CreationRapideProvider>
        <Layout />
      </CreationRapideProvider>
    </RoueProvider>
  );
}
