// Muscles suivis par l'appli
const MUSCLES = {
  pecs:"Pectoraux", dos:"Grand dorsal", hautdos:"Haut du dos", epaules:"Épaules", eparr:"Arrière d'épaule",
  biceps:"Biceps", triceps:"Triceps", avbras:"Avant-bras", abdos:"Abdos", lombaires:"Bas du dos",
  fessiers:"Fessiers", quadri:"Quadriceps", ischio:"Ischio-jambiers", mollets:"Mollets"
};
// Un exercice : [nom, lieu (s = salle, r = street, x = les deux), schéma, muscles directs, muscles aidants, mesure (kg | reps | sec), répétitions mini, maxi, repos en s, niveau 1 à 3, conseil]
const EXOS = {
  dc:["Développé couché","s","pousseH","pecs","triceps epaules","kg",6,10,150,1,"Omoplates serrées, pieds au sol, barre au bas des pecs."],
  dch:["Développé incliné haltères","s","pousseH","pecs","epaules triceps","kg",8,12,120,1,"Banc à 30°. Descends jusqu'à sentir l'étirement."],
  chestp:["Presse à pectoraux","s","pousseH","pecs","triceps","kg",8,12,120,1,"Réglage : poignées à hauteur du milieu des pecs."],
  ecarte:["Écarté à la poulie","s","isoPecs","pecs","","kg",12,15,75,1,"Coudes à peine fléchis, serre 1 seconde devant."],
  dm:["Développé militaire","s","pousseV","epaules","triceps hautdos","kg",6,10,150,2,"Fessiers serrés, ne cambre pas."],
  dmh:["Développé épaules haltères","s","pousseV","epaules","triceps","kg",8,12,120,1,"Coudes légèrement devant le corps."],
  elevlat:["Élévations latérales","s","isoEp","epaules","","kg",12,20,60,1,"Monte jusqu'à l'épaule, redescends en 2 secondes."],
  tirv:["Tirage vertical","s","tireV","dos","biceps hautdos","kg",8,12,120,1,"Coudes vers les poches, sans te balancer."],
  tracs:["Tractions à la salle","s","tireV","dos","biceps hautdos","reps",5,10,150,2,"Menton au-dessus de la barre, bras tendus en bas."],
  rowb:["Rowing barre","s","tireH","hautdos dos","biceps lombaires eparr","kg",6,10,150,2,"Dos plat, buste à 45°, barre au nombril."],
  rowp:["Rowing à la poulie basse","s","tireH","hautdos dos","biceps eparr","kg",8,12,120,1,"Tire avec les coudes, pas avec les mains."],
  rowh:["Rowing haltère un bras","s","tireH","dos hautdos","biceps","kg",8,12,90,1,"Main et genou sur le banc, coude vers la hanche."],
  facep:["Face pull","s","isoEpArr","eparr","hautdos","kg",12,20,60,1,"Corde vers le front, pouces vers l'arrière."],
  oiseau:["Oiseau à la machine","s","isoEpArr","eparr","hautdos","kg",12,20,60,1,"Petit poids, aucune prise d'élan."],
  squat:["Squat barre","s","genou","quadri fessiers","lombaires ischio","kg",5,8,180,2,"Descends cuisses parallèles si ton dos reste plat."],
  presse:["Presse à cuisses","s","genou","quadri","fessiers","kg",8,12,150,1,"Ne décolle pas le bas du dos du dossier."],
  goblet:["Goblet squat","s","genou","quadri fessiers","abdos","kg",10,15,120,1,"Haltère contre la poitrine, coudes entre les genoux."],
  legext:["Leg extension","s","isoQuadri","quadri","","kg",12,15,75,1,"Marque 1 seconde en haut."],
  sdt:["Soulevé de terre roumain","s","hanche","ischio fessiers","lombaires avbras","kg",8,12,150,2,"Pousse les fesses en arrière, barre collée aux cuisses."],
  legcurl:["Leg curl","s","isoIschio","ischio","mollets","kg",10,15,75,1,"Redescends lentement, en 3 secondes."],
  hipt:["Hip thrust","s","hanche","fessiers","ischio","kg",8,12,120,1,"Menton rentré, serre 1 seconde en haut."],
  mollets:["Mollets debout","s","isoMollets","mollets","","kg",10,15,60,1,"Pause en bas, pause en haut."],
  curl:["Curl haltères","s","isoBi","biceps","avbras","kg",8,12,75,1,"Coudes fixes le long du corps."],
  curlm:["Curl marteau","s","isoBi","biceps avbras","","kg",10,15,75,1,"Pouces vers le haut."],
  exttri:["Extension triceps à la corde","s","isoTri","triceps","","kg",10,15,75,1,"Écarte la corde en bas."],
  exttete:["Extension triceps au-dessus de la tête","s","isoTri","triceps","","kg",10,15,75,1,"Coudes pointés devant, grand étirement."],
  crunchp:["Crunch à la poulie","s","abdos","abdos","","kg",10,15,60,1,"Enroule la colonne, ne tire pas avec les bras."],

  austr:["Tractions australiennes","r","tireH","hautdos dos","biceps eparr","reps",8,15,90,1,"Corps gainé, poitrine à la barre. Pieds plus loin = plus dur."],
  tracneg:["Tractions négatives","r","tireV","dos","biceps avbras","reps",4,8,120,1,"Saute en haut, redescends en 4 à 5 secondes."],
  trac:["Tractions pronation","r","tireV","dos","biceps hautdos avbras","reps",5,12,150,2,"Bras tendus en bas, menton au-dessus de la barre."],
  chin:["Tractions supination","r","tireV","dos biceps","avbras","reps",5,12,150,2,"Paumes vers toi. Excellent pour les biceps."],
  tracl:["Tractions lestées","r","tireV","dos","biceps hautdos","kg",4,8,180,3,"Note seulement le poids ajouté."],
  tracarch:["Tractions archer","r","tireV","dos","biceps hautdos","reps",3,8,180,3,"Un bras tire, l'autre reste presque tendu."],
  muscleup:["Muscle-up","r","tireV","dos pecs","triceps biceps","reps",1,5,180,3,"Tire vers la taille, pas vers le menton."],
  pompinc:["Pompes inclinées","r","pousseH","pecs","triceps epaules","reps",8,20,90,1,"Mains sur un banc. Plus c'est haut, plus c'est facile."],
  pomp:["Pompes","r","pousseH","pecs","triceps epaules abdos","reps",8,25,90,1,"Corps droit, coudes à 45°, poitrine près du sol."],
  pompdec:["Pompes pieds surélevés","r","pousseH","pecs epaules","triceps","reps",8,20,90,2,"Pieds sur un banc, bassin aligné."],
  pompdia:["Pompes diamant","r","isoTri","triceps","pecs","reps",6,20,90,2,"Mains rapprochées sous la poitrine."],
  pomparch:["Pompes archer","r","pousseH","pecs","triceps epaules","reps",4,12,120,3,"Un bras pousse, l'autre se tend sur le côté."],
  dipsb:["Dips sur banc","r","isoTri","triceps","pecs epaules","reps",8,20,90,1,"Dos près du banc, arrête à 90°."],
  dips:["Dips barres parallèles","r","pousseH","pecs triceps","epaules","reps",5,15,120,2,"Descends jusqu'à 90°, sans hausser les épaules."],
  dipsl:["Dips lestés","r","pousseH","pecs triceps","epaules","kg",4,10,180,3,"Note seulement le poids ajouté."],
  pike:["Pompes pike","r","pousseV","epaules","triceps","reps",6,15,120,1,"Fesses en l'air, tête qui descend devant les mains."],
  hspu:["Pompes en équilibre au mur","r","pousseV","epaules","triceps hautdos","reps",3,10,180,3,"Dos au mur. Pose la tête en douceur."],
  tuckfl:["Front lever groupé","r","statTire","dos abdos","hautdos","sec",8,20,120,2,"Bras tendus, genoux contre la poitrine, dos horizontal."],
  planchel:["Planche lean","r","statPousse","epaules pecs","abdos","sec",10,25,90,2,"Position de pompe, épaules avancées devant les mains."],
  squatpdc:["Squats au poids du corps","r","genou","quadri fessiers","","reps",15,30,75,1,"Talons au sol, descends sous la parallèle si tu peux."],
  bulg:["Squat bulgare","x","genou","quadri fessiers","ischio","reps",8,15,90,1,"Pied arrière sur un banc. Compte les reps par jambe."],
  pistola:["Pistol squat assisté","r","genou","quadri fessiers","ischio","reps",4,10,120,2,"Tiens un poteau, descends lentement."],
  pistol:["Pistol squat","r","genou","quadri fessiers","ischio abdos","reps",3,8,150,3,"Une jambe, talon au sol, l'autre jambe tendue devant."],
  nordic:["Nordic curl","r","hanche","ischio","fessiers","reps",3,8,150,3,"Chevilles bloquées, freine la descente le plus longtemps possible."],
  pontu:["Pont fessier une jambe","r","hanche","fessiers ischio","","reps",10,20,60,1,"Serre le fessier 1 seconde en haut."],
  mollu:["Mollet sur une marche","r","isoMollets","mollets","","reps",12,25,60,1,"Une jambe, grande amplitude."],
  genoux:["Relevés de genoux suspendu","r","abdos","abdos","avbras","reps",8,20,75,1,"Enroule le bassin, ne te balance pas."],
  jambes:["Relevés de jambes suspendu","r","abdos","abdos","avbras","reps",6,15,90,2,"Jambes tendues jusqu'à l'horizontale."],
  lsit:["L-sit","r","abdos","abdos","triceps quadri","sec",8,25,90,3,"Épaules basses, jambes tendues à l'horizontale."],
  gainage:["Gainage planche","x","abdos","abdos","lombaires","sec",20,60,60,1,"Serre fessiers et abdos, respire."],
  superman:["Superman","r","lombaires","lombaires","fessiers eparr","reps",10,20,60,1,"Monte sans à-coup, tiens 2 secondes."],
  ytw:["Élévations Y au sol","r","isoEpArr","eparr","hautdos","reps",10,20,60,1,"Allongé sur le ventre, pouces au ciel."],
  curlb:["Curl élastique","r","isoBi","biceps","","reps",12,20,60,1,"Élastique sous les pieds, coudes fixes."],
  dead:["Suspension à la barre","r","avbras","avbras","dos","sec",20,60,60,1,"Épaules actives, serre fort la barre."]
};
const MESURE = {kg:"kg", reps:"reps", sec:"s"};
// Chemins de progression street : on passe à la suite quand l'objectif est atteint sur 3 séries
const CHEMINS = [
  {id:"tirer", n:"Tirer", but:"Muscle-up", e:[["austr",12],["tracneg",6],["trac",8],["tracarch",5],["muscleup",3]]},
  {id:"pousser", n:"Pousser", but:"Pompes archer", e:[["pompinc",15],["pomp",20],["pompdia",15],["pompdec",18],["pomparch",10]]},
  {id:"dips", n:"Dips", but:"Dips lestés à +20 kg", e:[["dipsb",15],["dips",12],["dipsl",8]]},
  {id:"epaules", n:"Équilibre et épaules", but:"Pompes en équilibre", e:[["pike",12],["planchel",20],["hspu",8]]},
  {id:"jambes", n:"Jambes", but:"Pistol squat", e:[["squatpdc",25],["bulg",12],["pistola",8],["pistol",6]]},
  {id:"centre", n:"Abdos", but:"L-sit 20 s", e:[["gainage",45],["genoux",15],["jambes",12],["lsit",20]]}
];
// Exercices choisis par schéma, du plus simple au plus dur : [débutant, intermédiaire, avancé]
const CHOIX = {
  s:{pousseH:[["chestp","dch"],["dc","dch"],["dc","dch"]], pousseV:[["dmh"],["dmh","dm"],["dm","dmh"]], tireV:[["tirv"],["tirv","tracs"],["tracs","tirv"]], tireH:[["rowp","rowh"],["rowb","rowp"],["rowb","rowh"]],
     genou:[["presse","goblet"],["squat","presse"],["squat","presse"]], hanche:[["hipt","sdt"],["sdt","hipt"],["sdt","hipt"]], isoEp:[["elevlat"],["elevlat"],["elevlat"]], isoEpArr:[["facep"],["facep","oiseau"],["oiseau","facep"]],
     isoBi:[["curl","curlm"],["curl","curlm"],["curl","curlm"]], isoTri:[["exttri","exttete"],["exttete","exttri"],["exttete","exttri"]], abdos:[["crunchp","gainage"],["crunchp"],["crunchp"]], isoMollets:[["mollets"],["mollets"],["mollets"]],
     isoPecs:[["ecarte"],["ecarte"],["ecarte"]], isoQuadri:[["legext"],["legext"],["legext"]], isoIschio:[["legcurl"],["legcurl"],["legcurl"]], lombaires:[["sdt"],["sdt"],["sdt"]], avbras:[["curlm"],["curlm"],["curlm"]]},
  r:{pousseH:[["pompinc","pomp"],["dips","pompdec"],["dipsl","pomparch"]], pousseV:[["pike"],["pike"],["hspu"]], tireV:[["tracneg"],["trac","chin"],["tracl","tracarch"]], tireH:[["austr"],["austr"],["austr"]],
     genou:[["squatpdc","bulg"],["bulg","pistola"],["pistol","bulg"]], hanche:[["pontu"],["pontu"],["nordic","pontu"]], isoEp:[["pike"],["pike"],["planchel"]], isoEpArr:[["ytw"],["ytw"],["ytw"]],
     isoBi:[["curlb"],["chin","curlb"],["chin","curlb"]], isoTri:[["dipsb"],["pompdia"],["pompdia"]], abdos:[["genoux","gainage"],["genoux","jambes"],["lsit","jambes"]], isoMollets:[["mollu"],["mollu"],["mollu"]],
     isoPecs:[["pompinc"],["pompdec"],["pompdec"]], isoQuadri:[["squatpdc"],["pistola"],["pistola"]], isoIschio:[["pontu"],["pontu"],["nordic"]], lombaires:[["superman"],["superman"],["superman"]], avbras:[["dead"],["dead"],["dead"]]}
};
// Schéma à ajouter quand un muscle est en retard
const RENFORT = {pecs:"isoPecs", dos:"tireV", hautdos:"tireH", epaules:"isoEp", eparr:"isoEpArr", biceps:"isoBi", triceps:"isoTri", avbras:"avbras", abdos:"abdos", lombaires:"lombaires", fessiers:"hanche", quadri:"isoQuadri", ischio:"isoIschio", mollets:"isoMollets"};
const MODELES = {
  A:["Corps entier A",["genou","pousseH","tireH","isoEp","abdos"]],
  B:["Corps entier B",["hanche","tireV","pousseV","isoTri","isoBi"]],
  C:["Corps entier C",["genou","pousseH","tireV","isoEpArr","isoMollets"]],
  H1:["Haut du corps A",["pousseH","tireV","pousseV","tireH","isoBi","isoTri"]],
  H2:["Haut du corps B",["tireH","pousseH","tireV","isoEp","isoTri","isoBi"]],
  J1:["Bas du corps A",["genou","hanche","isoQuadri","isoMollets","abdos"]],
  J2:["Bas du corps B",["hanche","genou","isoIschio","isoMollets","abdos"]],
  P1:["Pousser",["pousseH","pousseV","isoPecs","isoEp","isoTri"]],
  T1:["Tirer",["tireV","tireH","isoEpArr","isoBi","avbras"]]
};
const DECOUPE = {1:["A"],2:["A","B"],3:["A","B","C"],4:["H1","J1","H2","J2"],5:["H1","J1","P1","T1","J2"],6:["P1","T1","J1","P1","T1","J2"]};
