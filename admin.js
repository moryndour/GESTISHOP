


let KEY = "gs_users";

let utilisateur = LireSauvegarde() || [];


function Sauvegarder(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
}


function LireSauvegarde() {
    let MesUtilisateurs = localStorage.getItem(KEY);
    return JSON.parse(MesUtilisateurs);
}


function afficherUtilisateurs() {

    let liste = document.getElementById("listeUtilisateurs");

    liste.innerHTML = "";

    utilisateur.forEach(u => {

        liste.innerHTML += `
            <tr>
                <td>${u.prenom} ${u.nom}</td>
                <td>${u.email}</td>
                <td>${u.role}</td>
                <td>${u.creeLe || "-"}</td>
            </tr>
        `;
    });
}


function verifierprenom() {

    let prenom = document.getElementById("prenom");

    if (prenom.value.trim() == "") {
        alert("Prénom obligatoire");
        return false;
    }

    return true;
}


function verifiernom() {

    let nom = document.getElementById("nom");

    if (nom.value.trim() == "") {
        alert("Nom obligatoire");
        return false;
    }

    return true;
}


function verifierEmail() {

    let email = document.getElementById("email");

    if (email.value.trim() == "") {
        alert("Email obligatoire");
        return false;
    }

    let resultat = utilisateur.find(u =>
        u.email.toLowerCase() == email.value.trim().toLowerCase()
    );

    if (resultat) {
        alert("Email déjà utilisé");
        return false;
    }

    return true;
}


function verifierMotdepasse() {

    let motdepasse = document.getElementById("motDePasse");

    if (motdepasse.value.trim() == "") {
        alert("Mot de passe obligatoire");
        return false;
    }

    if (motdepasse.value.length < 8) {
        alert("Le mot de passe doit contenir au moins 8 caractères");
        return false;
    }

    if (!/[A-Z]/.test(motdepasse.value) ||
        !/[0-9]/.test(motdepasse.value)) {

        alert("Le mot de passe doit contenir une majuscule et un chiffre");
        return false;
    }

    return true;
}


function creerUtilisateur() {

    let prenom1 = verifierprenom();
    let nom1 = verifiernom();
    let email1 = verifierEmail();
    let motdepasse1 = verifierMotdepasse();

    if (!prenom1 || !nom1 || !email1 || !motdepasse1) {
        return;
    }

    let formulaire = document.getElementById("formUtilisateur");

    const donnee = Object.fromEntries(new FormData(formulaire));

    const { prenom, nom, email, motDePasse, role } = donnee;

    let nouvelUtilisateur = {
        id: Date.now(),
        prenom: prenom,
        nom: nom,
        email: email.trim().toLowerCase(),
        motDePasse: motDePasse,
        role: role,
        creeLe: new Date().toLocaleDateString("fr-FR")
    };

    utilisateur.push(nouvelUtilisateur);

    Sauvegarder(utilisateur);

    alert("Compte créé avec succès");

    formulaire.reset();

    afficherUtilisateurs();
}


let formulaire = document.getElementById("formUtilisateur");

formulaire.addEventListener("submit", (event) => {

    event.preventDefault();

    creerUtilisateur();

});
