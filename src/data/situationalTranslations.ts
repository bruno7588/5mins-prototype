import type { SituationalQuestion } from '@/pages/your-courses/components/SituationalTestDrawer/SituationalTestDrawer'
import type { FeedAssessment } from './courseFeed'

/* Demo translations (DES-383) for the first situational test ("A guest reports an
   allergic reaction"). Each entry is [question, option 1-4, explanation]; the correct
   option keeps its position. The other tests still show the language lead line. */
type Row = [string, string, string, string, string, string]

const T: Record<string, Record<string, Row>> = {
  'cf-st-1': {
    fr: [
      "Le client dit que ses lèvres picotent. Que faites-vous en premier ?",
      "Demander à la cuisine de vérifier le bon avant toute autre chose",
      "Rester avec le client, l'interroger sur ses symptômes et lui demander s'il a un traitement sur lui",
      "Proposer de remplacer l'entrée par un plat sans fruits à coque",
      "Trouver le serveur qui a pris la commande",
      "Le client passe en premier. Les symptômes peuvent s'aggraver en quelques minutes : restez avec lui et voyez de quelle aide il a besoin.",
    ],
    de: [
      'Der Gast sagt, dass seine Lippen kribbeln. Was tun Sie zuerst?',
      'Die Küche bitten, zuerst den Bon zu prüfen',
      'Beim Gast bleiben, nach den Symptomen fragen und ob er Medikamente dabeihat',
      'Anbieten, die Vorspeise durch ein nussfreies Gericht zu ersetzen',
      'Die Servicekraft suchen, die die Bestellung aufgenommen hat',
      'Der Gast hat Vorrang. Die Symptome können sich in Minuten verschlimmern. Bleiben Sie bei ihm und klären Sie, welche Hilfe er braucht.',
    ],
    hi: [
      'मेहमान कहता है कि उसके होंठों में झनझनाहट हो रही है। आप सबसे पहले क्या करेंगे?',
      'कुछ और करने से पहले किचन से टिकट जाँचने को कहें',
      'मेहमान के साथ रहें, उसके लक्षणों के बारे में पूछें और पूछें कि क्या उसके पास दवा है',
      'स्टार्टर की जगह बिना मेवे वाला व्यंजन देने की पेशकश करें',
      'उस सर्वर को ढूँढें जिसने ऑर्डर लिया था',
      'मेहमान सबसे पहले है। लक्षण कुछ ही मिनटों में बिगड़ सकते हैं, इसलिए उसके साथ रहें और पता करें कि उसे किस मदद की ज़रूरत है।',
    ],
    it: [
      "L'ospite dice che sente formicolare le labbra. Che cosa fai per prima cosa?",
      'Chiedere alla cucina di controllare la comanda prima di fare altro',
      "Restare con l'ospite, chiedere dei sintomi e se ha con sé dei farmaci",
      "Offrire di sostituire l'antipasto con un piatto senza frutta a guscio",
      "Cercare il cameriere che ha preso l'ordine",
      "L'ospite viene prima di tutto. I sintomi possono peggiorare in pochi minuti: resta con lui e scopri di che aiuto ha bisogno.",
    ],
    pl: [
      'Gość mówi, że mrowią go usta. Co robisz najpierw?',
      'Prosisz kuchnię, aby najpierw sprawdziła bonczek',
      'Zostajesz z gościem, pytasz o objawy i o to, czy ma przy sobie leki',
      'Proponujesz zamianę przystawki na danie bez orzechów',
      'Szukasz kelnera, który przyjął zamówienie',
      'Gość jest najważniejszy. Objawy mogą się nasilić w ciągu kilku minut, więc zostań z nim i ustal, jakiej pomocy potrzebuje.',
    ],
    pt: [
      'O cliente diz que sente formigueiro nos lábios. O que faz primeiro?',
      'Pedir à cozinha que verifique o talão antes de fazer outra coisa',
      'Ficar com o cliente, perguntar pelos sintomas e se tem medicação consigo',
      'Oferecer-se para trocar a entrada por um prato sem frutos de casca rija',
      'Procurar o empregado de mesa que registou o pedido',
      'O cliente vem primeiro. Os sintomas podem piorar em minutos, por isso fique com ele e perceba de que ajuda precisa.',
    ],
    ro: [
      'Clientul spune că îl furnică buzele. Ce faceți mai întâi?',
      'Rugați bucătăria să verifice bonul înainte de orice altceva',
      'Rămâneți cu clientul, întrebați-l despre simptome și dacă are medicamente la el',
      'Oferiți-vă să înlocuiți aperitivul cu un preparat fără nuci',
      'Căutați ospătarul care a luat comanda',
      'Clientul este pe primul loc. Simptomele se pot agrava în câteva minute, așa că rămâneți cu el și aflați de ce ajutor are nevoie.',
    ],
    es: [
      'El cliente dice que le hormiguean los labios. ¿Qué hace primero?',
      'Pedir a cocina que revise la comanda antes de hacer nada más',
      'Quedarse con el cliente, preguntarle por los síntomas y si lleva medicación',
      'Ofrecer cambiar el entrante por un plato sin frutos secos',
      'Buscar al camarero que tomó el pedido',
      'El cliente es lo primero. Los síntomas pueden empeorar en minutos, así que quédese con él y averigüe qué ayuda necesita.',
    ],
  },
  'cf-st-2': {
    fr: [
      'Le client commence à avoir du mal à respirer. Quelle est la bonne décision ?',
      "Appeler les secours, dire « anaphylaxie », puis l'aider à utiliser son auto-injecteur s'il en a un",
      "Lui donner de l'eau et attendre cinq minutes pour voir si cela passe",
      "Demander aux autres clients s'il y a un médecin",
      "L'accompagner dehors pour prendre l'air",
      "Une gêne respiratoire après avoir mangé un allergène est une urgence. Appelez les secours tout de suite et dites « anaphylaxie ».",
    ],
    de: [
      'Der Gast bekommt schlecht Luft. Was ist die richtige Entscheidung?',
      'Den Notruf wählen, „Anaphylaxie“ sagen und dann helfen, den Autoinjektor zu benutzen, falls vorhanden',
      'Wasser geben und fünf Minuten warten, ob es vorbeigeht',
      'Andere Gäste fragen, ob jemand Arzt ist',
      'Den Gast nach draußen an die frische Luft bringen',
      'Atemnot nach dem Essen eines Allergens ist ein Notfall. Wählen Sie sofort den Notruf und sagen Sie „Anaphylaxie“.',
    ],
    hi: [
      'मेहमान को साँस लेने में तकलीफ़ होने लगती है। सही कदम क्या है?',
      'आपातकालीन नंबर पर कॉल करें और "एनाफिलेक्सिस" कहें, फिर अगर उसके पास ऑटो-इंजेक्टर है तो उसे इस्तेमाल करने में मदद करें',
      'उसे पानी दें और पाँच मिनट रुककर देखें कि यह ठीक होता है या नहीं',
      'दूसरे मेहमानों से पूछें कि क्या कोई डॉक्टर है',
      'उसे ताज़ी हवा के लिए बाहर ले जाएँ',
      'एलर्जन खाने के बाद साँस लेने में तकलीफ़ एक आपात स्थिति है। तुरंत आपातकालीन नंबर पर कॉल करें और "एनाफिलेक्सिस" कहें।',
    ],
    it: [
      "L'ospite inizia ad avere difficoltà a respirare. Qual è la decisione giusta?",
      "Chiamare i soccorsi e dire «anafilassi», poi aiutarlo a usare l'autoiniettore se ne ha uno",
      'Dargli dell\'acqua e aspettare cinque minuti per vedere se passa',
      'Chiedere agli altri ospiti se qualcuno è medico',
      'Accompagnarlo fuori a prendere aria',
      "La difficoltà a respirare dopo aver mangiato un allergene è un'emergenza. Chiama subito i soccorsi e di' «anafilassi».",
    ],
    pl: [
      'Gość zaczyna mieć trudności z oddychaniem. Jaka decyzja jest właściwa?',
      'Dzwonisz pod numer alarmowy, mówisz „anafilaksja”, a potem pomagasz użyć autostrzykawki, jeśli ją ma',
      'Podajesz wodę i czekasz pięć minut, czy przejdzie',
      'Pytasz innych gości, czy jest wśród nich lekarz',
      'Wyprowadzasz gościa na świeże powietrze',
      'Duszność po zjedzeniu alergenu to stan nagły. Od razu dzwoń pod numer alarmowy i mów „anafilaksja”.',
    ],
    pt: [
      'O cliente começa a ter dificuldade em respirar. Qual é a decisão certa?',
      'Ligar para o número de emergência, dizer "anafilaxia" e depois ajudá-lo a usar o autoinjetor, se tiver um',
      'Dar-lhe água e esperar cinco minutos para ver se passa',
      'Perguntar aos outros clientes se alguém é médico',
      'Levá-lo lá para fora para apanhar ar',
      'Dificuldade em respirar depois de comer um alergénio é uma emergência. Ligue de imediato para o número de emergência e diga "anafilaxia".',
    ],
    ro: [
      'Clientul începe să respire greu. Care este decizia corectă?',
      'Sunați la numărul de urgență, spuneți „anafilaxie”, apoi ajutați-l să folosească autoinjectorul, dacă are unul',
      'Dați-i apă și așteptați cinci minute să vedeți dacă trece',
      'Întrebați ceilalți clienți dacă este vreun medic printre ei',
      'Duceți-l afară la aer',
      'Dificultatea de a respira după ce a mâncat un alergen este o urgență. Sunați imediat la numărul de urgență și spuneți „anafilaxie”.',
    ],
    es: [
      'El cliente empieza a tener dificultad para respirar. ¿Cuál es la decisión correcta?',
      'Llamar a emergencias y decir «anafilaxia», y después ayudarle a usar su autoinyector si lo lleva',
      'Darle agua y esperar cinco minutos a ver si se le pasa',
      'Preguntar a otros clientes si alguien es médico',
      'Sacarle a tomar el aire',
      'La dificultad para respirar tras comer un alérgeno es una emergencia. Llame a emergencias de inmediato y diga «anafilaxia».',
    ],
  },
  'cf-st-3': {
    fr: [
      "En attendant l'ambulance, que doit faire la cuisine du plat ?",
      "Le jeter pour que personne d'autre ne le reçoive",
      "Le refaire pour vérifier si des fruits à coque ont été utilisés",
      "Mettre le plat et ses ingrédients de côté, étiquetés, pour l'enquête",
      'Continuer le service et s\'en occuper à la fermeture',
      "Le plat et ses ingrédients sont des preuves. Mettez-les de côté et étiquetez-les pour retrouver la cause.",
    ],
    de: [
      'Was soll die Küche mit dem Gericht tun, während Sie auf den Rettungswagen warten?',
      'Es wegwerfen, damit es niemand sonst bekommt',
      'Es nachkochen, um zu prüfen, ob Nüsse verwendet wurden',
      'Das Gericht und seine Zutaten beschriftet für die Untersuchung aufbewahren',
      'Den Service fortsetzen und sich nach Schluss darum kümmern',
      'Das Gericht und seine Zutaten sind Beweismittel. Bewahren Sie sie beschriftet auf, damit die Ursache gefunden werden kann.',
    ],
    hi: [
      'एम्बुलेंस का इंतज़ार करते समय किचन को उस व्यंजन का क्या करना चाहिए?',
      'उसे फेंक दें ताकि किसी और को न परोसा जाए',
      'यह जाँचने के लिए उसे दोबारा बनाएँ कि क्या मेवे इस्तेमाल हुए थे',
      'जाँच के लिए व्यंजन और उसकी सामग्री को लेबल लगाकर अलग रखें',
      'सर्विस जारी रखें और बंद होने पर इससे निपटें',
      'व्यंजन और उसकी सामग्री सबूत हैं। उन्हें लेबल लगाकर अलग रखें ताकि कारण का पता लगाया जा सके।',
    ],
    it: [
      "Mentre aspettate l'ambulanza, che cosa deve fare la cucina con il piatto?",
      'Buttarlo via perché nessun altro lo riceva',
      'Rifarlo per controllare se è stata usata frutta a guscio',
      "Tenere da parte il piatto e i suoi ingredienti, etichettati, per l'indagine",
      'Continuare il servizio e occuparsene alla chiusura',
      'Il piatto e i suoi ingredienti sono prove. Tienili da parte ed etichettati per risalire alla causa.',
    ],
    pl: [
      'Co kuchnia ma zrobić z daniem, gdy czekacie na karetkę?',
      'Wyrzucić je, aby nikt inny go nie dostał',
      'Przygotować je ponownie, aby sprawdzić, czy użyto orzechów',
      'Odłożyć danie i jego składniki z etykietą na potrzeby wyjaśnienia sprawy',
      'Kontynuować serwis i zająć się tym po zamknięciu',
      'Danie i jego składniki to dowody. Odłóż je z etykietą, aby można było ustalić przyczynę.',
    ],
    pt: [
      'Enquanto espera pela ambulância, o que deve a cozinha fazer com o prato?',
      'Deitá-lo fora para que mais ninguém o receba',
      'Refazê-lo para verificar se foram usados frutos de casca rija',
      'Guardar o prato e os ingredientes à parte, identificados, para a investigação',
      'Continuar o serviço e tratar disso no fecho',
      'O prato e os ingredientes são provas. Guarde-os à parte e identificados para se poder encontrar a causa.',
    ],
    ro: [
      'Cât așteptați ambulanța, ce trebuie să facă bucătăria cu preparatul?',
      'Să-l arunce, ca să nu-l mai primească nimeni',
      'Să-l refacă pentru a verifica dacă s-au folosit nuci',
      'Să păstreze deoparte preparatul și ingredientele, etichetate, pentru investigație',
      'Să continue serviciul și să se ocupe de asta la închidere',
      'Preparatul și ingredientele sunt dovezi. Păstrați-le deoparte și etichetate, ca să se poată afla cauza.',
    ],
    es: [
      'Mientras espera a la ambulancia, ¿qué debe hacer cocina con el plato?',
      'Tirarlo para que no se lo sirvan a nadie más',
      'Volver a prepararlo para comprobar si se usaron frutos secos',
      'Apartar el plato y sus ingredientes, etiquetados, para la investigación',
      'Seguir con el servicio y ocuparse al cerrar',
      'El plato y sus ingredientes son pruebas. Apártelos y etiquételos para poder averiguar la causa.',
    ],
  },
  'cf-st-4': {
    fr: [
      "Le client est parti avec les secours. Que consignez-vous ?",
      "Rien tant que le client n'a pas porté plainte",
      'Une note dans la passation de service pour le manager suivant',
      'Seulement le prix du repas, pour le rembourser',
      "Un rapport d'incident avec l'heure, la commande, ce qui a été dit sur l'allergie et ce que l'équipe a fait",
      "Un rapport d'incident complet, rédigé à chaud, protège le client et l'équipe. C'est ce qu'une enquête demandera.",
    ],
    de: [
      'Der Gast ist mit dem Rettungsdienst gefahren. Was dokumentieren Sie?',
      'Nichts, bis der Gast sich beschwert',
      'Eine Notiz in der Schichtübergabe für die nächste Führungskraft',
      'Nur den Preis der Mahlzeit, damit er erstattet werden kann',
      'Einen Vorfallsbericht mit Uhrzeit, Bestellung, den Angaben zur Allergie und dem, was das Team getan hat',
      'Ein vollständiger Vorfallsbericht, solange alles frisch ist, schützt Gast und Team. Genau das verlangt eine Untersuchung.',
    ],
    hi: [
      'मेहमान पैरामेडिक्स के साथ चला गया है। आप क्या दर्ज करेंगे?',
      'जब तक मेहमान शिकायत न करे, कुछ नहीं',
      'अगले मैनेजर के लिए शिफ़्ट हैंडओवर में एक नोट',
      'केवल खाने की कीमत, ताकि उसका पैसा लौटाया जा सके',
      'समय, क्या ऑर्डर किया गया, एलर्जी के बारे में क्या कहा गया और टीम ने क्या किया, इसके साथ एक घटना रिपोर्ट',
      'तुरंत लिखी गई पूरी घटना रिपोर्ट मेहमान और टीम दोनों की रक्षा करती है, और जाँच में यही माँगा जाएगा।',
    ],
    it: [
      "L'ospite è uscito con i soccorritori. Che cosa registri?",
      "Niente finché l'ospite non presenta un reclamo",
      'Una nota nel passaggio di consegne per il responsabile successivo',
      'Solo il costo del pasto, per poterlo rimborsare',
      "Un rapporto d'incidente con l'ora, l'ordine, che cosa è stato detto sull'allergia e che cosa ha fatto il team",
      "Un rapporto d'incidente completo, scritto subito, protegge l'ospite e il team ed è ciò che un'indagine chiederà.",
    ],
    pl: [
      'Gość odjechał z ratownikami. Co zapisujesz?',
      'Nic, dopóki gość nie złoży skargi',
      'Notatkę w przekazaniu zmiany dla kolejnego kierownika',
      'Tylko koszt posiłku, aby go zwrócić',
      'Raport ze zdarzenia z godziną, zamówieniem, informacją o alergii i działaniami zespołu',
      'Pełny raport ze zdarzenia, spisany od razu, chroni gościa i zespół. O taki raport poprosi postępowanie wyjaśniające.',
    ],
    pt: [
      'O cliente saiu com os paramédicos. O que regista?',
      'Nada até o cliente apresentar uma reclamação',
      'Uma nota na passagem de turno para o gerente seguinte',
      'Apenas o valor da refeição, para ser reembolsado',
      'Um relatório de incidente com a hora, o pedido, o que foi dito sobre a alergia e o que a equipa fez',
      'Um relatório de incidente completo, escrito de imediato, protege o cliente e a equipa e é o que uma investigação vai pedir.',
    ],
    ro: [
      'Clientul a plecat cu paramedicii. Ce înregistrați?',
      'Nimic, până când clientul face o reclamație',
      'O notă în predarea turei pentru managerul următor',
      'Doar costul mesei, ca să poată fi rambursat',
      'Un raport de incident cu ora, comanda, ce s-a spus despre alergie și ce a făcut echipa',
      'Un raport de incident complet, scris pe loc, protejează clientul și echipa și este ce va cere o investigație.',
    ],
    es: [
      'El cliente se ha ido con los sanitarios. ¿Qué registra?',
      'Nada hasta que el cliente presente una queja',
      'Una nota en el cambio de turno para el siguiente responsable',
      'Solo el coste de la comida, para reembolsarlo',
      'Un informe de incidente con la hora, lo que se pidió, lo que se dijo sobre la alergia y lo que hizo el equipo',
      'Un informe de incidente completo, escrito en el momento, protege al cliente y al equipo, y es lo que pedirá una investigación.',
    ],
  },
}

