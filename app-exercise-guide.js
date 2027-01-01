// Guide pédagogique indépendant : ne modifie ni les données sportives ni les illustrations.
(() => {
  "use strict";
  const guides = Object.create(null);
  // Position | action (étapes séparées par ; ) | respiration | erreur | comptage optionnel
  const rows = `
march_on_spot|Debout, pieds sous les hanches, bras libres.|Soulève un pied puis repose-le; Soulève l’autre en balançant doucement les bras.|Respire librement.|Ne piétine pas fortement et garde les épaules basses.
arm_circles|Debout, pieds stables, bras ouverts sur les côtés.|Dessine de petits cercles avec les bras; Agrandis-les seulement si les épaules restent confortables; Inverse le sens à mi-durée.|Respire librement.|Ne hausse pas les épaules et ne force pas l’amplitude.
arm_open_close|Debout, bras ouverts à hauteur confortable, coudes souples.|Rapproche les mains devant la poitrine; Ouvre à nouveau les bras sans aller loin derrière le dos.|Inspire en ouvrant, souffle en refermant.|Ne cambre pas le dos.
dynamic_walk|Debout, regard devant, sur un trajet dégagé ou sur place.|Marche d’un pas énergique; Plie légèrement les coudes et balance les bras en opposition aux jambes.|Respire régulièrement.|Ne cherche pas à allonger excessivement les pas.
slow_knee_raises|Debout près d’un appui stable si nécessaire.|Soulève un genou devant toi à hauteur confortable; Repose le pied et alterne.|Souffle à la montée.|Ne penche pas le buste en arrière.
side_steps|Debout, genoux souples, espace libre sur les côtés.|Écarte le pied droit; Rapproche le gauche sans croiser; Répète puis repars à gauche.|Respire librement.|Ne saute pas si tu débutes.
mountain_climber_slow|Au sol, place les mains sous les épaules et les pieds derrière toi, comme pour une pompe.|Ramène lentement un genou sous le ventre; Replace le pied derrière; Change de jambe.|Souffle en rapprochant le genou.|Ne laisse pas tomber le bassin et évite les mouvements rapides.
stomping|Debout, pieds sous les hanches, genoux souples.|Fais des petits pas rapides sur place; Pose les pieds doucement en gardant un rythme régulier.|Respire librement.|Ne frappe pas le sol avec les talons.
butt_kicks|Debout, pieds écartés de la largeur du bassin.|Plie un genou pour rapprocher le talon des fesses; Repose le pied puis alterne.|Respire librement.|Ne projette pas le genou vers l’avant et ne force pas le talon à toucher les fesses.
cross_knee_tap|Debout, mains devant le corps.|Monte le genou droit; Touche-le doucement de la main gauche si possible; Repose le pied et inverse.|Souffle au rapprochement.|Ne te penche pas fortement pour atteindre le genou.
step_touch|Debout, pieds proches, genoux souples.|Fais un pas à droite; Touche le sol avec le pied gauche près du droit; Repars dans l’autre sens.|Respire librement.|Ne croise pas les pieds.
ranger_step|Debout, espace dégagé des deux côtés.|Fais un pas à droite; Passe doucement le pied gauche derrière le droit; Reviens puis inverse les côtés.|Respire librement.|Ne serre pas les jambes au point de perdre l’équilibre.
lateral_steps|Debout, pieds parallèles, genoux souples.|Fais quelques pas de côté à droite; Rapproche les pieds entre les pas; Change de direction.|Respire librement.|Évite de croiser les pieds ou de pivoter brusquement.
skater_steps|Debout, genoux légèrement pliés.|Fais un pas ample mais confortable à droite; Transfère ton poids sur le pied droit; Fais le même mouvement à gauche.|Respire librement.|Ne saute pas et garde le genou d’appui dans l’axe du pied.
light_boxer|Debout, un pied un peu en avant, poings relâchés près du menton.|Déplace doucement le poids d’un pied à l’autre; Fais de petits pas sur place en gardant les mains levées.|Respire librement.|Ne bloque pas les genoux ni les épaules.
walk_acceleration|Sur un trajet dégagé ou un tapis déjà en mouvement lent.|Augmente progressivement ton rythme de marche; Maintiens une allure contrôlée; Ralentis progressivement.|Respire régulièrement.|Ne passe pas brutalement à la course.
no_jump_jacks|Debout, pieds proches, bras le long du corps.|Écarte un pied sur le côté en levant les bras à hauteur confortable; Ramène le pied et baisse les bras; Alterne les côtés sans sauter.|Respire librement.|Ne force pas les épaules et ne décolle pas les deux pieds.
slow_walk|Debout, espace de marche dégagé.|Marche à petits pas tranquilles; Laisse les bras se relâcher progressivement.|Respire librement.|Ne t’arrête pas brutalement après un effort intense.
walk|Debout, chaussures adaptées et trajet dégagé.|Marche avec des pas naturels; Accompagne le mouvement par les bras à une allure où tu peux encore parler.|Respire régulièrement.|N’allonge pas artificiellement les foulées.
run_treadmill|Sur un tapis stable, familiarise-toi avec les commandes et fixe le dispositif d’arrêt si disponible.|Commence par marcher; Accélère progressivement jusqu’à une course maîtrisée; Ralentis avant de quitter le tapis arrêté.|Respire régulièrement.|Ne saute pas sur un tapis en mouvement et ne change pas brutalement vitesse ou pente.
run_outdoor|Choisis un terrain dégagé, des chaussures adaptées et une allure accessible.|Commence par marcher; Passe à une foulée légère et régulière; Ralentis en cas de fatigue ou d’obstacle.|Respire régulièrement.|Ne compense pas la fatigue en allongeant les foulées.
bike|Sur un vélo adapté, règle la selle et vérifie freins et pédales.|Pédale régulièrement avec une résistance adaptée; Garde les épaules relâchées et les mains sur le guidon.|Respire librement.|Ne bloque pas les genoux en bas de pédalage.
cyclist_half_squat|Debout, pieds sous les épaules, talons au sol.|Recule légèrement les fesses en pliant les genoux; Remonte en poussant dans les pieds.|Inspire en descendant, souffle en remontant.|Ne rentre pas les genoux vers l’intérieur.
ankle_circles|Assis ou debout avec appui, soulève légèrement un pied.|Fais tourner le pied autour de la cheville; Inverse le sens; Change de pied.|Respire librement.|Ne force pas une rotation douloureuse.
shoulder_rolls|Debout ou assis, bras relâchés.|Monte les épaules, roule-les vers l’arrière puis abaisse-les; Inverse doucement le sens.|Respire librement.|Ne fais pas tourner la tête avec les épaules.
child_pose_stretch|À quatre pattes sur un tapis, genoux confortablement espacés.|Recule les fesses vers les talons; Allonge les mains devant toi et relâche le dos dans une amplitude confortable.|Respire lentement.|Ne force pas les genoux ni les hanches. Cette fiche correspond à la position de l’enfant, pas au chat-vache.
gentle_neck_rotation|Assis ou debout, tête droite, épaules basses.|Tourne la tête doucement à droite; Reviens au centre puis tourne à gauche.|Respire librement.|Ne bascule pas la tête en arrière et ne tire pas avec la main.
chest_stretch|Debout, pieds stables, bras relâchés.|Ouvre doucement les bras ou rapproche légèrement les omoplates; Garde la poitrine ouverte sans forcer.|Respire tranquillement.|Ne creuse pas le bas du dos.
ballet_preparatory_arms|Debout, pieds parallèles ou naturellement ouverts.|Arrondis les bras devant le bas du ventre comme autour d’un ballon; Garde les coudes souples, les doigts détendus.|Respire librement.|Ne hausse pas les épaules ni ne force l’ouverture des pieds.
ballet_gliding_tendu|Debout, une main sur une chaise stable.|Glisse un pied au sol vers l’avant ou le côté jusqu’à allonger la jambe; Ramène-le sans perdre le contact du sol.|Souffle en allongeant.|Ne force pas la rotation du pied ni ne reporte le poids sur le pied mobile.|Un aller-retour du pied = une répétition ; respecte la répartition prévue.
ballet_weight_transfer|Debout, pieds sous les hanches et appui proche.|Fléchis à peine les genoux; Déplace ton poids sur le pied droit sans pencher le buste; Reviens au centre puis à gauche.|Respire librement.|Ne tords pas les genoux : ils suivent les pieds.|Un transfert avec retour = une répétition.
ballet_eight_count_phrase|Debout, près d’un appui stable, bras arrondis en position préparatoire.|Compte huit temps à rythme confortable et suis la phrase indiquée dans la consigne de référence ci-dessous.|Respire librement.|Ne précipite pas les transitions.|Une phrase de huit temps = un tour.
demi_plie|Debout, pieds parallèles ou légèrement ouverts, près d’une chaise stable.|Plie légèrement les genoux dans le sens des orteils; Remonte sans verrouiller les genoux.|Inspire en pliant, souffle en remontant.|Ne décolle pas les talons et ne force pas l’ouverture.
second_position_arms|Debout, épaules relâchées.|Ouvre les bras sur les côtés à hauteur confortable; Arrondis légèrement les coudes et détends les mains.|Respire librement.|Ne tiens pas les bras plus haut que les épaules.
swan_step|Debout, trajet libre et bras souples.|Avance lentement en posant chaque pied avec contrôle; Ouvre puis rapproche doucement les bras devant toi.|Respire librement.|Ne cherche pas à marcher sur une ligne trop étroite si tu manques d’équilibre.
arabesque_simplified|Debout, une main sur une chaise stable, genou d’appui souple.|Glisse un pied derrière toi; Soulève-le légèrement si tu restes stable; Repose et change de côté selon la consigne.|Respire librement.|Ne cambre pas et ne cherche pas à lever haut la jambe.
front_developpe_simplified|Debout, avec une main sur un appui stable.|Soulève un genou devant toi; Tends doucement la jambe à hauteur confortable; Replie puis repose le pied.|Souffle en tendant.|Ne verrouille pas le genou et ne penche pas en arrière.|Un lever, une extension et un retour = une répétition.
court_bow|Debout, un pied légèrement derrière l’autre.|Plie doucement les deux genoux en inclinant un peu le buste; Ouvre les bras; Reviens debout.|Inspire en descendant, souffle en remontant.|Ne force pas la flexion ni le croisement des pieds.
dancer_sway|Debout, pieds écartés confortablement.|Déplace ton poids d’une jambe à l’autre; Laisse les bras accompagner le mouvement.|Respire librement.|Ne balance pas le buste au-delà des appuis.
passe_simplified|Debout près d’une chaise stable.|Transfère le poids sur une jambe; Fais glisser la pointe de l’autre pied jusqu’à la cheville d’appui; Garde l’équilibre puis repose.|Respire tranquillement.|Ne force pas l’ouverture du genou ni ne monte plus haut que prévu.
ballet_sequence|Debout, espace dégagé et chaise stable à portée.|Enchaîne demi-plié, montée sur pointes, pas du cygne, retiré bas, arabesque simplifiée et révérence.|Respire sans retenir l’air.|Passe lentement d’un mouvement à l’autre.|Un enchaînement complet = un tour.
single_leg_balance|Debout, près d’un support stable, regard fixé devant toi.|Soulève un pied de quelques centimètres; Garde l’équilibre, puis repose; Change de côté.|Respire librement.|Ne bloque pas le genou d’appui.
slow_calf_raises|Debout, mains sur une chaise stable si nécessaire.|Monte lentement les talons; Redescends doucement jusqu’au sol.|Souffle en montant.|Ne roule pas les chevilles vers l’extérieur.
chair_squat|Debout devant une chaise solide sans roulettes, pieds sous les hanches.|Recule les fesses vers l’assise en pliant les genoux; Effleure ou assieds-toi de façon contrôlée; Remonte en poussant dans les pieds.|Inspire en descendant, souffle en remontant.|Ne te laisse pas tomber sur la chaise.
squats|Debout, pieds environ largeur des épaules, pointes légèrement ouvertes si confortable.|Recule les fesses comme pour t’asseoir; Plie les genoux dans l’axe des pieds, talons au sol; Remonte en poussant dans les pieds.|Inspire en descendant, souffle en remontant.|Ne rentre pas les genoux et ne descends pas plus bas que ton amplitude confortable.
wall_sit|Dos contre un mur, pieds légèrement avancés.|Fais glisser le dos vers le bas jusqu’à une flexion confortable; Tiens la position; Remonte doucement.|Respire sans bloquer.|Ne force pas une position à angle droit et ne laisse pas les genoux rentrer.
assisted_reverse_lunges|Debout, une main sur un appui stable.|Recule un pied; Plie légèrement les deux genoux; Pousse sur le pied avant pour revenir; Change de côté selon la consigne.|Inspire en descendant, souffle en remontant.|Ne perds pas l’appui du talon avant.|Une fente et son retour = une répétition.
reverse_lunges|Debout, pieds sous les hanches.|Fais un pas en arrière; Fléchis les deux genoux sans toucher nécessairement le sol; Reviens en poussant sur le pied avant; Change de côté selon la consigne.|Inspire en descendant, souffle en remontant.|Ne laisse pas le genou avant s’affaisser vers l’intérieur.|Une fente et son retour = une répétition.
calf_raises|Debout près d’un mur ou d’une chaise stable.|Soulève les talons sans décoller les orteils; Marque une brève pause; Repose lentement les talons.|Souffle en montant.|Ne rebondis pas et ne bascule pas les chevilles.
bridge|Allongé sur le dos, genoux pliés, pieds à plat, bras au sol.|Pousse dans les pieds pour soulever le bassin; Arrête-toi quand les cuisses et le tronc s’alignent; Redescends lentement.|Souffle à la montée, inspire au retour.|Ne monte pas en cambrant le dos.
single_leg_bridge_alternate|Allongé sur le dos, genoux pliés, un pied au sol et l’autre légèrement décollé.|Pousse dans le pied d’appui pour monter le bassin; Redescends puis change de jambe en reposant les deux pieds.|Souffle en montant.|Ne laisse pas un côté du bassin tomber.|Une montée et descente sur une jambe = une répétition.
superman|Allongé sur le ventre sur un tapis, regard vers le sol, bras devant toi.|Allonge les bras et les jambes puis décolle-les légèrement si confortable; Repose lentement.|Souffle en soulevant.|Ne force pas la cambrure ni ne relève la tête.
wall_pushups|Face à un mur, mains à hauteur des épaules, pieds un peu en arrière.|Plie les coudes pour rapprocher le buste du mur; Pousse les mains pour revenir, corps aligné.|Inspire en approchant, souffle en poussant.|Ne laisse pas le bassin partir vers l’avant.
incline_pushups|Mains sur un support solide qui ne glisse pas, pieds en arrière.|Fléchis les coudes et rapproche la poitrine du support; Pousse pour revenir en gardant tête, bassin et pieds alignés.|Inspire en descendant, souffle en poussant.|Ne choisis pas un meuble instable.
pushups|Au sol, mains légèrement plus écartées que les épaules, corps en ligne sur les pointes des pieds ou les genoux.|Plie les coudes pour descendre la poitrine à une hauteur confortable; Pousse dans les mains pour remonter.|Inspire en descendant, souffle en poussant.|Ne laisse pas le bassin s’affaisser et ne bloque pas la nuque.
biceps_curl_1kg|Debout, haltères le long du corps, paumes vers l’avant, coudes près des côtes.|Plie les coudes pour rapprocher les haltères des épaules; Redescends en contrôlant.|Souffle en levant.|Ne balance pas le buste et ne déplace pas les coudes.
hammer_curl_1kg|Debout, haltères le long du corps, paumes face à face comme pour tenir des marteaux.|Plie les coudes pour monter les haltères; Redescends lentement.|Souffle en montant.|Ne casse pas les poignets ni ne balance le corps.
lateral_raises_1kg|Debout, haltères le long des cuisses, coudes légèrement pliés.|Lève doucement les bras sur les côtés à hauteur confortable, au plus vers les épaules; Redescends.|Souffle en montant.|Ne hausse pas les épaules ni ne donne d’élan.
front_raises_1kg|Debout, haltères devant les cuisses, genoux souples.|Lève les bras devant toi jusqu’à une hauteur confortable; Redescends lentement.|Souffle en montant.|Ne cambre pas le dos et ne dépasse pas une amplitude contrôlée.
triceps_kickback_1kg|Debout, genoux souples, buste légèrement incliné, bras près du corps et coudes pliés.|Déplie les coudes vers l’arrière sans déplacer le haut des bras; Replie lentement.|Souffle en tendant.|Ne relève pas les épaules et ne balance pas la charge.
shoulder_press_1kg|Debout ou assis stable, haltères près des épaules, poignets droits.|Pousse les haltères vers le plafond dans une amplitude confortable; Ramène-les près des épaules.|Souffle en poussant.|Ne cambre pas le bas du dos et ne cogne pas les haltères.
wall_triceps_extension|Face à un mur, mains à hauteur des épaules un peu rapprochées, pieds en arrière.|Plie les coudes en les gardant orientés vers le bas pour approcher le front du mur; Tends les bras pour revenir.|Souffle en repoussant.|Ne laisse pas tomber la tête ou le bassin.
incline_shoulder_taps|Mains sur un support solide, pieds écartés derrière, corps aligné.|Décolle une main pour toucher l’épaule opposée; Repose la main; Alterne.|Souffle au toucher.|Ne laisse pas tourner le bassin.|Un toucher = une répétition, sauf indication par côté.
core|Sur un tapis, avant-bras ou mains sous les épaules, pieds derrière.|Décolle le bassin pour aligner tête, tronc et jambes; Maintiens cette ligne; Repose les genoux pour arrêter.|Respire régulièrement.|Ne creuse pas le dos et ne bloque pas la respiration.
knee_plank|Avant-bras et genoux au sol, coudes sous les épaules.|Avance légèrement le bassin et aligne épaules, bassin et genoux; Maintiens; Relâche doucement.|Respire sans retenir l’air.|Ne laisse pas tomber le ventre.
bird_dog|À quatre pattes, mains sous les épaules, genoux sous les hanches.|Allonge le bras droit devant toi et la jambe gauche derrière; Ramène-les; Inverse les côtés.|Souffle en allongeant.|Ne tourne pas le bassin ni ne lève la jambe trop haut.|Un allongement avec retour = une répétition.
side_plank_knees|Sur le côté, genoux fléchis, avant-bras au sol et coude sous l’épaule.|Soulève le bassin pour aligner épaules, bassin et genoux; Tiens; Repose puis change de côté.|Respire régulièrement.|Ne t’affaisse pas sur l’épaule.
side_plank|Sur le côté, jambes allongées, coude sous l’épaule et pieds superposés ou décalés.|Soulève le bassin pour aligner tête, tronc et jambes; Tiens; Repose puis change de côté.|Respire librement.|Ne tourne pas la poitrine vers le sol et ne hausse pas l’épaule.
dead_bug|Sur le dos, bras vers le plafond, genoux fléchis au-dessus des hanches.|Allonge une jambe devant toi et le bras opposé derrière la tête sans perdre le contrôle du dos; Reviens puis inverse.|Souffle en allongeant.|Ne laisse pas le bas du dos se creuser.|Un mouvement opposé complet = une répétition.
dead_bug_simplified|Sur le dos, genoux pliés, pieds à plat, bras vers le plafond ou au sol.|Soulève un pied puis ramène-le doucement au tapis; Fais de même de l’autre côté en gardant le bassin stable.|Souffle en soulevant.|Ne creuse pas le dos.|Un lever et retour de pied = une répétition.
pelvic_tilt|Sur le dos, genoux pliés, pieds à plat.|Bascule très légèrement le bassin pour rapprocher le bas du dos du tapis; Relâche pour revenir au neutre.|Souffle pendant la bascule.|Ne soulève pas les fesses et ne force pas la cambrure.
pelvic_lift_floor|Sur le dos, genoux pliés, pieds à plat et bras au sol.|Bascule légèrement le bassin; Décolle progressivement le bassin dans une amplitude confortable; Repose lentement.|Souffle en montant.|Ne pousse pas sur la nuque et ne cambre pas en haut.
crunch_controlled|Sur le dos, genoux pliés, pieds au sol, mains sur les cuisses ou derrière la tête sans tirer.|Rapproche doucement les côtes du bassin en décollant les épaules; Redescends lentement.|Souffle en montant.|Ne tire pas la tête et ne cherche pas à t’asseoir.
hollow_hold_simplified|Sur le dos, genoux pliés, bras le long du corps.|Engage doucement les abdominaux; Décolle légèrement les épaules et les pieds seulement si le dos reste stable; Tiens puis repose.|Respire sans retenir l’air.|Ne laisse pas le bas du dos se creuser. Réduis le levier si nécessaire.
the_hundred|Sur le dos, genoux pliés et jambes placées selon la variante de séance, bras le long du corps.|Si confortable, décolle tête et épaules; Fais cinq petits battements des bras en inspirant, puis cinq en soufflant.|Inspire sur cinq battements, expire sur cinq.|Ne tends pas les jambes trop bas et repose la tête si la nuque est inconfortable.|Une inspiration et une expiration = un cycle respiratoire.
swimming|Sur le ventre, bras allongés devant toi, regard au sol.|Décolle légèrement un bras et la jambe opposée; Repose-les puis inverse comme pour nager.|Respire régulièrement.|Ne lève pas haut les membres et ne cambre pas.
toe_taps|Sur le dos, hanches et genoux pliés à environ 90°, bras au sol.|Abaisse un pied pour effleurer le tapis en gardant le genou plié; Ramène-le puis change de pied.|Souffle en abaissant le pied.|Ne creuse pas le bas du dos.|Un toucher du pied et retour = une répétition.
side_leg_lift|Allongé sur le côté, jambe du dessous éventuellement pliée, tête soutenue.|Lève la jambe du dessus de quelques centimètres sans tourner le bassin; Redescends lentement; Change de côté selon la consigne.|Souffle en levant.|Ne tourne pas les orteils vers le plafond.|Une montée et descente = une répétition.
roll_up_simplified|Sur le dos, genoux pliés, pieds à plat ou bras vers les cuisses.|Décolle la tête et les épaules puis enroule le buste seulement jusqu’à une hauteur maîtrisée; Redescends lentement.|Souffle en montant.|Ne donne pas d’élan et ne tire pas sur la nuque.
bicycle_crunch|Sur le dos, genoux relevés et mains soutenant légèrement la tête.|Rapproche une épaule du genou opposé en allongeant l’autre jambe; Reviens et inverse.|Souffle à chaque rapprochement.|Ne tire pas les coudes vers les genoux en forçant la nuque.|Un côté = une répétition.
plank_shoulder_taps|En planche sur les mains, pieds assez écartés pour être stable.|Touche l’épaule opposée avec une main; Repose-la puis change de main.|Souffle au toucher.|Ne fais pas pivoter les hanches.|Un toucher = une répétition.
dynamic_plank|En planche sur les avant-bras, pieds ou genoux en appui.|Pose une main puis l’autre pour monter en planche haute; Redescends sur un avant-bras puis l’autre; Alterne le bras qui commence.|Respire régulièrement.|Ne balance pas le bassin.|Une montée complète et descente = une répétition.
single_leg_stretch|Sur le dos, genoux vers la poitrine, tête au sol ou légèrement relevée si confortable.|Rapproche doucement un genou en allongeant l’autre jambe; Inverse les jambes lentement.|Souffle en allongeant la jambe.|Ne tire pas le genou et ne creuse pas le dos.|Un changement de jambe = une répétition.
double_leg_stretch|Sur le dos, genoux repliés, mains près des tibias.|Éloigne ensemble les bras et les jambes à une hauteur qui garde le dos stable; Ramène les bras et les genoux.|Inspire en allongeant, souffle en revenant.|Ne descends pas les jambes trop près du sol.
roll_up_full|Sur le dos, jambes allongées, bras vers le plafond ou au-dessus de la tête.|Enroule doucement la tête puis le buste pour venir t’asseoir; Redescends progressivement.|Souffle en enroulant, inspire au retour.|Ne lance pas les bras et ne force pas si tu ne peux pas décoller sans élan.
criss_cross|Sur le dos, genoux au-dessus des hanches et mains derrière la tête.|Rapproche une épaule du genou opposé en étendant l’autre jambe; Tourne de l’autre côté.|Souffle à chaque rotation.|Ne tire pas sur la tête, la rotation vient du haut du buste.|Un côté = une répétition.
scissors|Sur le dos, jambes vers le plafond, genoux souples.|Abaisse une jambe jusqu’à une hauteur contrôlée pendant que l’autre reste haute; Inverse lentement.|Respire régulièrement.|Ne force pas les jambes tendues ni ne creuse le dos.|Un échange de position = une répétition.
double_straight_leg_lower_lift|Sur le dos, jambes relevées vers le plafond, genoux souples si nécessaire.|Abaisse les deux jambes ensemble aussi loin que le bassin reste stable; Remonte sans élan.|Inspire en abaissant, souffle en remontant.|Ne cherche pas à atteindre le sol si le dos se creuse.
leg_pull_front|En planche sur les mains, pieds derrière et bassin stable.|Soulève légèrement une jambe tendue; Repose le pied puis alterne.|Souffle en levant.|Ne tourne pas le bassin et ne cambre pas.|Un lever et retour = une répétition.
teaser_i|Sur le dos, jambes placées selon la variante, bras vers l’avant.|Enroule le buste et relève les jambes pour trouver un équilibre assis contrôlé; Redescends lentement.|Souffle en montant.|Ne donne pas d’élan et utilise une variante plus facile si besoin.
pilates|Sur un tapis, prévois une routine Pilates connue et adaptée à ton niveau.|Suis la routine choisie avec des mouvements lents et précis; Arrête-toi pour te repositionner si le contrôle se perd.|Respire sans bloquer.|Ce libellé désigne une activité libre, pas un mouvement unique : ne remplace pas une routine détaillée par un exercice improvisé.
cat_cow|À quatre pattes, mains sous les épaules et genoux sous les hanches.|Laisse le ventre descendre légèrement et ouvre la poitrine; Puis arrondis doucement le dos en rentrant le menton; Alterne.|Inspire en ouvrant, souffle en arrondissant.|Ne force pas la nuque ni les extrêmes de la courbure.
hip_circles|Debout, pieds écartés, mains sur le bassin.|Dessine doucement un cercle avec le bassin; Inverse le sens.|Respire librement.|Ne fais pas de grands mouvements forcés du dos.
thoracic_rotation|Debout, pieds stables, bras devant la poitrine ou le long du corps.|Tourne doucement le haut du buste à droite; Reviens au centre; Tourne à gauche.|Souffle pendant la rotation.|Ne force pas les lombaires et garde les hanches stables.
abdominal_breathing|Allongé genoux pliés ou assis confortablement, une main sur le ventre.|Inspire doucement en laissant le ventre se soulever; Expire en le laissant redescendre.|Respire à une amplitude naturelle.|Ne force pas les grandes inspirations et arrête si tu as des vertiges.
slow_breathing|Assis ou debout, épaules relâchées.|Inspire tranquillement par le nez si confortable; Souffle doucement sans forcer; Recommence.|Adopte un rythme facile.|Ne retiens pas l’air et ne force pas une expiration trop longue.
slow_breathing_extended|Assis ou allongé confortablement, mâchoire relâchée.|Inspire naturellement; Laisse l’expiration devenir un peu plus longue seulement si agréable; Reprends une respiration normale en cas d’inconfort.|Respire doucement.|Ne cherche pas à tenir des comptes ou à bloquer l’air.
thigh_calf_stretch|Debout près d’un mur ou d’une chaise stable.|Pour la cuisse, plie un genou et rapproche doucement le talon de la fesse avec la main si accessible; Pour le mollet, place un pied en arrière, talon au sol, et penche-toi doucement vers le mur; Change de côté.|Respire régulièrement.|Ne tire pas fortement sur le pied, ne rebondis pas.
hip_quad_stretch|Debout près d’un appui, un pied devant l’autre en petite fente.|Fléchis légèrement la jambe avant et avance doucement le bassin jusqu’à une tension à l’avant de la hanche arrière; Reviens et change de côté.|Respire doucement.|Ne cambre pas le dos et ne cherche pas une tension douloureuse.
gentle_back_stretch|Assis sur une chaise stable ou à genoux sur un tapis si confortable.|Allonge doucement les bras vers l’avant et laisse le haut du dos s’arrondir légèrement; Reviens sans à-coup.|Respire lentement.|Ne force pas le dos ni la nuque.
shoulder_arm_stretch|Debout ou assis, épaules basses.|Passe un bras devant la poitrine; Soutiens-le de l’autre bras au-dessus du coude; Relâche puis inverse.|Respire librement.|N’appuie pas directement sur l’articulation et ne hausse pas l’épaule.
advanced_standard_warmup|Debout, espace dégagé.|Suis les mouvements et durées de la routine de référence ci-dessous; Augmente l’allure progressivement.|Respire librement.|Ne force pas l’intensité dès le début.
advanced_standard_cooldown|Debout, près d’un appui stable si nécessaire.|Suis la marche lente et les étirements de la routine de référence ci-dessous; Relâche progressivement.|Respire lentement.|Ne fais pas de rebonds et ne force pas une tension douloureuse.
goblet_squat|Debout, kettlebell tenue des deux mains près de la poitrine, pieds écartés.|Recule légèrement les fesses et plie les genoux; Remonte en poussant dans les pieds.|Inspire en descendant, souffle en montant.|Ne laisse pas la charge s’éloigner du corps ni les genoux rentrer.
bench_press|Allongé sur un banc stable, pieds au sol, charge au-dessus de la poitrine. Si barre, utilise des sécurités adaptées ou un partenaire.|Descends lentement la charge vers la poitrine sans rebond; Pousse vers le haut en gardant les poignets alignés.|Inspire en descendant, souffle en poussant.|Ne force pas l’ouverture des coudes et ne soulève pas les fesses.
resistance_band_row|Face à un élastique solidement ancré, pieds stables, mains devant toi.|Tire les coudes vers l’arrière en rapprochant les mains du buste; Ramène-les lentement.|Souffle en tirant.|Ne relâche pas brusquement l’élastique et ne hausse pas les épaules.
kettlebell_swing|Debout, pieds écartés, kettlebell devant toi, espace libre.|Recule les hanches et saisis la poignée des deux mains; Amène la charge entre les jambes avec dos neutre; Redresse vivement les hanches pour laisser la charge monter devant toi sans tirer avec les bras; Laisse-la redescendre en reculant les hanches.|Souffle lors du redressement.|Mouvement technique : apprends d’abord la charnière sans charge ; ne monte pas la charge au-dessus des épaules et ne cambre pas.
kettlebell_military_press|Debout, une kettlebell tenue près de l’épaule, poignet droit et coude sous la charge.|Pousse au-dessus de la tête dans une amplitude confortable; Ramène près de l’épaule; Change de bras selon la consigne.|Souffle en poussant.|Ne penche pas le buste en arrière ni sur le côté.|Une poussée et retour = une répétition ; respecte les côtés prescrits.
kettlebell_deadlift|Debout, kettlebell au sol entre les pieds.|Recule les hanches et plie légèrement les genoux; Saisis la poignée avec dos neutre; Redresse-toi en poussant dans les pieds; Repose la charge en reculant les hanches.|Souffle en te redressant.|Ne soulève pas en arrondissant le dos et ne tire pas avec les bras.
turkish_get_up|Sur le dos, espace dégagé, genou droit plié, jambe gauche au sol en diagonale, bras droit vertical et bras gauche au sol. Apprends d’abord sans charge.|Roule vers le coude gauche; Prends appui sur la main gauche, soulève les hanches et passe la jambe gauche dessous pour poser le genou; Redresse le buste en demi-fente puis lève-toi; Inverse prudemment toutes les étapes.|Respire à chaque transition, sans bloquer.|Mouvement complexe : apprentissage encadré recommandé. Garde le regard sur la charge pendant les transitions au sol et arrête si tu ne peux pas stabiliser le bras.|Un lever puis retour allongé = une répétition, de chaque côté selon la séance.
heavy_bag_rounds|Face à un sac solidement installé, avec protections adaptées aux mains et poignets.|Prends une garde stable; Frappe légèrement par coups simples en revenant en garde; Déplace-toi sur de petits pas.|Souffle à chaque frappe.|Ne frappe pas à pleine force ni avec le poignet plié.
walking_lunges|Debout, espace dégagé devant toi.|Fais un pas vers l’avant et fléchis les deux genoux; Remonte en poussant sur le pied avant; Avance avec l’autre pied.|Inspire en descendant, souffle en remontant.|Ne laisse pas le genou avant dévier vers l’intérieur.|Chaque fente = une répétition.
assisted_pullups|À une barre de traction correctement fixée, avec une assistance conçue pour la traction.|Saisis la barre et stabilise-toi; Tire les coudes vers le bas pour rapprocher le haut du corps de la barre; Redescends sous contrôle.|Souffle en montant.|Ne te balance pas et ne saute pas pour saisir la barre.
pullups_clean_max|À une barre fixe, mains en prise confortable, pieds dégagés.|Tire les coudes vers le bas et monte sans élan; Redescends en contrôlant; Arrête quand la technique se dégrade.|Souffle en montant.|Ne poursuis pas si ta prise ou tes épaules ne sont plus stables.
face_pull|Face à un élastique correctement ancré vers la hauteur du visage, pieds stables.|Tire les mains vers les côtés du visage, coudes ouverts à hauteur confortable; Reviens lentement.|Souffle en tirant.|Vérifie l’ancrage, ne tire pas par à-coups ni ne cambre.
bike_acceleration|Sur un vélo adapté, trajet sûr ou vélo d’intérieur.|Pédale d’abord à une allure confortable; Accélère progressivement selon la séance; Reviens à ton rythme habituel.|Respire régulièrement.|Ne fais pas d’accélération sur un trajet dangereux ou avec résistance incontrôlable.
supported_row_water_bottle|Une main sur un support stable, pieds bien posés, dos neutre, bouteille dans l’autre main pendante.|Tire le coude vers la hanche; Redescends doucement; Change de bras.|Souffle en tirant.|Ne tourne pas le buste.|Répartis le total entre les deux bras, sauf consigne explicite différente.
`;
  for (const line of rows.trim().split("\n")) {
    const [id, position, movement, breath, avoid, count] = line.split("|");
    guides[id] = { position, steps: movement.split("; "), breath, avoid, count };
  }
  // Les trois familles récentes possèdent déjà respiration et précautions détaillées.
  // On préserve ces indications et on découpe les actions en étapes explicites.
  const newer = `
dragon_knee_clap|Debout, pieds sous les hanches, bras libres.|Monte un genou; Rapproche les mains sous la cuisse sans tirer; Repose et alterne.|Un clap avec retour = une répétition.
dragon_side_crunch|Debout, pieds stables, un bras plié près du buste.|Monte légèrement le genou du même côté; Rapproche les côtes de la hanche sans tirer sur la tête; Reviens et change de côté.|Un rapprochement et retour = une répétition.
dragon_cross_hinge|Debout, pieds écartés, genoux souples.|Recule les hanches et dirige une main vers la cuisse opposée; Redresse-toi; Change de côté.|Un mouvement et retour = une répétition.
dragon_diagonal_chop|Debout, mains jointes devant une épaule.|Descends les mains en diagonale vers l’autre hanche en laissant le talon arrière pivoter; Reviens; Change de côté selon la consigne.|Un trajet aller-retour = une répétition.
dragon_knee_pull|Debout, bras devant la poitrine.|Monte un genou bas en ramenant les deux coudes vers les côtes; Repose et tends de nouveau les bras; Alterne.|Un tirage et retour = une répétition.
dragon_double_knee|Debout, pieds stables, appui à portée.|Monte un genou; Effleure le sol avec le pied puis remonte ce même genou; Repose et change de jambe.|Les deux montées du même genou forment un enchaînement ; suis le comptage prévu par la séance.
dragon_cross_boxing|Debout, un pied légèrement devant l’autre, poings en garde.|Avance un poing vers une cible imaginaire au niveau de la poitrine en pivotant légèrement le pied arrière; Ramène le poing en garde; Alterne.|Une frappe et son retour = une répétition.
dragon_wall_climber|Mains contre un mur stable, pieds un peu en arrière.|Monte doucement un genou; Repose le pied sans modifier l’inclinaison du tronc; Alterne.|Une montée et retour = une répétition.
dragon_mermaid|Debout sur deux pieds, bras relâchés.|Allonge un bras en diagonale au-dessus de toi; Incline légèrement le buste du côté opposé; Reviens et change.
dragon_standing_abduction|Debout, une main sur un mur stable.|Écarte légèrement une jambe sur le côté, orteils vers l’avant; Ramène-la; Change de côté selon la consigne.|Une montée et descente = une répétition.
dragon_pallof_press|De côté par rapport à un élastique bien ancré à hauteur de poitrine, mains contre le sternum.|Tends les bras devant toi sans laisser l’élastique tourner le buste; Ramène les mains; Change de côté selon la consigne.|Une poussée et retour = une répétition.
dragon_suitcase_carry|Debout avec une charge légère le long d’une cuisse, trajet dégagé.|Marche lentement sans te pencher; Arrête-toi pour changer de main.
dragon_band_chop|De côté par rapport à un élastique bien fixé à hauteur d’épaule, tenu des deux mains.|Tire en diagonale vers la hanche opposée; Ramène lentement les mains; Change de côté selon la consigne.|Un tirage et retour = une répétition.
dragon_standard_bearer|Debout, un haltère léger près de l’épaule, poignet droit et coude sous la charge.|Marche lentement, tronc stable; Arrête-toi pour changer de côté.
dragon_cross_thigh_press|Debout, pointe d’un pied légèrement en avant au sol, main opposée sur la cuisse.|Presse légèrement la main et la cuisse l’une contre l’autre sans déplacer le buste; Relâche; Change de côté.
dragon_wall_plank|Avant-bras sur un mur, coudes sous les épaules, pieds un peu en arrière.|Aligne tête, bassin et chevilles; Maintiens sans cambrer; Avance les pieds pour sortir de la position.
dragon_wall_side_plank|De profil contre le mur, avant-bras proche posé, pieds légèrement éloignés.|Aligne les épaules et le bassin; Tiens; Reviens debout puis change de côté.
dragon_anti_rotation_step|De côté à un élastique ancré au niveau du sternum, mains contre la poitrine.|Fais un petit pas en t’éloignant de l’ancrage; Reviens sans tourner le buste; Change de côté selon la consigne.|Un pas et retour = une répétition.
dragon_wall_open_book|De profil près d’un mur, avant-bras proche à hauteur de poitrine.|Ouvre le bras libre en tournant légèrement le haut du buste; Reviens; Change de côté.
dragon_single_leg_hinge|Debout près d’un support fixe, genou d’appui souple.|Recule une jambe pendant que le buste penche doucement; Garde les hanches face au sol; Redresse-toi et change selon la consigne.|Un mouvement et retour = une répétition.
dragon_split_band_row|Face à un élastique ancré à hauteur du sternum, pieds décalés.|Tire les coudes en arrière; Ramène les mains sans déplacer le buste.|Un tirage et retour = une répétition.
dragon_diagonal_wall_press|Face au mur, une paume légèrement vers le côté opposé à hauteur de poitrine.|Pousse doucement sans tourner le bassin; Relâche la pression; Change de côté.
dragon_split_arm_reach|Debout, un pied devant l’autre, hanches face à l’avant.|Allonge un bras devant la poitrine; Ramène-le; Alterne.|Un allongement et retour = une répétition.
forge_goblet_squat|Debout, pieds sous les épaules, haltère vertical contre la poitrine.|Recule les fesses et plie les genoux dans l’axe des pieds; Reviens debout en poussant le sol.
forge_dumbbell_bench_press|Allongé sur un banc stable, pieds au sol, haltères près de la poitrine.|Pousse les haltères vers le plafond sans les cogner; Redescends lentement avec poignets droits.
forge_one_arm_row|Une main et un genou sur un banc stable, pied opposé au sol, bras chargé pendant.|Tire le coude vers la hanche; Redescends lentement; Change de bras.|Un tirage et retour = une répétition ; respecte la prescription par bras.
forge_romanian_deadlift|Debout, haltères devant les cuisses, pieds sous les hanches et genoux légèrement pliés.|Recule les hanches en penchant le buste, charges près des jambes; Arrête-toi avant de perdre la position du dos; Redresse-toi.
forge_farmer_carry|Debout, un haltère dans chaque main, bras le long du corps, trajet libre.|Marche à petits pas réguliers en gardant le buste vertical; Arrête-toi et pose les charges avec contrôle.
forge_seated_shoulder_press|Assis sur un banc stable, pieds au sol, haltères près des épaules.|Pousse les haltères vers le plafond à hauteur confortable; Ramène-les lentement.
forge_assisted_pullup|À une station de traction fixée, mains à la barre et pieds sur une assistance conçue pour la traction.|Tire les coudes vers le bas pour monter le buste; Redescends lentement sous contrôle.
forge_reverse_lunge|Debout, pieds sous le bassin, mains libres ou haltères le long du corps.|Recule un pied et fléchis les deux genoux; Remonte en poussant sur le pied avant; Change de côté selon la consigne.|Une fente et retour = une répétition.
phenix_treadmill_walk|Sur un tapis stable, commandes accessibles et clip d’arrêt fixé si disponible.|Commence par marcher à plat; Adopte une vitesse confortable où tu peux parler; Ralentis avant d’arrêter le tapis.
phenix_bulgarian_squat|Un pied devant, l’autre posé sur un banc bas et stable, haltères dans les mains selon la variante.|Plie la jambe avant pour descendre verticalement dans une amplitude confortable; Remonte en poussant dans le sol; Change de jambe.|Un mouvement complet = une répétition. Si la séance affiche un total à répartir, partage-le entre les côtés.
phenix_hip_thrust|Haut du dos contre un banc stable calé, pieds à plat, charge protégée sur le bassin.|Pousse avec les pieds et monte les hanches jusqu’à aligner tronc et cuisses; Redescends lentement.
phenix_incline_press|Allongé sur un banc incliné verrouillé, pieds stables, un haltère dans chaque main près de la poitrine.|Pousse les haltères au-dessus de la poitrine; Redescends sous contrôle sans forcer l’ouverture des coudes.
phenix_hanging_knee_raise|Suspendu à une barre fixée et adaptée au poids, épaules actives.|Monte les genoux pliés vers la taille sans élan; Redescends lentement.
phenix_renegade_row|En planche haute, pieds écartés, mains sur des haltères hexagonaux antidérapants.|Tire une charge vers les côtes; Repose-la au sol; Change de bras sans tourner le bassin.|Un tirage et retour = une répétition. Si la séance affiche un total à répartir, partage-le entre les côtés.
phenix_single_leg_rdl|Debout sur une jambe légèrement fléchie, appui stable accessible.|Recule les hanches et étends l’autre jambe derrière; Reviens debout sans tourner le bassin; Change de côté selon la consigne.|Un aller-retour = une répétition.
phenix_pullup|À une barre de traction correctement fixée, mains en prise confortable.|Tire sans élan pour monter le buste; Redescends lentement; Arrête avant de perdre le contrôle.
`;
  function section(exercise, label, next) {
    const source = exercise.description || "";
    const start = source.indexOf(label);
    if (start < 0) return "";
    const rest = source.slice(start + label.length).trim();
    const offsets = next.map(marker => rest.indexOf(marker)).filter(i => i >= 0);
    return rest.slice(0, offsets.length ? Math.min(...offsets) : rest.length).trim();
  }
  for (const line of newer.trim().split("\n")) {
    const [id, position, movement, count] = line.split("|");
    const exercise = window.FitnessRpgData.getExerciseById(id);
    if (!exercise) continue;
    guides[id] = {
      position, steps: movement.split("; "), count,
      breath: section(exercise, "Respiration :", ["Muscles :", "À éviter :", "Matériel :"]) || (id === "forge_farmer_carry" ? "Respire normalement pendant toute la marche." : ""),
      avoid: section(exercise, "À éviter :", ["Matériel :"])
    };
  }
  const referenceIds = new Set(["ballet_eight_count_phrase", "advanced_standard_warmup", "advanced_standard_cooldown", "the_hundred"]);
  const plainNames = {
    step_touch: "Pas de côté avec rapprochement des pieds",
    mountain_climber_slow: "Montées de genoux alternées en appui sur les mains",
    no_jump_jacks: "Pas écartés avec levée des bras, sans saut",
    biceps_curl_1kg: "Flexion des coudes avec haltères",
    hammer_curl_1kg: "Flexion des coudes, paumes face à face",
    triceps_kickback_1kg: "Extension des coudes vers l’arrière",
    bird_dog: "Bras et jambe opposés à quatre pattes",
    dead_bug: "Bras et jambe opposés, allongé sur le dos",
    dead_bug_simplified: "Montées de genoux alternées sur le dos",
    hollow_hold_simplified: "Maintien abdominal sur le dos",
    the_hundred: "Battements des bras avec respiration rythmée",
    swimming: "Nage alternée au sol",
    toe_taps: "Touchers alternés du tapis avec la pointe du pied",
    side_leg_lift: "Élévation latérale de la jambe allongé sur le côté",
    roll_up_simplified: "Enroulement partiel du buste",
    roll_up_full: "Enroulement du buste jusqu’à la position assise",
    single_leg_stretch: "Allongement alterné d’une jambe",
    double_leg_stretch: "Allongement simultané des bras et des jambes",
    criss_cross: "Rotation du buste vers le genou opposé",
    scissors: "Ciseaux de jambes sur le dos",
    double_straight_leg_lower_lift: "Descente et remontée des deux jambes tendues",
    leg_pull_front: "Planche avec élévation alternée de jambe",
    teaser_i: "Équilibre assis avec jambes levées",
    goblet_squat: "Squat avec charge tenue contre la poitrine",
    kettlebell_swing: "Balancement de charge propulsé par les hanches",
    turkish_get_up: "Relevé depuis le sol avec un bras vertical",
    face_pull: "Tirage d’élastique vers le visage",
    dragon_pallof_press: "Poussée d’élastique contre la rotation du tronc",
    phenix_hip_thrust: "Élévation du bassin avec le dos sur le banc",
    phenix_renegade_row: "Tirage alterné d’haltères en planche"
  };
  function getGuide(exercise, prescribedUnit = exercise?.unit) {
    if (!exercise || !Object.prototype.hasOwnProperty.call(guides, exercise.id)) return null;
    const guide = guides[exercise.id];
    const timed = ["sec", "s", "secondes", "min", "minutes"].includes(prescribedUnit);
    return {
      ...guide,
      plainName: plainNames[exercise.id] || "",
      count: (!timed && guide.count) || (timed
        ? "Suis la durée indiquée et répartis-la entre les côtés si le mouvement se fait des deux côtés, sauf indication différente."
        : "Un mouvement complet avec retour à la position de départ = une répétition, sauf indication différente."),
      reference: referenceIds.has(exercise.id) ? exercise.description : ""
    };
  }
  window.FitnessRpgExerciseGuide = { getGuide };
})();
