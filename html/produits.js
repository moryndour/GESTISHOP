import { produits as produitsInitiaux } from "./data.js";

// ═════════════════════════════════════════════════════════════
//  1. DONNÉES : localStorage + règles de gestion (aucun DOM ici)
// ═════════════════════════════════════════════════════════════
const CLE_PRODUITS = "gs_produits";      // mêmes clés que dans le TP
const CLE_CATEGORIES = "gs_categories";
const LIBELLES = { informatique: "Informatique", telephonie: "Téléphonie", bureautique: "Bureautique" };
const COULEURS = ["badge-blue", "badge-purple", "badge-orange", "badge-green"];
const SEUIL_STOCK_FAIBLE = 5;

// Lit une clé (JSON -> objet). Si absente ou corrompue : valeur par défaut (T17)
const lire = (cle, valeurParDefaut = []) => {
  const brut = localStorage.getItem(cle);
  if (brut === null) return valeurParDefaut;
  try {
    return JSON.parse(brut);
  } catch {
    console.warn(`Donnée corrompue pour ${cle} : valeur par défaut utilisée.`);
    return valeurParDefaut;
  }
};
const ecrire = (cle, valeur) => localStorage.setItem(cle, JSON.stringify(valeur));

// Premier lancement : on remplit le localStorage à partir de data.js
const initialiserDonnees = () => {
  if (lire(CLE_CATEGORIES, null) === null) {
    // [...new Set(...)] : codes de catégories sans doublons, remis dans un tableau
    const codes = [...new Set(produitsInitiaux.map(({ categorie }) => categorie))];
    ecrire(CLE_CATEGORIES, codes.map((code, index) => ({
      id: index + 1, code, libelle: LIBELLES[code] ?? code, description: "",
    })));
  }
  if (lire(CLE_PRODUITS, null) === null) {
    ecrire(CLE_PRODUITS, produitsInitiaux.map((produit) => ({ ...produit }))); // copie : on ne modifie jamais data.js
  }
};

const nextId = (liste) => Math.max(0, ...liste.map(({ id }) => id)) + 1;

// TODO (quand l'authentification sera prête) : lever une erreur si personne n'est connecté (RG07)
const exigerConnexion = () => {};

const listerCategories = () => lire(CLE_CATEGORIES);

const listerProduits = ({ recherche = "", categorie = "" } = {}) =>
  lire(CLE_PRODUITS).filter(({ nom, categorie: cat }) =>
    nom.toLowerCase().includes(recherche.trim().toLowerCase()) &&
    (categorie === "" || cat === categorie));

// prix, stock, note : déjà des NOMBRES (NaN si le champ est vide) — RG13
const validerProduit = ({ nom, categorie, prix, stock, note }) => {
  const erreurs = {};
  if (nom.trim().length < 2) erreurs.nom = "Au moins 2 caractères.";
  if (!categorie) erreurs.categorie = "Choisissez une catégorie.";
  if (!Number.isInteger(prix) || prix <= 0) erreurs.prix = "Entier supérieur à 0.";
  if (!Number.isInteger(stock) || stock < 0) erreurs.stock = "Doit être un entier ≥ 0.";
  if (Number.isNaN(note) || note < 0 || note > 5) erreurs.note = "Doit être entre 0 et 5.";
  return erreurs;
};

// Vérifié ICI aussi : l'interface se contourne via les DevTools (RG11, RG12, RG13)
const verifierProduit = (donnees) => {
  const categories = listerCategories();
  if (categories.length === 0) throw new Error("Impossible : créez d'abord au moins une catégorie.");
  if (!categories.some(({ code }) => code === donnees.categorie)) throw new Error("La catégorie choisie n'existe pas.");
  const [premiereErreur] = Object.values(validerProduit(donnees));
  if (premiereErreur) throw new Error(premiereErreur);
};

const creerProduit = (donnees) => {
  exigerConnexion();
  verifierProduit(donnees);
  const produits = lire(CLE_PRODUITS);
  const produit = { id: nextId(produits), ...donnees }; // SPREAD
  ecrire(CLE_PRODUITS, [...produits, produit]);
  return produit;
};

const modifierProduit = (id, modifications) => {
  exigerConnexion();
  verifierProduit(modifications);
  ecrire(CLE_PRODUITS, lire(CLE_PRODUITS).map((p) => (p.id === id ? { ...p, ...modifications, id } : p))); // id protégé
};

const supprimerProduit = (id) => {
  exigerConnexion();
  ecrire(CLE_PRODUITS, lire(CLE_PRODUITS).filter((p) => p.id !== id));
};

