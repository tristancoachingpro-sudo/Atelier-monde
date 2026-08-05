import { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, assurerUnivers, assurerSectionsInitiales, assurerTypesInitiaux, assurerEntiteMonde } from "@/db/db";
import { snapshotQuotidienSiNecessaire } from "@/db/backups";
import { RoueProvider, useRoue } from "@/state/RoueContext";
import { CreationRapideProvider } from "@/state/CreationRapideContext";

import BarreBasse from "@/components/layout/BarreBasse";
import Entete from "@/components/layout/Entete";
import TiroirGauche from "@/components/layout/TiroirGauche";
import BoutonRoueFlottant from "@/components/layout/BoutonRoueFlottant";
import PanneauCreationRapide from "@/components/layout/PanneauCreationRapide";
import Roue from "@/components/roue/Roue";

import Eirval from "@/components/eirval/Eirval";
import EcrireAccueil from "@/components/ecrire/EcrireAccueil";
import Ecrire from "@/components/ecrire/Ecrire";
import Fiche from "@/components/fiche/Fiche";
import Chronologie from "@/components/chronologie/Chronologie";
import Carte from "@/components/carte/Carte";
import Codex from "@/components/codex/Codex";
import Bibliotheque from "@/components/textes/Bibliotheque";
import EcrireTexte from "@/components/textes/EcrireTexte";
import CodexFiche from "@/components/codex/CodexFiche";
import Parametres from "@/components/parametres/Parametres";
import Archives from "@/components/archives/Archives";
import Recherche from "@/components/recherche/Recherche";
import Arcs from "@/components/arcs/Arcs";
import TableauView from "@/components/tableau/TableauView";
import CoherenceView from "@/components/coherence/CoherenceView";

function Layout() {
  const [tiroirOuvert, setTiroirOuvert] = useState(false);
  const { ouverte: roueOuverte } = useRoue();

  return (
    <div style={{ paddingBottom: "var(--barre-basse-h)" }}>
      <Entete onOuvrirTiroir={() => setTiroirOuvert(true)} />
      {tiroirOuvert && <TiroirGauche onFermer={() => setTiroirOuvert(false)} />}

      <Routes>
        <Route path="/" element={<Eirval />} />
        <Route path="/ecrire" element={<EcrireAccueil />} />
        <Route path="/ecrire/:sceneId" element={<Ecrire />} />
        <Route path="/fiche/:id" element={<Fiche />} />
        <Route path="/chronologie" element={<Chronologie />} />
        <Route path="/carte" element={<Carte />} />
        <Route path="/bibliotheque" element={<Bibliotheque />} />
        <Route path="/texte/:texteId" element={<EcrireTexte />} />
        <Route path="/codex" element={<Codex />} />
        <Route path="/codex/:id" element={<CodexFiche />} />
        <Route path="/parametres/*" element={<Parametres />} />
        <Route path="/archives" element={<Archives />} />
        <Route path="/recherche" element={<Recherche />} />
        <Route path="/arcs" element={<Arcs />} />
        <Route path="/tableau" element={<TableauView />} />
        <Route path="/coherence" element={<CoherenceView />} />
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
      await assurerEntiteMonde();
      await snapshotQuotidienSiNecessaire();
      navigator.storage?.persist?.().catch(() => {});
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