/** True when this question has a translation for the language. */
export const hasTranslation = (questionId: string, code: string) => !!T[questionId]?.[code]

/** The question in the content language, or as written when there is no translation. */
export function translateQuestion(question: SituationalQuestion, code: string): SituationalQuestion {
  const row = T[question.id]?.[code]
  if (!row) return question
  const [text, a, b, c, d, explanation] = row
  return { ...question, text, options: [a, b, c, d], explanation }
}

/* The title and brief of the same test, [title, brief]. */
const TEST_T: Record<number, Record<string, [string, string]>> = {
  1: {
    fr: [
      'Un client signale une réaction allergique',
      "Vous êtes le manager de service un vendredi soir chargé. Un client à la table 12 dit à un serveur que ses lèvres picotent après l'entrée. Il a signalé une allergie aux fruits à coque en commandant. La cuisine tourne à plein régime et le serveur qui a pris la commande est en pause. Décidez ce que vous faites, dans quel ordre, et ce que vous consignez ensuite.",
    ],
    de: [
      'Ein Gast meldet eine allergische Reaktion',
      'Sie sind an einem vollen Freitagabend die Schichtleitung. Ein Gast an Tisch 12 sagt einer Servicekraft, dass seine Lippen nach der Vorspeise kribbeln. Er hat bei der Bestellung eine Nussallergie angegeben. Die Küche ist voll ausgelastet, und die Servicekraft, die die Bestellung aufgenommen hat, ist in der Pause. Entscheiden Sie, was Sie tun, in welcher Reihenfolge, und was Sie danach dokumentieren.',
    ],
    hi: [
      'एक मेहमान एलर्जी की प्रतिक्रिया की सूचना देता है',
      'आप एक व्यस्त शुक्रवार शाम को ड्यूटी मैनेजर हैं। टेबल 12 पर एक मेहमान सर्वर को बताता है कि स्टार्टर के बाद उसके होंठों में झनझनाहट हो रही है। ऑर्डर देते समय उसने टीम को मेवे से एलर्जी के बारे में बताया था। किचन पूरी तरह व्यस्त है और ऑर्डर लेने वाला सर्वर ब्रेक पर है। तय करें कि आप क्या करेंगे, किस क्रम में, और बाद में क्या दर्ज करेंगे।',
    ],
    it: [
      "Un ospite segnala una reazione allergica",
      "Sei il responsabile di turno in un venerdì sera affollato. Un ospite al tavolo 12 dice a un cameriere che gli formicolano le labbra dopo l'antipasto. Al momento dell'ordine aveva segnalato un'allergia alla frutta a guscio. La cucina è al massimo e il cameriere che ha preso l'ordine è in pausa. Decidi che cosa fai, in che ordine e che cosa registri dopo.",
    ],
    pl: [
      'Gość zgłasza reakcję alergiczną',
      'Jesteś kierownikiem zmiany w pracowity piątkowy wieczór. Gość przy stoliku 12 mówi kelnerowi, że po przystawce mrowią go usta. Przy zamówieniu zgłosił alergię na orzechy. Kuchnia pracuje pełną parą, a kelner, który przyjął zamówienie, ma przerwę. Zdecyduj, co robisz, w jakiej kolejności i co potem zapisujesz.',
    ],
    pt: [
      'Um cliente comunica uma reação alérgica',
      'É o gerente de serviço numa sexta-feira à noite muito movimentada. Um cliente da mesa 12 diz a um empregado de mesa que sente formigueiro nos lábios depois da entrada. Avisou a equipa de uma alergia a frutos de casca rija quando fez o pedido. A cozinha está no limite e o empregado que registou o pedido está em pausa. Decida o que faz, por que ordem, e o que regista depois.',
    ],
    ro: [
      'Un client raportează o reacție alergică',
      'Sunteți managerul de tură într-o vineri seara aglomerată. Un client de la masa 12 îi spune unui ospătar că îl furnică buzele după aperitiv. La comandă, a anunțat echipa că are alergie la nuci. Bucătăria lucrează la capacitate maximă, iar ospătarul care a luat comanda este în pauză. Decideți ce faceți, în ce ordine și ce înregistrați după aceea.',
    ],
    es: [
      'Un cliente informa de una reacción alérgica',
      'Es el responsable de turno un viernes por la noche con mucho trabajo. Un cliente de la mesa 12 le dice a un camarero que le hormiguean los labios después del entrante. Avisó al equipo de una alergia a los frutos secos al pedir. La cocina está al límite y el camarero que tomó el pedido está en su descanso. Decida qué hace, en qué orden y qué registra después.',
    ],
  },
}