// ═════════════════════════════════════════════════════════════
//  2. AFFICHAGE : tableaux, recherche, filtre, modale, suppression
// ═════════════════════════════════════════════════════════════
// Toute donnée saisie est échappée avant innerHTML (anti-XSS, T14)
const escapeHtml = (texte) =>
  String(texte)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

const toast = (message, type = "succes") => {
  const notif = document.createElement("div");
  notif.className = `toast toast--${type}`;
  notif.textContent = message;
  document.querySelector("#toasts").append(notif);
  setTimeout(() => notif.remove(), 3000);
};

const infosCategorie = (code) => {
  const categories = listerCategories();
  const index = categories.findIndex((c) => c.code === code);
  if (index === -1) return { libelle: code, classe: "badge-dark" };
  return { libelle: categories[index].libelle, classe: COULEURS[index % COULEURS.length] };
};

const badgeStock = (stock) => {
  if (stock === 0) return '<span class="badge badge-danger">Rupture</span>';
  if (stock < SEUIL_STOCK_FAIBLE) return `<span class="badge badge-warning">${stock} · faible</span>`;
  return String(stock);
};

// Deux écrans alimentés par les mêmes données : le catalogue (#produits) et la gestion (#gestion-produits)
const ecrans = [
  { section: document.querySelector("#produits"), peutModifier: false, filtres: { recherche: "", categorie: "" } },
  { section: document.querySelector("#gestion-produits"), peutModifier: true, filtres: { recherche: "", categorie: "" } },
];

// Paramètre DESTRUCTURÉ : on ne prend que ce dont on a besoin
const ligneProduit = ({ id, nom, categorie, prix, stock, note }, peutModifier) => {
  const { libelle, classe } = infosCategorie(categorie);
  return `
    <tr>
      <td><b>${escapeHtml(nom)}</b><small>Réf. GS-${String(id).padStart(3, "0")}</small></td>
      <td><span class="badge ${classe}">${escapeHtml(libelle)}</span></td>
      <td>${prix.toLocaleString("fr-FR")}${peutModifier ? "" : " FCFA"}</td>
      <td>${badgeStock(stock)}</td>
      <td><span class="star">★</span> ${Number(note).toFixed(1)}</td>
      ${peutModifier ? `<td><div class="actions">
        <a href="#nouveau-produit" data-action="modifier" data-id="${id}" title="Modifier" aria-label="Modifier ${escapeHtml(nom)}">✎</a>
        <a class="delete" href="#confirmation" data-action="supprimer" data-id="${id}" title="Supprimer" aria-label="Supprimer ${escapeHtml(nom)}">▢</a>
      </div></td>` : ""}
    </tr>`;
};

const rendreEcran = ({ section, peutModifier, filtres }) => {
  const produits = listerProduits(filtres);
  const total = listerProduits().length;
  section.querySelector("tbody").innerHTML = produits.length === 0
    ? `<tr><td colspan="${peutModifier ? 6 : 5}" class="vide">${total === 0 ? "Le catalogue est vide." : "Aucun produit ne correspond à votre recherche."}</td></tr>`
    : produits.map((p) => ligneProduit(p, peutModifier)).join("");
  section.querySelector(".table-footer span").textContent =
    `${pluriel(produits.length, "produit")} affiché${produits.length > 1 ? "s" : ""} sur ${total}`;
  section.querySelector(".page-heading .muted").textContent =
    `${pluriel(total, "produit")} · ${pluriel(listerCategories().length, "catégorie")}`;
};

// Liste déroulante du filtre + liste de la modale, alimentées par les catégories enregistrées (RG12)
const remplirCategories = () => {
  const options = listerCategories()
    .map(({ code, libelle }) => `<option value="${escapeHtml(code)}">${escapeHtml(libelle)}</option>`).join("");
  ecrans.forEach(({ section, filtres }) => {
    const filtre = section.querySelector("select");
    filtre.innerHTML = `<option value="">Toutes les catégories</option>${options}`;
    filtre.value = filtres.categorie;
    if (filtre.selectedIndex === -1) filtre.value = ""; // la catégorie n'existe plus
  });
  const choix = formulaire.elements.categorie.value;
  formulaire.elements.categorie.innerHTML = `<option value="">Choisir une catégorie</option>${options}`;
  formulaire.elements.categorie.value = choix;
  if (formulaire.elements.categorie.selectedIndex === -1) formulaire.elements.categorie.value = "";
};

