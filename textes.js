// Mini-défis du jour, selon le niveau (débutant, intermédiaire, avancé)
const MINIS = [
  ["Fais 10 pompes, sur les genoux ou contre un mur si besoin","Fais 20 squats","Tiens 30 secondes de gainage","Monte les escaliers au lieu de l'ascenseur","Marche 10 minutes sans téléphone","Fais 15 ponts fessiers","Tiens la chaise contre un mur 30 secondes","Fais 10 pompes sur une table solide","Fais 20 montées de mollets","Fais 10 fentes par jambe","Fais 30 secondes de montées de genoux","Suspends-toi 15 secondes à une barre"],
  ["Fais 25 pompes en 2 fois maximum","Fais 40 squats","Tiens 1 minute de gainage","Fais 5 tractions, ou 10 australiennes","Marche 20 minutes après manger","Fais 15 pompes diamant","Tiens la chaise 1 minute","Fais 15 fentes par jambe","Fais 12 pompes pike","Suspends-toi 45 secondes","Fais 40 montées de mollets","Fais 20 superman lents"],
  ["Fais 50 pompes en 3 fois maximum","Fais 10 tractions strictes","Tiens 90 secondes de gainage","Fais 10 pistols, 5 par jambe","Tiens un L-sit 15 secondes, 3 fois","Fais 20 dips","Fais 10 pompes archer","Suspends-toi 1 minute","Marche 30 minutes d'un bon pas","Fais 80 squats","Fais 15 pompes pike pieds surélevés","Tiens l'équilibre au mur 45 secondes"]
];
// Grands défis : [id, nom, règle, but (perte, masse, tous), nombre de jours à cocher, points]
const DEFIS = [
  ["eau7","7 jours à l'eau","Aucune boisson sucrée pendant 7 jours.","tous",7,60],["pas7","8 000 pas, 7 fois","Atteins 8 000 pas pendant 7 jours.","perte",7,80],["prot7","Protéines 7 jours","Atteins ton objectif de protéines 7 jours.","tous",7,80],
  ["pomp100","100 pompes dans la journée","En autant de fois que tu veux.","tous",1,40],["trac50","50 tractions dans la semaine","Australiennes acceptées pour les débutants.","masse",5,80],["dod7","Au lit avant 23 h 30","7 soirs, téléphone hors du lit.","tous",7,70],
  ["leg5","5 portions par jour","5 fruits et légumes par jour, 5 jours.","tous",5,60],["cook4","4 repas maison","Cuisine 4 recettes de l'appli cette semaine.","tous",4,50],["note7","Tout noter","Note tout ce que tu manges, 7 jours, sans tricher.","tous",7,70],
  ["squat100","100 squats par jour","3 jours, en plusieurs fois.","tous",3,50],["gain5","Gainage 5 minutes","5 minutes au total dans la journée, 3 jours.","tous",3,40],["march30","30 minutes après manger","Marche 30 minutes après le repas, 5 jours.","perte",5,70],
  ["tot","Séance du matin","Finis une séance avant 10 h.","tous",1,40],["pote","Séance à deux","Emmène quelqu'un s'entraîner.","tous",1,40],["parc","Nouveau parc","Teste un spot de street workout où tu n'es jamais allé.","tous",1,40],
  ["petitdej","Petit-déjeuner protéiné","20 g de protéines le matin, 5 jours.","masse",5,60],["colla","Collation propre","Une collation de l'appli par jour, 5 jours.","masse",5,50],["rienfrit","Sans friture","7 jours sans rien de frit.","perte",7,70],
  ["record","Battre un record","Bats un record sur un exercice de ton choix.","tous",1,50],["photo","Photo du mois","Prends tes 3 photos dans les mêmes conditions.","tous",1,40],["mob7","Souple 7 jours","5 minutes d'étirements par jour.","tous",7,50],
  ["asc","Zéro ascenseur","5 jours par les escaliers.","perte",5,50],["vit","Repas sans écran","5 repas sans téléphone ni télé.","tous",5,40],["prep","Dimanche cuisine","Prépare 3 repas d'avance.","tous",1,40]
];
const PHRASES = {
  debut:["Le plus dur, c'est la première semaine. Tu y es déjà.","Commence petit, mais commence aujourd'hui.","Une séance moyenne vaut mieux qu'une séance parfaite jamais faite.","Tu n'as pas besoin d'être motivé, juste d'enfiler tes baskets."],
  dette:["Une séance ratée, ça se répare. Vingt minutes, et on n'en parle plus.","Tu as pris un crédit la semaine dernière. Rembourse-le.","Personne ne la fera à ta place, cette séance."],
  serie:["Tu tiens. C'est ça qui change un corps.","La régularité se voit avant le miroir : elle se voit ici.","Continue comme ça, ne cherche pas plus compliqué."],
  tous:["Dans 3 mois, tu seras content d'avoir bougé ce soir.","Ajoute une rep. Juste une.","Ton corps retient ce que tu répètes.","Mange bien, dors bien, tire fort.","Le poids du jour ment, la tendance dit vrai.","Pas envie ? Fais l'échauffement, tu décideras après.","La barre s'en fiche de ton humeur.","Compare-toi à ta photo d'il y a un mois, pas à Instagram.","Un écart ne gâche rien. Deux semaines d'écarts, si.","Fais-le fatigué, mais fais-le proprement.","La dernière série, c'est celle qui compte.","Tu n'es pas en retard, tu es en train de le faire.","Ce soir, bois de l'eau et couche-toi tôt. C'est aussi de l'entraînement.","Les abdos se voient en cuisine, le dos se voit à la barre.","Plus lourd qu'hier, ou mieux qu'hier.","Une bonne semaine, c'est juste quatre bonnes décisions.","Le repos n'est pas une excuse, c'est la moitié du travail."]
};
function phrase() { const l = dettes().length ? PHRASES.dette : ecart(S.debut, jour()) < 7 ? PHRASES.debut : serieSemaines() >= 3 && graine(jour()) % 2 ? PHRASES.serie : PHRASES.tous; return l[graine(jour() + "p") % l.length]; }
// D'où viennent les règles de calcul
const SOURCES = [
  ["Vitesse de perte","Des sportifs qui perdaient 0,7 % de leur poids par semaine ont pris du muscle ; pas ceux qui allaient deux fois plus vite.","Garthe et coll., 2011","https://pubmed.ncbi.nlm.nih.gov/21558571/"],
  ["Vitesse de prise","Avec un gros surplus, c'est surtout le gras qui monte plus vite, pas le muscle. Petite étude : 17 personnes.","Helms et coll., 2023","https://pubmed.ncbi.nlm.nih.gov/37914977/"],
  ["Protéines","Au-delà d'environ 1,6 g par kilo et par jour, pas de gain de muscle en plus. L'appli vise un peu au-dessus, par sécurité pendant une perte.","Morton et coll., 2018 (49 études)","https://pubmed.ncbi.nlm.nih.gov/28698222/"],
  ["Séries par semaine","Plus de séries donne plus de muscle, avec un gain qui diminue. L'appli compte une demi-série pour un muscle aidant, comme ces chercheurs.","Pelland et coll., 67 études","https://sportrxiv.org/index.php/server/preprint/download/460/967/908"],
  ["Gras d'après photo","Un outil de laboratoire se trompe d'environ 2 points face à un scanner médical. Une IA grand public n'est pas testée ainsi : lis une fourchette, jamais un chiffre exact.","Majmudar et coll., 2022","https://pmc.ncbi.nlm.nih.gov/articles/PMC9243018"],
  ["Métabolisme","Équations de Mifflin-St Jeor, ou de Katch-McArdle si tu as pris tes mesures au mètre. L'appli les corrige ensuite avec ton poids et tes repas réels.","Formules classiques, erreur courante de 10 %",""],
  ["Gras au mètre ruban","Formule de la marine américaine (Hodgdon et Beckett) : tour de cou, taille et hanches. Marge d'environ 4 points.","Formule classique",""],
  ["Repères supposés","Vitesse de prise selon le niveau, seuils de silhouette, séries visées et rythme des records sont des repères de terrain, pas des preuves.","À ajuster avec tes résultats",""]
];
