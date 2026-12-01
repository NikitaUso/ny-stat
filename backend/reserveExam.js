import { validateGeneratedExam } from './examValidation.js';

// Each row pairs the question with its answer, explanation and three distractors.
const questions = [
  ['Population', 'Ett bibliotek vill beskriva alla sina låntagare och intervjuar var tionde på medlemslistan.', 'Vilka utgör populationen i studien?', 'Alla bibliotekets låntagare', 'Populationen omfattar samtliga personer som undersökningen avser.', 'De intervjuade låntagarna', 'De anställda på biblioteket', 'Alla invånare i kommunen'],
  ['Mätskala', 'En kommun kodar stadsdelarna Centrum, Norr och Öster med talen 1, 2 och 3.', 'Vilken mätskala har variabeln stadsdel?', 'Nominalskala', 'Siffrorna betecknar olika kategorier utan inbördes ordning.', 'Ordinalskala', 'Intervallskala', 'Kvotskala'],
  ['R-kod', 'Två busshållplatser jämförs med hjälp av observationer av väntetider.', 'Vad beräknar den här R-koden?', 'Medianväntetiden separat för varje hållplats', 'median används inom varje grupp som anges av hallplats.', 'Medelväntetiden för båda hållplatserna tillsammans', 'Variansen inom varje hållplats', 'Skillnaden mellan de två längsta väntetiderna'],
  ['Standardavvikelse', 'Bland vuxna på två arbetsplatser är medellängden densamma. Standardavvikelsen är större på arbetsplats A.', 'Vilken slutsats stöds av uppgifterna?', 'Längderna har större spridning kring medelvärdet på A', 'Standardavvikelsen mäter spridningen kring medelvärdet inom gruppen.', 'Den längsta personen måste arbeta på A', 'Alla på A är längre än alla på B', 'På A måste medianen vara högre'],
  ['Vägt medelvärde', 'Ett företag har två olika stora avdelningar och känner till medellönen på vardera avdelningen.', 'Vad mer behövs för att bestämma företagets medellön?', 'Antalet anställda på varje avdelning', 'Antalet anställda bestämmer hur mycket varje avdelnings medellön väger.', 'Högsta lönen på varje avdelning', 'Medianlönen på varje avdelning', 'Variationsbredden på varje avdelning'],
  ['Diskret variabel', 'En mottagning registrerar uppgifter om varje besök under en månad.', 'Vilken av följande variabler är ett antal?', 'Antal tidigare besök', 'Antalet besök räknas i hela tal.', 'Besökets längd i minuter', 'Patientens kroppstemperatur', 'Patientens längd i meter'],
  ['Sannolikhet', 'På en station räknas antalet inställda avgångar under en dag.', 'Vilka utfall ingår i händelsen ”högst en inställd avgång”?', 'Noll eller en', 'Högst en inkluderar alla möjliga antal upp till och med ett.', 'Exakt en', 'En eller fler', 'Exakt noll'],
  ['R-utskrift', 'En analytiker skattar ett linjärt samband mellan maskintid i timmar och förbrukning i kWh.', 'Hur tolkas koefficienten för timmar i utskriften?', 'En extra timme motsvarar 2,4 kWh högre förväntad förbrukning', 'Lutningen anges i kWh per timme och har positivt tecken.', 'En extra kWh motsvarar alltid 2,4 fler timmar', 'Förbrukningen är exakt 2,4 kWh vid noll timmar', 'Modellen förklarar 2,4 procent av variationen'],
  ['Extremvärde', 'Den största hyran i en lista med 51 olika hyror korrigeras uppåt. Alla andra hyror är oförändrade.', 'Vilket mått behåller säkert sitt värde?', 'Medianen', 'Den mittersta hyrans plats och värde är desamma efter korrigeringen.', 'Medelvärdet', 'Variationsbredden', 'Maximivärdet'],
  ['Konfidensintervall', 'Ett tvåsidigt 95-procentigt konfidensintervall för en medelskillnad är −3 till 7 minuter.', 'Vilket påstående om populationsskillnaden stöds av intervallet?', 'En skillnad på noll är förenlig med resultatet', 'Noll ingår i intervallet för medelskillnaden.', 'Skillnaden är med säkerhet positiv', 'Alla individers skillnader ligger mellan −3 och 7', 'Gruppernas medelvärden är bevisat identiska'],
  ['Urvalsmetod', 'En högskola delar först in studenter efter program och drar sedan ett slumpmässigt urval inom varje program.', 'Vilken urvalsmetod används här?', 'Stratifierat slumpmässigt urval', 'Högskolan tar ett slumpurval inom varje fördefinierad grupp.', 'Bekvämlighetsurval', 'Klusterurval av hela program', 'Självselektion via en öppen enkät'],
  ['Kvartilavstånd', 'En butik sammanfattar leveranstider med kvartiler.', 'Vad beskriver skillnaden mellan tredje och första kvartilen?', 'Bredden på intervallet för de mittersta 50 procenten', 'Första och tredje kvartilen avgränsar den mittersta halvan av fördelningen.', 'Avståndet mellan minsta och största värdet', 'Genomsnittlig leveranstid', 'Antalet leveranser över medianen'],
  ['R-kod och utskrift', 'En kursledning registrerar om deltagarna valde distans- eller campusundervisning.', 'Vad representerar talet 18 i utskriften?', 'Antalet observationer med studieformen distans', 'table räknar observationer per kategori. Värdet under Distans är 18.', 'Distansdeltagarnas medelålder', 'Distansdeltagarnas andel i procent', 'Det sammanlagda antalet deltagare'],
  ['Väntevärde', 'Ett lotteri har många möjliga nettovinster för en spelare.', 'Vad beskriver nettovinstens väntevärde?', 'Genomsnittet på lång sikt vid upprepningar med samma sannolikheter', 'Väntevärdet väger varje möjlig nettovinst med dess sannolikhet.', 'Vinsten som varje spelare får', 'Den högsta möjliga nettovinsten', 'Alltid den mest sannolika vinsten'],
  ['Histogram', 'En analytiker vill visa hur uppmätta restider fördelar sig och grupperar tiderna i lika breda intervall.', 'Vilken graf visar hur många restider som faller i varje intervall?', 'Ett frekvenshistogram', 'Varje stapel i ett frekvenshistogram visar antalet observationer i intervallet.', 'Ett spridningsdiagram över två mätvariabler', 'En graf över kumulativ andel', 'En lådfigur med enbart femtalssammanfattningen'],
];