const rendreTout = () => {
  remplirCategories();
  ecrans.forEach(rendreEcran);
};

// ─── Modale (création + modification avec le même formulaire) ───
const formulaire = document.querySelector("#form-produit");
const titreModale = document.querySelector("#titre-modale");

const afficherErreurs = (erreurs = {}) => {
  formulaire.querySelectorAll("[data-erreur]").forEach((p) => (p.textContent = ""));
  formulaire.querySelectorAll(".invalide").forEach((c) => c.classList.remove("invalide"));
  Object.entries(erreurs).forEach(([champ, message]) => {
    formulaire.querySelector(`[data-erreur="${champ}"]`).textContent = message;
    formulaire.elements[champ]?.classList.add("invalide");
  });
};

const preparerFormulaire = (produit = null) => {
  formulaire.reset();
  afficherErreurs();
  remplirCategories();
  formulaire.elements.id.value = produit ? produit.id : "";
  titreModale.textContent = produit ? "Modifier le produit" : "Nouveau produit";
  if (produit) {
    const { nom, categorie, prix, stock, note } = produit; // DESTRUCTURING
    Object.entries({ nom, categorie, prix, stock, note }).forEach(([champ, valeur]) => {
      formulaire.elements[champ].value = valeur;
    });
  }
};

formulaire.addEventListener("submit", (event) => {
  event.preventDefault();
  const { id, nom, categorie, prix, stock, note } = Object.fromEntries(new FormData(formulaire));
  // FormData renvoie TOUJOURS des chaînes : on convertit (champ vide => NaN => erreur)
  const donnees = {
    nom: nom.trim(),
    categorie,
    prix: prix === "" ? NaN : Number(prix),
    stock: stock === "" ? NaN : Number(stock),
    note: note === "" ? 0 : Number(note), // la note est facultative
  };

  const erreurs = validerProduit(donnees);
  afficherErreurs(erreurs);
  if (Object.keys(erreurs).length > 0) return;

  try {
    if (id) modifierProduit(Number(id), donnees); // champ caché rempli = modification
    else creerProduit(donnees);
    toast(id ? `Produit « ${donnees.nom} » modifié.` : `Produit « ${donnees.nom} » ajouté.`);
    rendreTout();
    location.hash = "#gestion-produits"; // ferme la modale
  } catch ({ message }) {
    afficherErreurs({ general: message });
  }
});

// Boutons « Nouveau produit » (catalogue et gestion)
document.querySelectorAll('.page-heading a[href="#nouveau-produit"]').forEach((bouton) =>
  bouton.addEventListener("click", (event) => {
    if (listerCategories().length === 0) { // RG11 : pas de catégorie => pas de produit
      event.preventDefault();
      location.hash = "#aucune-categorie";
      return;
    }
    preparerFormulaire(); // ensuite le lien ouvre la modale (#nouveau-produit)
  }));

let idASupprimer = null;
const questionSuppression = document.querySelector("#confirmation-question");

document.querySelector("#btn-confirmer-suppression").addEventListener("click", () => {
  if (idASupprimer === null) return;
  const produit = listerProduits().find((p) => p.id === idASupprimer);
  supprimerProduit(idASupprimer);
  toast(`Produit « ${produit?.nom ?? ""} » supprimé.`);
  idASupprimer = null;
  rendreTout(); // puis le lien ramène à #gestion-produits
});

// ─── Recherche, filtre et clics sur les lignes (un écouteur par écran) ───
ecrans.forEach((ecran) => {
  const { section } = ecran;

  section.querySelector('input[type="search"]').addEventListener("input", ({ target }) => {
    ecran.filtres = { ...ecran.filtres, recherche: target.value };
    rendreEcran(ecran);
  });
  section.querySelector("select").addEventListener("change", ({ target }) => {
    ecran.filtres = { ...ecran.filtres, categorie: target.value };
    rendreEcran(ecran);
  });

 
  section.querySelector("tbody").addEventListener("click", ({ target }) => {
    const lien = target.closest("a[data-action]");
    if (!lien) return;
    const { action, id } = lien.dataset; // DESTRUCTURING du dataset
    const produit = listerProduits().find((p) => p.id === Number(id));
    if (!produit) return;
    if (action === "modifier") preparerFormulaire(produit); // le lien ouvre ensuite la modale
    if (action === "supprimer") {
      idASupprimer = produit.id;
      questionSuppression.textContent = `Supprimer « ${produit.nom} » ?`;
    }
  });
});

// ─── Démarrage ───
initialiserDonnees();
rendreTout();