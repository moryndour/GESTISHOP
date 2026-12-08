//les fonctions de l inscription
let KEY="utilisateur"
let utilisateur=LireSauvegarde()||[]
function verifierprenom(){
    let prenom=document.getElementById("prenom")
    if( prenom.value.trim()==""){
        alert("Prenom obligatoire")
        return false
    }
    return true
}
function verifiernom(){
    let nom=document.getElementById("nom")
    if( nom.value.trim()==""){
        alert("Nom obligatoire")
        return false
    }
    return true
}
function verifieEmail(){
    let email=document.getElementById("email")
    if(email.value.trim()==""){
        alert("Lemail ne doit pas etre vide ")
        return false
    }
    if(!email.value.includes("@gmail.com")){
        alert("L email doit contenir @gmail.com")
        return false
    }
    return true
}
function verifierMotdepasse(){
    let motdepasse=document.getElementById("motdepasse")
    if (motdepasse.value.trim() == "") {
    alert("Le mot de passe est obligatoire");
    return false
}
    if(motdepasse.value.length<8){
        alert("le mot de passe doit contenir au moins 8 lettre")
        return false
    }
 return true
}
function confirmermotdepasse(){
    let motdepasse=document.getElementById("motdepasse")
    let confirmermotdepasse=document.getElementById("confirmermotdepasse")
    if(motdepasse.value!==confirmermotdepasse.value){
      alert("les mots de passes ne correspond pas ")
      return false
    }
    return true
}
function inscrireutilisateur(){
   let nom1= verifiernom()
    let prenom1=verifierprenom()
   let email1= verifieEmail()
   let motdepasse1= verifierMotdepasse()
   let confirmer1= confirmermotdepasse()
   if(!nom1||!prenom1||!email1||!motdepasse1||!confirmer1){
    return
   }
   let btn1=document.getElementById("btn1")
   let formulaire=document.getElementById("formulaire")
   const donnee=Object.fromEntries(new FormData(formulaire))
   console.log(donnee)
   const {nom,prenom,email,motdepasse}=donnee;
   let resultat=utilisateur.find(n=>n.email==email)
   if(resultat){
    alert("email utiliser")
    return
   }
   utilisateur.push(donnee)
   Sauvegarder(utilisateur)
}
function Sauvegarder(data) {
    localStorage.setItem(KEY,JSON.stringify(data))
    
}
function LireSauvegarde(){
    let MesUtilisateurs=localStorage.getItem(KEY)
    return JSON.parse(MesUtilisateurs)
}
//le click
let btn1=document.getElementById("btn1")
btn1.addEventListener("click",()=>{
    inscrireutilisateur()
})
//la connexion 
let emailconnexion=document.getElementById("emailconnexion")
let motdepassseConnexion=document.getElementById("motdepassseConnexion")
let formulaireConnexion=document.getElementById("formulaireConnexion")
let btn2=document.getElementById("btn2")
btn2.addEventListener("click",()=>{
    if(emailconnexion.value==""){
        alert("EMAIL NE DOIT PAS ETRE VIDE")
        return
    }
    if(motdepassseConnexion.value==""){
        alert("Saisir le mot de passe")
        return
    }
    let R1=utilisateur.find(a=>a.email==emailconnexion.value&&a.motdepasse==motdepassseConnexion.value)
    if(R1){
        alert("CONNEXION REUSSI")
    }else{
        alert("COMPTE INTROUVABLE")
    }
    
})