/** The test's title and brief in the content language, or as written. */
export function translateTest<T extends { id: number; title: string; brief: string }>(test: T, code: string): T {
  const row = TEST_T[test.id]?.[code]
  return row ? { ...test, title: row[0], brief: row[1] } : test
}

/* ── The rest of the course's questions (Bruno, 2026-12-18) ──
   Situational tests 2 and 3, the first lesson's quiz and the four course assessments.
   One pack per language; merged into the tables above. */
type Pack = {
  q: Record<string, Row>
  tests: Record<number, [string, string]>
  a: { mc: [string, string[], string]; short: string; exercise: string; poll: [string, string[]] }
}

const MORE: Record<string, Pack> = {
  fr: {
    q: {
      'cf-st2-1': ["Que dites-vous en premier au téléphone ?", "Expliquer que la cuisine est très chargée le vendredi", "Remercier le client de son appel, s'excuser et lui demander comment il se sent maintenant", "Lui demander de mettre sa réclamation par écrit", "Proposer un repas offert avant qu'il ne dise autre chose", "Commencez par le client : reconnaissez le problème, excusez-vous et vérifiez qu'il va bien avant toute autre chose."],
      'cf-st2-2': ["Que vérifiez-vous avant de le rappeler ?", "Si la note d'allergie de la réservation est parvenue au serveur et sur le bon de cuisine", "Quel serveur était de service, pour le sanctionner", "Si le client s'est déjà plaint auparavant", "Le prix du dessert", "Retrouvez où la note s'est perdue : réservation, serveur, bon, cuisine. C'est ce qui évite que cela se reproduise."],
      'cf-st2-3': ["Que consignez-vous ?", "Rien, car le client n'a pas eu besoin d'aide médicale", "Une note dans le système de réservation uniquement", "Un rapport d'incident avec la note de réservation, ce qui a été servi, ce que le client a dit et ce que vous avez trouvé", "Un rappel d'être plus prudent la prochaine fois", "Une réaction est un incident, même légère. Consignez-la entièrement pour corriger la faille dans le processus."],
      'cf-st3-1': ["Le tableau affiche encore la soupe d'hier. Que faites-vous ?", "Ouvrir à l'heure et dire à l'équipe de le mentionner si on le demande", "Mettre à jour les informations sur les allergènes avant d'installer le premier client", "Retirer la soupe de la carte pour la semaine", "Attendre que le chef le mette à jour après le service", "Les informations sur les allergènes doivent correspondre à ce qui est servi dès le premier couvert. Mettez-les à jour avant d'ouvrir."],
      'cf-st3-2': ["Qui doit être informé du nouveau mélange de farines ?", "Seulement le pâtissier", "Seulement les serveurs du service du midi", "La cuisine et la salle, avec les allergènes qu'il contient", "Personne, s'il est sans gluten", "Toute personne qui prépare ou sert le pain doit connaître les allergènes du nouveau mélange, quel qu'il soit."],
      'cf-lq-1': ["Quelle est la première chose qu'un leader peut faire pour encourager les nouvelles idées dans une équipe ?", "Ne demander des idées qu'aux personnes expérimentées", "Permettre de s'exprimer sans risque, y compris quand une idée échoue", "Ne récompenser que les idées qui fonctionnent", "Fixer un objectif d'idées par mois", "Les gens partagent leurs idées quand ils savent qu'un échec ne sera pas retenu contre eux."],
      'cf-lq-2': ["Un membre de l'équipe propose un changement qui, selon vous, ne fonctionnera pas. Qu'est-ce qui aide le plus l'innovation ?", "Expliquer pourquoi cela échouera et passer à autre chose", "L'ignorer jusqu'à ce qu'il en reparle", "Demander quel problème cela résout et faire un petit test", "Le transmettre à une autre équipe", "Un petit test coûte peu et en dit plus qu'une opinion, y compris la vôtre."],
    },
    tests: {
      2: ["Un client appelle au sujet d'une note d'allergie oubliée", "Vous êtes le manager de service. Un client téléphone le lendemain matin de son dîner. Il dit avoir indiqué son allergie au sésame sur la réservation, mais personne n'en a parlé à table et son dessert contenait un crumble au sésame. Il s'est senti mal mais n'a pas eu besoin d'aide. Écoutez l'appel, puis décidez comment vous répondez et ce que vous vérifiez."],
      3: ["Vérifier le tableau des allergènes avant le service", "Vous ouvrez le restaurant pour le déjeuner. Regardez les informations sur les allergènes affichées. La carte a changé ce matin : la soupe contient désormais du céleri et le pain est fait avec un nouveau mélange de farines. Décidez ce qui doit être fait avant d'installer le premier client."],
    },
    a: {
      mc: ["Lequel de ces aliments fait partie des 14 allergènes à déclarer sur une carte au Royaume-Uni ?", ["Riz", "Céleri", "Pomme de terre", "Poulet"], "Le céleri fait partie des 14 allergènes nommés, avec les fruits à coque, le lait, les œufs, le poisson et d'autres."],
      short: "Comment diriez-vous à un client qu'un plat ne peut pas être rendu sûr pour son allergie ?",
      exercise: "Téléversez votre matrice des allergènes pour la carte de cette semaine",
      poll: ["Ce cours vous a-t-il été utile ?", ["Très utile", "Assez utile", "Pas utile"]],
    },
  },
  de: {
    q: {
      'cf-st2-1': ['Was sagen Sie am Telefon zuerst?', 'Erklären, dass die Küche freitags sehr voll ist', 'Für den Anruf danken, sich entschuldigen und fragen, wie es dem Gast jetzt geht', 'Den Gast bitten, die Beschwerde schriftlich einzureichen', 'Ein kostenloses Essen anbieten, bevor er noch etwas sagt', 'Beginnen Sie beim Gast: Nehmen Sie es ernst, entschuldigen Sie sich und fragen Sie, ob es ihm gut geht.'],
      'cf-st2-2': ['Was prüfen Sie, bevor Sie zurückrufen?', 'Ob der Allergiehinweis aus der Reservierung die Servicekraft und den Küchenbon erreicht hat', 'Welche Servicekraft Dienst hatte, um sie abzumahnen', 'Ob sich der Gast schon früher beschwert hat', 'Den Preis des Desserts', 'Verfolgen Sie, wo der Hinweis verloren ging: Reservierung, Service, Bon, Küche. Das verhindert eine Wiederholung.'],
      'cf-st2-3': ['Was dokumentieren Sie?', 'Nichts, da der Gast keine medizinische Hilfe brauchte', 'Nur eine Notiz im Reservierungssystem', 'Einen Vorfallsbericht mit dem Reservierungshinweis, dem Servierten, den Angaben des Gastes und Ihren Ergebnissen', 'Eine Erinnerung, beim nächsten Mal vorsichtiger zu sein', 'Eine Reaktion ist ein Vorfall, auch wenn sie leicht ist. Dokumentieren Sie sie vollständig, damit die Lücke im Ablauf geschlossen wird.'],
      'cf-st3-1': ['Die Tafel zeigt noch die Suppe von gestern. Was tun Sie?', 'Pünktlich öffnen und das Team bitten, es auf Nachfrage zu erwähnen', 'Die Allergeninformationen aktualisieren, bevor der erste Gast Platz nimmt', 'Die Suppe für die Woche von der Karte nehmen', 'Warten, bis der Küchenchef sie nach dem Service aktualisiert', 'Die Allergeninformationen müssen ab dem ersten Gast zu dem passen, was serviert wird. Aktualisieren Sie sie vor der Öffnung.'],
      'cf-st3-2': ['Wer muss von der neuen Mehlmischung wissen?', 'Nur der Patissier', 'Nur die Servicekräfte der Mittagsschicht', 'Küche und Service, mit den enthaltenen Allergenen', 'Niemand, wenn sie glutenfrei ist', 'Alle, die das Brot zubereiten oder servieren, brauchen die Allergene der neuen Mischung, egal welche es ist.'],
      'cf-lq-1': ['Was kann eine Führungskraft als Erstes tun, um neue Ideen im Team zu fördern?', 'Nur erfahrene Personen nach Ideen fragen', 'Es sicher machen, sich zu äußern, auch wenn eine Idee scheitert', 'Nur Ideen belohnen, die funktionieren', 'Ein Ziel für Ideen pro Monat festlegen', 'Menschen teilen Ideen, wenn sie wissen, dass ein Fehlschlag nicht gegen sie verwendet wird.'],
      'cf-lq-2': ['Ein Teammitglied schlägt eine Änderung vor, die Ihrer Meinung nach nicht funktioniert. Was hilft der Innovation am meisten?', 'Erklären, warum sie scheitern wird, und weitermachen', 'Sie ignorieren, bis die Person sie erneut anspricht', 'Fragen, welches Problem sie löst, und einen kleinen Test machen', 'Sie an ein anderes Team weitergeben', 'Ein kleiner Test kostet wenig und sagt mehr als eine Meinung, auch Ihre eigene.'],
    },
    tests: {
      2: ['Ein Gast ruft wegen eines übersehenen Allergiehinweises an', 'Sie sind die Schichtleitung. Ein Gast ruft am Morgen nach seinem Abendessen an. Er sagt, er habe seine Sesamallergie in der Reservierung angegeben, doch am Tisch hat niemand sie erwähnt, und sein Dessert hatte Sesamstreusel. Ihm ging es schlecht, aber er brauchte keine Hilfe. Hören Sie den Anruf an und entscheiden Sie dann, wie Sie reagieren und was Sie prüfen.'],
      3: ['Die Allergentafel vor dem Service prüfen', 'Sie öffnen das Restaurant zum Mittagessen. Sehen Sie sich die ausgehängten Allergeninformationen an. Die Karte hat sich heute Morgen geändert: Die Suppe enthält jetzt Sellerie, und das Brot wird mit einer neuen Mehlmischung gebacken. Entscheiden Sie, was passieren muss, bevor der erste Gast Platz nimmt.'],
    },
    a: {
      mc: ['Welches davon gehört zu den 14 Allergenen, die im Vereinigten Königreich auf einer Speisekarte angegeben werden müssen?', ['Reis', 'Sellerie', 'Kartoffel', 'Hähnchen'], 'Sellerie ist eines der 14 benannten Allergene, neben Nüssen, Milch, Eiern, Fisch und anderen.'],
      short: 'Wie würden Sie einem Gast sagen, dass ein Gericht für seine Allergie nicht sicher zubereitet werden kann?',
      exercise: 'Laden Sie Ihre Allergenmatrix für die Karte dieser Woche hoch',
      poll: ['War dieser Kurs für Sie nützlich?', ['Sehr nützlich', 'Etwas nützlich', 'Nicht nützlich']],
    },
  },
  hi: {
    q: {
      'cf-st2-1': ['कॉल पर आप सबसे पहले क्या कहेंगे?', 'बताएँ कि शुक्रवार को किचन बहुत व्यस्त रहता है', 'कॉल करने के लिए धन्यवाद दें, माफ़ी माँगें और पूछें कि वे अब कैसा महसूस कर रहे हैं', 'उनसे शिकायत लिखित में देने को कहें', 'उनके कुछ और कहने से पहले मुफ़्त भोजन की पेशकश करें', 'मेहमान से शुरुआत करें: बात स्वीकार करें, माफ़ी माँगें और कुछ भी करने से पहले पूछें कि वे ठीक हैं।'],
      'cf-st2-2': ['वापस कॉल करने से पहले आप क्या जाँचेंगे?', 'क्या बुकिंग पर लिखा एलर्जी नोट सर्वर और किचन टिकट तक पहुँचा', 'कौन सा सर्वर शिफ़्ट पर था, ताकि उस पर कार्रवाई हो सके', 'क्या मेहमान ने पहले भी शिकायत की है', 'डेज़र्ट की कीमत', 'पता करें कि नोट कहाँ छूटा: बुकिंग, सर्वर, टिकट, किचन। इसी से यह दोबारा नहीं होगा।'],
      'cf-st2-3': ['आप क्या दर्ज करेंगे?', 'कुछ नहीं, क्योंकि मेहमान को चिकित्सा सहायता की ज़रूरत नहीं पड़ी', 'केवल रिज़र्वेशन सिस्टम में एक नोट', 'बुकिंग नोट, क्या परोसा गया, मेहमान ने क्या कहा और आपको क्या मिला, इसके साथ एक घटना रिपोर्ट', 'अगली बार सावधान रहने का एक रिमाइंडर', 'हल्की प्रतिक्रिया भी एक घटना है। इसे पूरा दर्ज करें ताकि प्रक्रिया की कमी ठीक की जा सके।'],
      'cf-st3-1': ['बोर्ड पर अभी भी कल का सूप दिख रहा है। आप क्या करेंगे?', 'समय पर खोलें और स्टाफ़ से कहें कि पूछे जाने पर बता दें', 'पहले मेहमान को बैठाने से पहले एलर्जन जानकारी अपडेट करें', 'सूप को एक हफ़्ते के लिए मेन्यू से हटा दें', 'सर्विस के बाद हेड शेफ़ के अपडेट करने का इंतज़ार करें', 'एलर्जन जानकारी पहले मेहमान से ही परोसे जाने वाले भोजन से मेल खानी चाहिए। खोलने से पहले इसे अपडेट करें।'],
      'cf-st3-2': ['नए आटे के मिश्रण के बारे में किसे पता होना चाहिए?', 'केवल पेस्ट्री शेफ़ को', 'केवल दोपहर की शिफ़्ट के सर्वरों को', 'किचन और फ़्रंट ऑफ़ हाउस को, उसमें मौजूद एलर्जन के साथ', 'किसी को नहीं, अगर यह ग्लूटेन-मुक्त है', 'जो भी ब्रेड बनाता या परोसता है, उसे नए मिश्रण के एलर्जन पता होने चाहिए, चाहे वह कुछ भी हो।'],
      'cf-lq-1': ['टीम में नए विचारों को बढ़ावा देने के लिए एक लीडर सबसे पहले क्या कर सकता है?', 'केवल वरिष्ठ लोगों से विचार माँगें', 'बोलना सुरक्षित बनाएँ, तब भी जब कोई विचार विफल हो', 'केवल उन्हीं विचारों को पुरस्कृत करें जो काम करते हैं', 'हर महीने विचारों का एक लक्ष्य तय करें', 'लोग विचार तब साझा करते हैं जब उन्हें पता हो कि विफल विचार उनके ख़िलाफ़ नहीं गिना जाएगा।'],
      'cf-lq-2': ['टीम का एक सदस्य ऐसा बदलाव सुझाता है जो आपके हिसाब से काम नहीं करेगा। नवाचार में सबसे ज़्यादा क्या मदद करता है?', 'समझाएँ कि यह क्यों विफल होगा और आगे बढ़ें', 'जब तक वे फिर से न उठाएँ, इसे अनदेखा करें', 'पूछें कि यह कौन सी समस्या हल करता है और एक छोटा परीक्षण करें', 'इसे किसी दूसरी टीम को सौंप दें', 'एक छोटा परीक्षण कम खर्चीला होता है और किसी राय से ज़्यादा बताता है, आपकी राय से भी।'],
    },
    tests: {
      2: ['एक मेहमान छूटे हुए एलर्जी नोट के बारे में कॉल करता है', 'आप ड्यूटी मैनेजर हैं। एक मेहमान अपने डिनर के अगले दिन सुबह फ़ोन करता है। वह कहता है कि उसने बुकिंग पर तिल से एलर्जी लिखी थी, लेकिन टेबल पर किसी ने इसका ज़िक्र नहीं किया और उसके डेज़र्ट में तिल का क्रम्ब था। उसकी तबीयत ख़राब हुई, पर मदद की ज़रूरत नहीं पड़ी। कॉल सुनें, फिर तय करें कि आप कैसे जवाब देंगे और क्या जाँचेंगे।'],
      3: ['सर्विस से पहले एलर्जन बोर्ड जाँचना', 'आप दोपहर के खाने के लिए रेस्टोरेंट खोल रहे हैं। प्रदर्शित एलर्जन जानकारी देखें। आज सुबह मेन्यू बदला है: सूप में अब सेलरी है और ब्रेड एक नए आटे के मिश्रण से बनती है। तय करें कि पहले मेहमान को बैठाने से पहले क्या होना चाहिए।'],
    },
    a: {
      mc: ['इनमें से कौन उन 14 एलर्जन में से एक है जिन्हें यूके के मेन्यू पर घोषित करना ज़रूरी है?', ['चावल', 'सेलरी', 'आलू', 'चिकन'], 'सेलरी 14 नामित एलर्जन में से एक है, मेवे, दूध, अंडे, मछली और अन्य के साथ।'],
      short: 'आप किसी मेहमान को कैसे बताएँगे कि किसी व्यंजन को उसकी एलर्जी के लिए सुरक्षित नहीं बनाया जा सकता?',
      exercise: 'इस हफ़्ते के मेन्यू के लिए अपना एलर्जन मैट्रिक्स अपलोड करें',
      poll: ['क्या यह कोर्स आपके लिए उपयोगी था?', ['बहुत उपयोगी', 'कुछ हद तक उपयोगी', 'उपयोगी नहीं']],
    },
  },
  it: {
    q: {
      'cf-st2-1': ['Che cosa dici per prima cosa al telefono?', 'Spiegare che il venerdì la cucina è molto impegnata', 'Ringraziare per la chiamata, scusarsi e chiedere come si sente ora', 'Chiedere di presentare il reclamo per iscritto', 'Offrire un pasto gratuito prima che dica altro', "Parti dall'ospite: riconosci il problema, scusati e verifica che stia bene prima di tutto."],
      'cf-st2-2': ['Che cosa controlli prima di richiamare?', 'Se la nota sull\'allergia nella prenotazione è arrivata al cameriere e sulla comanda della cucina', 'Quale cameriere era in turno, per prendere provvedimenti', "Se l'ospite si è già lamentato in passato", 'Il prezzo del dessert', 'Ricostruisci dove si è persa la nota: prenotazione, cameriere, comanda, cucina. È questo che evita che succeda di nuovo.'],
      'cf-st2-3': ['Che cosa registri?', "Niente, perché l'ospite non ha avuto bisogno di cure mediche", 'Solo una nota nel sistema delle prenotazioni', "Un rapporto d'incidente con la nota della prenotazione, che cosa è stato servito, che cosa ha detto l'ospite e che cosa hai scoperto", 'Un promemoria per fare più attenzione la prossima volta', 'Una reazione è un incidente anche quando è lieve. Registrala per intero, così la falla nel processo può essere corretta.'],
      'cf-st3-1': ['La lavagna mostra ancora la zuppa di ieri. Che cosa fai?', 'Aprire in orario e dire al personale di dirlo se qualcuno chiede', 'Aggiornare le informazioni sugli allergeni prima di far sedere il primo ospite', 'Togliere la zuppa dal menu per la settimana', 'Aspettare che lo chef la aggiorni dopo il servizio', 'Le informazioni sugli allergeni devono corrispondere a ciò che si serve fin dal primo coperto. Aggiornale prima di aprire.'],
      'cf-st3-2': ['Chi deve sapere del nuovo mix di farine?', 'Solo il pasticciere', 'Solo i camerieri del turno di pranzo', 'La cucina e la sala, con gli allergeni che contiene', 'Nessuno, se è senza glutine', 'Chiunque prepari o serva il pane deve conoscere gli allergeni del nuovo mix, qualunque esso sia.'],
      'cf-lq-1': ['Qual è la prima cosa che un leader può fare per incoraggiare nuove idee in un team?', 'Chiedere idee solo alle persone più esperte', "Rendere sicuro parlare, anche quando un'idea fallisce", 'Premiare solo le idee che funzionano', 'Fissare un obiettivo di idee al mese', 'Le persone condividono le idee quando sanno che un fallimento non verrà usato contro di loro.'],
      'cf-lq-2': ['Un membro del team propone un cambiamento che secondo te non funzionerà. Che cosa aiuta di più l\'innovazione?', 'Spiegare perché fallirà e andare avanti', 'Ignorarlo finché non ne riparla', 'Chiedere quale problema risolve e fare un piccolo test', 'Passarlo a un altro team', "Un piccolo test costa poco e dice più di un'opinione, compresa la tua."],
    },
    tests: {
      2: ["Un ospite chiama per una nota sull'allergia ignorata", "Sei il responsabile di turno. Un ospite telefona la mattina dopo la sua cena. Dice di aver scritto l'allergia al sesamo nella prenotazione, ma al tavolo nessuno ne ha parlato e il suo dessert aveva un crumble al sesamo. Si è sentito male ma non ha avuto bisogno di aiuto. Ascolta la chiamata, poi decidi come rispondere e che cosa controllare."],
      3: ['Controllare la lavagna degli allergeni prima del servizio', 'Stai aprendo il ristorante per il pranzo. Guarda le informazioni sugli allergeni esposte. Il menu è cambiato stamattina: la zuppa ora contiene sedano e il pane è fatto con un nuovo mix di farine. Decidi che cosa deve succedere prima di far sedere il primo ospite.'],
    },
    a: {
      mc: ['Quale di questi è uno dei 14 allergeni da dichiarare su un menu nel Regno Unito?', ['Riso', 'Sedano', 'Patata', 'Pollo'], 'Il sedano è uno dei 14 allergeni indicati, insieme a frutta a guscio, latte, uova, pesce e altri.'],
      short: 'Come diresti a un ospite che un piatto non può essere reso sicuro per la sua allergia?',
      exercise: 'Carica la tua matrice degli allergeni per il menu di questa settimana',
      poll: ['Questo corso ti è stato utile?', ['Molto utile', 'Abbastanza utile', 'Non utile']],
    },
  },
  pl: {
    q: {
      'cf-st2-1': ['Co mówisz najpierw przez telefon?', 'Wyjaśniasz, że w piątki kuchnia jest bardzo zajęta', 'Dziękujesz za telefon, przepraszasz i pytasz, jak gość się teraz czuje', 'Prosisz o złożenie skargi na piśmie', 'Proponujesz darmowy posiłek, zanim gość powie coś więcej', 'Zacznij od gościa: przyznaj problem, przeproś i sprawdź, czy dobrze się czuje, zanim zrobisz cokolwiek innego.'],
      'cf-st2-2': ['Co sprawdzasz przed oddzwonieniem?', 'Czy informacja o alergii z rezerwacji dotarła do kelnera i na bonczek kuchenny', 'Który kelner był na zmianie, aby wyciągnąć konsekwencje', 'Czy gość skarżył się już wcześniej', 'Cenę deseru', 'Ustal, gdzie zgubiono informację: rezerwacja, kelner, bonczek, kuchnia. To zapobiega powtórce.'],
      'cf-st2-3': ['Co zapisujesz?', 'Nic, ponieważ gość nie potrzebował pomocy medycznej', 'Tylko notatkę w systemie rezerwacji', 'Raport ze zdarzenia z notatką z rezerwacji, tym, co podano, tym, co powiedział gość, i tym, co ustaliłeś', 'Przypomnienie, aby następnym razem uważać', 'Reakcja to zdarzenie, nawet jeśli jest łagodna. Zapisz ją w całości, aby można było usunąć lukę w procesie.'],
      'cf-st3-1': ['Tablica nadal pokazuje wczorajszą zupę. Co robisz?', 'Otwierasz o czasie i prosisz obsługę, aby wspominała o tym, gdy ktoś zapyta', 'Aktualizujesz informacje o alergenach, zanim posadzisz pierwszego gościa', 'Zdejmujesz zupę z karty na cały tydzień', 'Czekasz, aż szef kuchni zaktualizuje ją po serwisie', 'Informacje o alergenach muszą odpowiadać temu, co jest podawane, od pierwszego gościa. Zaktualizuj je przed otwarciem.'],
      'cf-st3-2': ['Kto musi wiedzieć o nowej mieszance mąki?', 'Tylko cukiernik', 'Tylko kelnerzy ze zmiany obiadowej', 'Kuchnia i sala, wraz z alergenami, które zawiera', 'Nikt, jeśli jest bezglutenowa', 'Każdy, kto przygotowuje lub podaje pieczywo, musi znać alergeny nowej mieszanki, jakakolwiek ona jest.'],
      'cf-lq-1': ['Co lider może zrobić najpierw, aby zachęcić zespół do nowych pomysłów?', 'Pytać o pomysły tylko starsze osoby', 'Sprawić, że można bezpiecznie zabierać głos, także gdy pomysł się nie uda', 'Nagradzać tylko pomysły, które działają', 'Wyznaczyć cel liczby pomysłów na miesiąc', 'Ludzie dzielą się pomysłami, gdy wiedzą, że nieudany pomysł nie zostanie im wypomniany.'],
      'cf-lq-2': ['Członek zespołu proponuje zmianę, która według ciebie się nie sprawdzi. Co najbardziej pomaga innowacjom?', 'Wyjaśnić, dlaczego się nie uda, i przejść dalej', 'Ignorować ją, dopóki znów jej nie zgłosi', 'Zapytać, jaki problem rozwiązuje, i zrobić mały test', 'Przekazać ją innemu zespołowi', 'Mały test kosztuje niewiele i mówi więcej niż opinia, także twoja.'],
    },
    tests: {
      2: ['Gość dzwoni w sprawie pominiętej informacji o alergii', 'Jesteś kierownikiem zmiany. Gość dzwoni rano po swojej kolacji. Mówi, że zapisał alergię na sezam w rezerwacji, ale przy stoliku nikt o tym nie wspomniał, a jego deser miał kruszonkę z sezamem. Źle się poczuł, ale nie potrzebował pomocy. Wysłuchaj rozmowy, a potem zdecyduj, jak odpowiesz i co sprawdzisz.'],
      3: ['Sprawdzenie tablicy alergenów przed serwisem', 'Otwierasz restaurację na lunch. Spójrz na wywieszone informacje o alergenach. Karta zmieniła się dziś rano: zupa zawiera teraz seler, a pieczywo jest robione z nowej mieszanki mąki. Zdecyduj, co musi się stać, zanim posadzisz pierwszego gościa.'],
    },
    a: {
      mc: ['Który z nich należy do 14 alergenów, które trzeba podać w karcie w Wielkiej Brytanii?', ['Ryż', 'Seler', 'Ziemniak', 'Kurczak'], 'Seler jest jednym z 14 wymienionych alergenów, obok orzechów, mleka, jaj, ryb i innych.'],
      short: 'Jak powiesz gościowi, że danie nie może być bezpieczne przy jego alergii?',
      exercise: 'Prześlij swoją matrycę alergenów dla karty na ten tydzień',
      poll: ['Czy ten kurs był dla ciebie przydatny?', ['Bardzo przydatny', 'Dość przydatny', 'Nieprzydatny']],
    },
  },
  pt: {
    q: {
      'cf-st2-1': ['O que diz primeiro ao telefone?', 'Explicar que a cozinha está muito ocupada à sexta-feira', 'Agradecer a chamada, pedir desculpa e perguntar como se sente agora', 'Pedir-lhe que apresente a reclamação por escrito', 'Oferecer uma refeição gratuita antes que diga mais alguma coisa', 'Comece pelo cliente: reconheça o problema, peça desculpa e confirme que está bem antes de tudo.'],
      'cf-st2-2': ['O que verifica antes de lhe ligar de volta?', 'Se a nota de alergia da reserva chegou ao empregado de mesa e ao talão da cozinha', 'Que empregado estava de turno, para ser repreendido', 'Se o cliente já se queixou antes', 'O preço da sobremesa', 'Descubra onde a nota se perdeu: reserva, empregado, talão, cozinha. É isso que evita que volte a acontecer.'],
      'cf-st2-3': ['O que regista?', 'Nada, porque o cliente não precisou de assistência médica', 'Apenas uma nota no sistema de reservas', 'Um relatório de incidente com a nota da reserva, o que foi servido, o que o cliente disse e o que descobriu', 'Um lembrete para ter mais cuidado da próxima vez', 'Uma reação é um incidente, mesmo quando é ligeira. Registe-a por completo para que a falha no processo possa ser corrigida.'],
      'cf-st3-1': ['O quadro ainda mostra a sopa de ontem. O que faz?', 'Abrir à hora e dizer à equipa para avisar se alguém perguntar', 'Atualizar a informação sobre alergénios antes de sentar o primeiro cliente', 'Retirar a sopa da ementa durante a semana', 'Esperar que o chef a atualize depois do serviço', 'A informação sobre alergénios tem de corresponder ao que é servido desde o primeiro cliente. Atualize-a antes de abrir.'],
      'cf-st3-2': ['Quem precisa de saber da nova mistura de farinhas?', 'Apenas o pasteleiro', 'Apenas os empregados de mesa do turno do almoço', 'A cozinha e a sala, com os alergénios que contém', 'Ninguém, se não tiver glúten', 'Todos os que preparam ou servem o pão precisam de conhecer os alergénios da nova mistura, seja ela qual for.'],
      'cf-lq-1': ['Qual é a primeira coisa que um líder pode fazer para incentivar novas ideias numa equipa?', 'Pedir ideias apenas às pessoas mais experientes', 'Tornar seguro falar, incluindo quando uma ideia falha', 'Recompensar apenas as ideias que resultam', 'Definir uma meta de ideias por mês', 'As pessoas partilham ideias quando sabem que uma ideia falhada não vai contar contra elas.'],
      'cf-lq-2': ['Um membro da equipa sugere uma mudança que acha que não vai resultar. O que ajuda mais a inovação?', 'Explicar porque vai falhar e seguir em frente', 'Ignorá-la até voltar a ser mencionada', 'Perguntar que problema resolve e fazer um pequeno teste', 'Passá-la a outra equipa', 'Um pequeno teste custa pouco e diz mais do que uma opinião, incluindo a sua.'],
    },
    tests: {
      2: ['Um cliente liga por causa de uma nota de alergia ignorada', 'É o gerente de serviço. Um cliente telefona na manhã seguinte ao jantar. Diz que escreveu a alergia a sésamo na reserva, mas ninguém a mencionou à mesa e a sobremesa tinha um crumble de sésamo. Sentiu-se mal, mas não precisou de ajuda. Ouça a chamada e depois decida como responde e o que verifica.'],
      3: ['Verificar o quadro de alergénios antes do serviço', 'Está a abrir o restaurante para o almoço. Veja a informação sobre alergénios afixada. A ementa mudou esta manhã: a sopa tem agora aipo e o pão é feito com uma nova mistura de farinhas. Decida o que tem de acontecer antes de sentar o primeiro cliente.'],
    },
    a: {
      mc: ['Qual destes é um dos 14 alergénios que têm de ser declarados numa ementa no Reino Unido?', ['Arroz', 'Aipo', 'Batata', 'Frango'], 'O aipo é um dos 14 alergénios indicados, a par dos frutos de casca rija, leite, ovos, peixe e outros.'],
      short: 'Como diria a um cliente que um prato não pode ser preparado de forma segura para a sua alergia?',
      exercise: 'Carregue a sua matriz de alergénios para a ementa desta semana',
      poll: ['Este curso foi útil para si?', ['Muito útil', 'Algo útil', 'Nada útil']],
    },
  },
  ro: {
    q: {
      'cf-st2-1': ['Ce spuneți mai întâi la telefon?', 'Explicați că vinerea bucătăria este foarte aglomerată', 'Mulțumiți pentru apel, cereți scuze și întrebați cum se simte acum', 'Cereți-i să facă reclamația în scris', 'Oferiți o masă gratuită înainte să mai spună ceva', 'Începeți cu clientul: recunoașteți problema, cereți scuze și verificați că este bine înainte de orice altceva.'],
      'cf-st2-2': ['Ce verificați înainte să-l sunați înapoi?', 'Dacă nota despre alergie din rezervare a ajuns la ospătar și pe bonul de bucătărie', 'Ce ospătar era de serviciu, pentru a fi sancționat', 'Dacă clientul s-a mai plâns înainte', 'Prețul desertului', 'Aflați unde s-a pierdut nota: rezervare, ospătar, bon, bucătărie. Asta împiedică repetarea.'],
      'cf-st2-3': ['Ce înregistrați?', 'Nimic, pentru că clientul nu a avut nevoie de ajutor medical', 'Doar o notă în sistemul de rezervări', 'Un raport de incident cu nota din rezervare, ce s-a servit, ce a spus clientul și ce ați aflat', 'Un memento să fiți mai atenți data viitoare', 'O reacție este un incident chiar și atunci când este ușoară. Înregistrați-o complet, ca să se poată remedia problema din proces.'],
      'cf-st3-1': ['Panoul arată încă supa de ieri. Ce faceți?', 'Deschideți la timp și spuneți personalului să menționeze dacă întreabă cineva', 'Actualizați informațiile despre alergeni înainte să așezați primul client', 'Scoateți supa din meniu pentru o săptămână', 'Așteptați ca bucătarul-șef să le actualizeze după serviciu', 'Informațiile despre alergeni trebuie să corespundă cu ce se servește de la primul client. Actualizați-le înainte de deschidere.'],
      'cf-st3-2': ['Cine trebuie să știe despre noul amestec de făină?', 'Doar cofetarul', 'Doar ospătarii din tura de prânz', 'Bucătăria și sala, cu alergenii pe care îi conține', 'Nimeni, dacă nu conține gluten', 'Oricine pregătește sau servește pâinea trebuie să cunoască alergenii noului amestec, oricare ar fi acesta.'],
      'cf-lq-1': ['Care este primul lucru pe care îl poate face un lider pentru a încuraja ideile noi într-o echipă?', 'Să ceară idei doar de la persoanele cu experiență', 'Să facă sigur să vorbești, inclusiv atunci când o idee eșuează', 'Să recompenseze doar ideile care funcționează', 'Să stabilească un obiectiv de idei pe lună', 'Oamenii împărtășesc idei când știu că o idee eșuată nu va fi folosită împotriva lor.'],
      'cf-lq-2': ['Un membru al echipei propune o schimbare care credeți că nu va funcționa. Ce ajută cel mai mult inovația?', 'Să explicați de ce va eșua și să mergeți mai departe', 'Să o ignorați până o aduce din nou în discuție', 'Să întrebați ce problemă rezolvă și să faceți un test mic', 'Să o transmiteți altei echipe', 'Un test mic costă puțin și spune mai mult decât o opinie, inclusiv a dumneavoastră.'],
    },
    tests: {
      2: ['Un client sună în legătură cu o notă despre alergie ignorată', 'Sunteți managerul de tură. Un client sună în dimineața de după cină. Spune că și-a notat alergia la susan în rezervare, dar nimeni nu a pomenit-o la masă, iar desertul lui avea crumble cu susan. Nu s-a simțit bine, dar nu a avut nevoie de ajutor. Ascultați apelul, apoi decideți cum răspundeți și ce verificați.'],
      3: ['Verificarea panoului cu alergeni înainte de serviciu', 'Deschideți restaurantul pentru prânz. Uitați-vă la informațiile despre alergeni afișate. Meniul s-a schimbat azi-dimineață: supa conține acum țelină, iar pâinea este făcută cu un nou amestec de făină. Decideți ce trebuie să se întâmple înainte să așezați primul client.'],
    },
    a: {
      mc: ['Care dintre acestea este unul dintre cei 14 alergeni care trebuie declarați într-un meniu din Regatul Unit?', ['Orez', 'Țelină', 'Cartof', 'Pui'], 'Țelina este unul dintre cei 14 alergeni numiți, alături de nuci, lapte, ouă, pește și alții.'],
      short: 'Cum i-ați spune unui client că un preparat nu poate fi făcut sigur pentru alergia lui?',
      exercise: 'Încărcați matricea de alergeni pentru meniul din această săptămână',
      poll: ['V-a fost util acest curs?', ['Foarte util', 'Destul de util', 'Nu a fost util']],
    },
  },
  es: {
    q: {
      'cf-st2-1': ['¿Qué dice primero en la llamada?', 'Explicar que los viernes la cocina está muy ocupada', 'Agradecer la llamada, disculparse y preguntar cómo se encuentra ahora', 'Pedirle que presente la queja por escrito', 'Ofrecer una comida gratis antes de que diga nada más', 'Empiece por el cliente: reconozca lo ocurrido, discúlpese y compruebe que está bien antes que nada.'],
      'cf-st2-2': ['¿Qué comprueba antes de devolverle la llamada?', 'Si la nota de alergia de la reserva llegó al camarero y a la comanda de cocina', 'Qué camarero estaba de turno, para sancionarlo', 'Si el cliente se ha quejado antes', 'El precio del postre', 'Averigüe dónde se perdió la nota: reserva, camarero, comanda, cocina. Eso es lo que evita que vuelva a pasar.'],
      'cf-st2-3': ['¿Qué registra?', 'Nada, porque el cliente no necesitó atención médica', 'Solo una nota en el sistema de reservas', 'Un informe de incidente con la nota de la reserva, lo que se sirvió, lo que dijo el cliente y lo que usted averiguó', 'Un recordatorio para tener cuidado la próxima vez', 'Una reacción es un incidente aunque sea leve. Regístrela por completo para poder corregir el fallo del proceso.'],
      'cf-st3-1': ['La pizarra aún muestra la sopa de ayer. ¿Qué hace?', 'Abrir a la hora y decir al personal que lo comente si alguien pregunta', 'Actualizar la información de alérgenos antes de sentar al primer cliente', 'Quitar la sopa de la carta durante la semana', 'Esperar a que el jefe de cocina la actualice después del servicio', 'La información de alérgenos debe coincidir con lo que se sirve desde el primer cubierto. Actualícela antes de abrir.'],
      'cf-st3-2': ['¿Quién debe saber lo de la nueva mezcla de harinas?', 'Solo el pastelero', 'Solo los camareros del turno de comidas', 'La cocina y la sala, con los alérgenos que contiene', 'Nadie, si no tiene gluten', 'Todos los que preparan o sirven el pan necesitan conocer los alérgenos de la nueva mezcla, sea cual sea.'],
      'cf-lq-1': ['¿Qué es lo primero que puede hacer un líder para fomentar nuevas ideas en un equipo?', 'Pedir ideas solo a las personas con más experiencia', 'Hacer que sea seguro hablar, también cuando una idea falla', 'Premiar solo las ideas que funcionan', 'Fijar un objetivo de ideas al mes', 'Las personas comparten ideas cuando saben que una idea fallida no contará en su contra.'],
      'cf-lq-2': ['Un miembro del equipo propone un cambio que usted cree que no funcionará. ¿Qué ayuda más a la innovación?', 'Explicar por qué fallará y seguir adelante', 'Ignorarlo hasta que vuelva a plantearlo', 'Preguntar qué problema resuelve y hacer una pequeña prueba', 'Pasárselo a otro equipo', 'Una pequeña prueba cuesta poco y dice más que una opinión, incluida la suya.'],
    },
    tests: {
      2: ['Un cliente llama por una nota de alergia que se pasó por alto', 'Es el responsable de turno. Un cliente llama la mañana después de su cena. Dice que anotó su alergia al sésamo en la reserva, pero nadie lo mencionó en la mesa y su postre llevaba un crumble de sésamo. Se encontró mal, pero no necesitó ayuda. Escuche la llamada y después decida cómo responde y qué comprueba.'],
      3: ['Revisar la pizarra de alérgenos antes del servicio', 'Está abriendo el restaurante para la comida. Mire la información de alérgenos expuesta. La carta ha cambiado esta mañana: la sopa ahora lleva apio y el pan se hace con una nueva mezcla de harinas. Decida qué debe pasar antes de sentar al primer cliente.'],
    },
    a: {
      mc: ['¿Cuál de estos es uno de los 14 alérgenos que deben declararse en una carta en el Reino Unido?', ['Arroz', 'Apio', 'Patata', 'Pollo'], 'El apio es uno de los 14 alérgenos indicados, junto con los frutos secos, la leche, los huevos, el pescado y otros.'],
      short: '¿Cómo le diría a un cliente que un plato no se puede preparar de forma segura para su alergia?',
      exercise: 'Suba su matriz de alérgenos para la carta de esta semana',
      poll: ['¿Le ha resultado útil este curso?', ['Muy útil', 'Algo útil', 'Nada útil']],
    },
  },
}