const materials = {
  2: ['code', { code: 'tapply(vantetid, hallplats, median)' }],
  7: ['output', { output: 'Modell för förbrukning (kWh)\nCoefficients:\n             Estimate\n(Intercept)      8.00\ntimmar           2.40' }],
  12: ['code_output', { code: 'table(studieform)', output: 'Campus Distans\n    12      18' }],
};

function part(label, prompt, evidence) {
  return {
    id: label, label, prompt, responseType: 'text', points: evidence.length,
    solution: evidence.join(' '),
    rubric: evidence.map((item, index) => ({
      id: label + (index + 1), description: item, expectedEvidence: item, points: 1,
    })),
  };
}

export function reserveExam(random) {
  const r = (Math.floor(random() * 40) + 35) / 100;
  const multipleChoice = questions.map(([topic, scenario, prompt, answer, solution, ...others], index) => ({
    id: 'mcq-' + String(index + 1).padStart(2, '0'), type: 'interpretation', topic,
    scenario: 'Fiktiv studie. ' + scenario, prompt, data: [], solution, correctOptionId: 'a',
    options: [answer, ...others].map((text, i) => ({ id: 'abcd'[i], text, why: solution })),
  }));
  const longTasks = [
    { topic: 'Bortfall', scenario: 'En fiktiv arbetsmiljöstudie skickar samma enkät till alla anställda vid ett sjukhus. Nattpersonalen svarar betydligt mer sällan än dagpersonalen.', subparts: [
      part('a', 'Vilken grupp avser arbetsmiljöstudien att beskriva?', ['Alla anställda vid det undersökta sjukhuset ingår i målpopulationen.']),
      part('b', 'Förklara hur svarsmönstret kan påverka slutsatsen om trivsel.', ['Nattpersonalen blir underrepresenterad bland dem som svarar.', 'Om gruppernas trivsel skiljer sig kan den samlade uppskattningen bli sned.']),
      part('c', 'Föreslå en riktad insats för att förbättra datainsamlingen och förklara hur den hjälper.', ['Föreslår en genomförbar insats för att nå nattpersonal, exempelvis svarstid under nattpasset.', 'Förklarar hur insatsen gör det lättare för underrepresenterade anställda att delta.']),
    ] },
    { topic: 'Pearsons korrelation', scenario: 'I en fiktiv observationsstudie mäts övningstid och provpoäng hos samma studenter. Varje student bidrar med ett mätpar.', subparts: [
      part('a', 'Vilket samband undersöker koden?', ['Det linjära sambandet mellan övningstid och provpoäng.']),
      part('b', 'Ange värdet och förklara vad tecknet betyder i stickprovet.', ['Anger korrelationen som ' + r.toFixed(2).replace('.', ',') + ' eller likvärdigt.', 'Längre övningstid tenderar att höra ihop med högre provpoäng.']),
      part('c', 'En lärare hävdar att mer övning skulle höja poängen. Kan läraren dra den slutsatsen här? Motivera.', ['Korrelationen ensam visar inte att mer övning orsakar högre poäng.', 'Ger ett relevant skäl, exempelvis att förkunskaper kan påverka både övningstid och poäng eller att studien saknar randomisering.']),
    ] },
    { topic: 'Standardfel', scenario: 'En fiktiv undersökning skattar befolkningens medelrestid med ett enkelt slumpmässigt urval. En andra undersökning planeras med samma metod.', subparts: [
      part('a', 'Vad beskriver standardfelet för den skattade medelrestiden?', ['Spridningen hos stickprovsmedelvärden vid upprepade urval av samma storlek.']),
      part('b', 'Hur påverkas standardfelet om urvalet blir större? Anta oberoende observationer och samma populationsspridning. Motivera.', ['Standardfelet minskar.', 'Medelvärden från större slumpurval varierar mindre mellan urval, eller anger sambandet med ett genom roten ur urvalsstorleken.']),
      part('c', 'I båda undersökningarna avrundar ett mätinstrument systematiskt alla tider uppåt till närmaste timme. Vad händer med detta problem vid större urval?', ['Det systematiska mätfelet kvarstår även med ett större urval.', 'Fler observationer kan öka precisionen men korrigerar inte att tiderna systematiskt överskattas.']),
    ] },
  ].map((task, i) => ({ ...task, id: 'long-0' + (i + 1), data: [] }));
  const questionBlueprint = multipleChoice.map((q, index) => {
    if (!materials[index]) return q;
    const [rRole, rMaterial] = materials[index];
    return { ...q, rTemplateId: 'reserve-' + index, rRole, rMaterial, expectedAnswer: q.options[0].text };
  });
  const taskBlueprint = longTasks.map((task, i) => i === 1 ? {
    ...task, rTemplateId: 'reserve-cor', rMaterial: {
      code: 'cor(ovningstimmar, provpoang)', output: '[1] ' + r.toFixed(2),
    },
  } : task);
  return validateGeneratedExam({ multipleChoice, longTasks }, { questionBlueprint, longTasks: taskBlueprint });
}