for (const [code, pack] of Object.entries(MORE)) {
  for (const [id, row] of Object.entries(pack.q)) (T[id] ??= {})[code] = row
  for (const [n, row] of Object.entries(pack.tests)) (TEST_T[Number(n)] ??= {})[code] = row
}

/* The course assessments carry no id, so the English prompt picks the translation. */
const ASSESSMENT_KEY: Record<string, keyof Pack['a']> = {
  'Which of these is one of the 14 allergens that must be declared on a UK menu?': 'mc',
  'How would you tell a guest that a dish cannot be made safe for their allergy?': 'short',
  "Upload your allergen matrix for this week's menu": 'exercise',
  'Was this course useful for you?': 'poll',
}

/** True when this assessment has a translation for the language. */
export const hasAssessmentTranslation = (a: FeedAssessment, code: string) =>
  !!MORE[code] && !!ASSESSMENT_KEY[a.prompt]

/** The assessment in the content language, or as written when there is no translation. */
export function translateAssessment(a: FeedAssessment, code: string): FeedAssessment {
  const pack = MORE[code]?.a
  const key = ASSESSMENT_KEY[a.prompt]
  if (!pack || !key) return a
  if (a.type === 'multiple-choice' && key === 'mc') return { ...a, prompt: pack.mc[0], options: pack.mc[1], explanation: pack.mc[2] }
  if (a.type === 'poll' && key === 'poll') return { ...a, prompt: pack.poll[0], options: pack.poll[1] }
  if (a.type === 'short-text' && key === 'short') return { ...a, prompt: pack.short }
  if (a.type === 'exercise' && key === 'exercise') return { ...a, prompt: pack.exercise }
  return a
}
