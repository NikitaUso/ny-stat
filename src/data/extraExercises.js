export const exerciseModes = [
  { id: 'find-error', title: 'Hitta felet', description: 'Upptäck vanliga feltolkningar av statistiska resultat.' },
  { id: 'choose-method', title: 'Välj metod', description: 'Välj analysmetod och hitta den avgörande ledtråden.' },
  { id: 'interpret-result', title: 'Tolka resultat', description: 'Läs av resultat och formulera en kort slutsats.' },
  { id: 'interpret-r-output', title: 'Tolka R-utskrifter', description: 'Dra slutsatser enbart från färdiga R-utskrifter.' },
  { id: 'build-formula', title: 'Bygg formeln', description: 'Placera symboler i rätt delar av en statistisk formel.' },
  { id: 'step-calculation', title: 'Räkna stegvis', description: 'Lös en beräkning ett delsteg i taget.' },
  { id: 'click-chart', title: 'Klicka i diagrammet', description: 'Hitta rätt del av ett diagram genom att klicka.' },
  { id: 'sort-groups', title: 'Sortera i grupper', description: 'Sortera variabler, symboler och exempel i kategorier.' },
  { id: 'predict-test', title: 'Förutsäg och testa', description: 'Gissa först och undersök sedan effekten med ett reglage.' },
];

export const findErrorTasks = [
  {
    id: 'error-p-value',
    prompt: 'En student tolkar ett hypotesprövningstest.',
    fragments: [
      { id: 'start', text: 'Ett p-värde på 0,03 betyder att ' },
      { id: 'error', text: 'sannolikheten att nollhypotesen är sann är 3 %', isError: true },
      { id: 'end', text: '.' },
    ],
    replacements: [
      { id: 'p-correct', text: 'om nollhypotesen är sann är sannolikheten 3 % att få ett minst lika extremt resultat', correct: true },
      { id: 'p-alt-1', text: 'nollhypotesen är sann i 97 % av alla stickprov' },
      { id: 'p-alt-2', text: 'alternativhypotesen har 97 % sannolikhet att vara sann' },
    ],
    correction: 'Ett p-värde på 0,03 betyder att om nollhypotesen är sann är sannolikheten 3 % att få ett minst lika extremt resultat.',
    explanation: 'P-värdet är sannolikheten för data minst lika extrema som de observerade, givet att nollhypotesen och testets antaganden gäller. Det är inte sannolikheten att hypotesen är sann.',
  },
  {
    id: 'error-r-squared',
    prompt: 'En rapport beskriver en regressionsmodell med R² = 0,64.',
    fragments: [
      { id: 'start', text: 'R² = 0,64 betyder att ' },
      { id: 'error', text: '64 % av individerna beskrivs korrekt av modellen', isError: true },
      { id: 'end', text: '.' },
    ],
    replacements: [
      { id: 'r2-correct', text: 'modellen förklarar 64 % av variationen i Y i det analyserade materialet', correct: true },
      { id: 'r2-alt-1', text: 'modellen gör rätt förutsägelse för 64 % av individerna' },
      { id: 'r2-alt-2', text: 'X orsakar 64 % av förändringen i Y' },
    ],
    correction: 'R² = 0,64 betyder att modellen förklarar 64 % av variationen i Y i det analyserade materialet.',
    explanation: 'R² beskriver andelen variation i utfallsvariabeln som modellen förklarar. Det är varken träffsäkerhet per individ eller bevis för orsakssamband.',
  },
  {
    id: 'error-correlation',
    prompt: 'En studie hittar en stark positiv korrelation mellan två variabler.',
    fragments: [
      { id: 'start', text: 'Den starka korrelationen visar att ' },
      { id: 'error', text: 'den ena variabeln orsakar den andra', isError: true },
      { id: 'end', text: '.' },
    ],
    replacements: [
      { id: 'corr-correct', text: 'variablerna samvarierar linjärt, men sambandet visar inte i sig vad som orsakar vad', correct: true },
      { id: 'corr-alt-1', text: 'den ena variabeln måste komma före den andra i tiden' },
      { id: 'corr-alt-2', text: 'det inte finns några andra möjliga förklaringar till sambandet' },
    ],
    correction: 'Den starka korrelationen visar att variablerna samvarierar linjärt, men sambandet visar inte i sig vad som orsakar vad.',
    explanation: 'Korrelation beskriver riktning och styrka i ett linjärt samband. Orsak kräver ytterligare stöd, till exempel en lämplig studiedesign.',
  },
  {
    id: 'error-confidence-interval',
    prompt: 'En forskare beräknar ett 95-procentigt konfidensintervall för populationens medelvärde.',
    fragments: [
      { id: 'start', text: 'Det beräknade intervallet betyder att ' },
      { id: 'error', text: 'det är 95 % sannolikhet att det sanna medelvärdet ligger i just detta intervall', isError: true },
      { id: 'end', text: '.' },
    ],
    replacements: [
      { id: 'ci-correct', text: 'om vi upprepar metoden många gånger kommer ungefär 95 % av intervallen att täcka det sanna medelvärdet', correct: true },
      { id: 'ci-alt-1', text: '95 % av observationerna ligger i intervallet' },
      { id: 'ci-alt-2', text: 'det sanna medelvärdet ändras så att det hamnar i intervallet 95 % av tiden' },
    ],
    correction: 'Om vi upprepar metoden många gånger kommer ungefär 95 % av de beräknade intervallen att täcka det sanna medelvärdet.',
    explanation: 'I den vanliga frekventistiska tolkningen är populationens medelvärde fast. Konfidensgraden beskriver hur metoden fungerar över upprepade stickprov.',
  },
  {
    id: 'error-standard-deviation',
    prompt: 'Ett stickprov har standardavvikelsen s = 12.',
    fragments: [
      { id: 'start', text: 'Värdet s = 12 visar att ' },
      { id: 'error', text: 'standardfelet för medelvärdet är 12', isError: true },
      { id: 'end', text: '.' },
    ],
    replacements: [
      { id: 'sd-correct', text: 'observationerna i stickprovet har en spridning på ungefär 12 enheter kring medelvärdet', correct: true },
      { id: 'sd-alt-1', text: 'stickprovsmedelvärdet varierar 12 enheter mellan stickprov' },
      { id: 'sd-alt-2', text: '12 % av observationerna ligger exakt vid medelvärdet' },
    ],
    correction: 'Värdet s = 12 beskriver observationernas spridning kring stickprovsmedelvärdet.',
    explanation: 'Standardavvikelsen beskriver spridning bland observationerna. Standardfelet beskriver i stället osäkerheten i en skattning, exempelvis medelvärdet.',
  },
  {
    id: 'error-standard-error',
    prompt: 'En student tolkar standardfelet för ett medelvärde.',
    fragments: [
      { id: 'start', text: 'Ett standardfel på 2 betyder att ' },
      { id: 'error', text: 'enskilda observationer vanligtvis ligger 2 enheter från medelvärdet', isError: true },
      { id: 'end', text: '.' },
    ],
    replacements: [
      { id: 'se-correct', text: 'stickprovsmedelvärdet typiskt varierar ungefär 2 enheter mellan stickprov', correct: true },
      { id: 'se-alt-1', text: 'populationens standardavvikelse är exakt 2' },
      { id: 'se-alt-2', text: '2 % av observationerna har felregistrerats' },
    ],
    correction: 'Ett standardfel på 2 beskriver hur mycket stickprovsmedelvärdet typiskt varierar mellan stickprov.',
    explanation: 'Standardfelet gäller skattningens variation mellan stickprov, medan standardavvikelsen beskriver variationen bland enskilda observationer.',
  },
];

export const methodOptions = [
  { id: 'paired-t', label: 'Parat t-test' },
  { id: 'independent-t', label: 'Oberoende t-test' },
  { id: 'chi-square', label: 'Chi-två-test för oberoende' },
  { id: 'pearson', label: 'Pearsonkorrelation' },
  { id: 'regression', label: 'Enkel linjär regression' },
  { id: 'one-sample-t', label: 'Ettstickprovs t-test' },
];

export function shuffleExerciseTaskOptions(task, random = Math.random) {
  const shuffle = items => {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  };
  const shuffledTask = { ...task };

  for (const key of ['replacements', 'clueOptions', 'wordOptions', 'predictionOptions', 'options', 'symbols', 'cards', 'categories']) {
    if (Array.isArray(task[key])) shuffledTask[key] = shuffle(task[key]);
  }
  if (Array.isArray(task.methodOptions) || task.methodId) {
    shuffledTask.methodOptions = shuffle(task.methodOptions ?? methodOptions);
  }
  if (Array.isArray(task.steps)) {
    shuffledTask.steps = task.steps.map(step => ({
      ...step,
      ...(Array.isArray(step.options) ? { options: shuffle(step.options) } : {}),
    }));
  }

  return shuffledTask;
}

export const chooseMethodTasks = [
  {
    id: 'method-paired',
    prompt: 'Samma 20 anställda skattar sin stress på en numerisk skala före och efter en förändring. Forskaren vill jämföra medelvärdena.',
    methodId: 'paired-t',
    clueOptions: [
      { id: 'same-people', text: 'Samma personer mäts två gånger', correct: true },
      { id: 'numeric-scale', text: 'Stress mäts på en numerisk skala' },
      { id: 'mean-goal', text: 'Forskaren vill jämföra medelvärden' },
    ],
    explanation: 'Mätningarna hör ihop eftersom samma personer ingår före och efter. Därför analyseras skillnaderna inom par med ett parat t-test.',
  },
  {
    id: 'method-independent',
    prompt: 'En forskare jämför medelpoängen på ett prov mellan två klasser med olika elever. Varje elev finns bara i en klass.',
    methodId: 'independent-t',
    clueOptions: [
      { id: 'two-groups', text: 'Två separata grupper av elever jämförs', correct: true },
      { id: 'one-class', text: 'Resultatet är en provpoäng' },
      { id: 'same-test', text: 'Båda klasserna gör samma prov' },
    ],
    explanation: 'Utfallet är numeriskt och medelvärdena jämförs mellan två oberoende grupper.',
  },
  {
    id: 'method-chi-square',
    prompt: 'En enkät undersöker om anställningsform (fast eller tillfällig) hänger samman med medlemskap i facket (ja eller nej). Varje person svarar en gång.',
    methodId: 'chi-square',
    clueOptions: [
      { id: 'two-categorical', text: 'Båda variablerna är kategoriska', correct: true },
      { id: 'one-response', text: 'Varje person svarar en gång' },
      { id: 'work-topic', text: 'Enkäten handlar om anställning' },
    ],
    explanation: 'Chi-två-test för oberoende prövar samband mellan två kategoriska variabler i en korstabell.',
  },
  {
    id: 'method-pearson',
    prompt: 'Forskaren vill beskriva styrkan och riktningen i det linjära sambandet mellan arbetade timmar och stresspoäng. Någon förutsägelsemodell ska inte byggas.',
    methodId: 'pearson',
    clueOptions: [
      { id: 'strength-direction', text: 'Målet är att beskriva styrka och riktning i ett linjärt samband', correct: true },
      { id: 'numeric-vars', text: 'Båda variablerna är numeriska' },
      { id: 'no-prediction', text: 'Ingen förutsägelsemodell ska byggas' },
    ],
    explanation: 'Pearsonkorrelation sammanfattar riktning och styrka i ett linjärt samband. Syftet är inte att förutsäga Y från X.',
  },
  {
    id: 'method-regression',
    prompt: 'En arbetsmiljöstudie vill använda arbetstid för att förutsäga stresspoäng och uppskatta hur mycket den förväntade stresspoängen ändras per extra arbetstimme.',
    methodId: 'regression',
    clueOptions: [
      { id: 'predict-y', text: 'Stresspoäng ska förutsägas utifrån arbetstid', correct: true },
      { id: 'two-numeric', text: 'Variablerna är numeriska' },
      { id: 'one-hour', text: 'Arbetstid anges i timmar' },
    ],
    explanation: 'En enkel linjär regression modellerar ett numeriskt utfall Y utifrån en förklarande variabel X och kan användas för förutsägelser.',
  },
  {
    id: 'method-one-sample',
    prompt: 'Ett stickprov av 32 paket har en uppmätt medelvikt. Forskaren vill pröva om populationens medelvikt skiljer sig från märkningen 500 gram.',
    methodId: 'one-sample-t',
    clueOptions: [
      { id: 'against-value', text: 'Ett stickprovsmedelvärde jämförs med ett angivet värde', correct: true },
      { id: 'one-sample', text: 'Paket från ett stickprov vägs' },
      { id: 'weight-unit', text: 'Vikten mäts i gram' },
    ],
    explanation: 'Ett ettstickprovs t-test jämför ett stickprovsmedelvärde med ett angivet populationsvärde.',
  },
];

export const interpretResultTasks = [
  {
    id: 'interpret-r2',
    prompt: 'Tolka modellens förklaringsgrad.',
    resultRows: [['R²', '0,18'], ['Utfall Y', 'Stresspoäng']],
    numberBefore: 'Modellen förklarar',
    numberAfter: 'av variationen i',
    numberAnswer: 18,
    numberUnit: '%',
    wordBefore: 'Välj variabel:',
    wordOptions: [{ id: 'stress', label: 'stresspoäng' }, { id: 'hours', label: 'arbetstid' }, { id: 'people', label: 'individer' }],
    wordAnswer: 'stress',
    explanation: 'R² = 0,18 betyder att modellen förklarar 18 % av variationen i stresspoäng i materialet.',
  },
  {
    id: 'interpret-slope',
    prompt: 'Tolka lutningen i regressionen.',
    resultRows: [['Lutning b', '1,5'], ['X', 'Arbetstimmar'], ['Y', 'Stresspoäng']],
    numberBefore: 'För varje extra arbetstimme förutsäger modellen att stresspoängen',
    numberAfter: '',
    numberAnswer: 1.5,
    numberUnit: 'poäng',
    wordBefore: 'Välj riktning:',
    wordOptions: [{ id: 'increase', label: 'ökar' }, { id: 'decrease', label: 'minskar' }, { id: 'none', label: 'inte förändras' }],
    wordAnswer: 'increase',
    explanation: 'Lutningen 1,5 är positiv: modellen förutsäger att stresspoängen ökar med 1,5 poäng per extra arbetstimme.',
  },
  {
    id: 'interpret-p-value',
    prompt: 'Tolka testresultatet vid signifikansnivån 0,05.',
    resultRows: [['Test', 't-test'], ['p-värde', '0,04'], ['α', '0,05']],
    numberBefore: 'p-värdet är',
    numberAfter: '. Vid α = 0,05 är resultatet',
    numberAnswer: 0.04,
    numberUnit: '',
    wordBefore: 'Välj slutsats:',
    wordOptions: [{ id: 'significant', label: 'statistiskt signifikant' }, { id: 'not-significant', label: 'inte statistiskt signifikant' }],
    wordAnswer: 'significant',
    explanation: 'Eftersom p = 0,04 är mindre än α = 0,05 förkastas nollhypotesen på femprocentsnivån, under testets antaganden.',
  },
  {
    id: 'interpret-ci',
    prompt: 'Ett 95-procentigt konfidensintervall gäller skillnaden mellan två populationsmedelvärden.',
    resultRows: [['Skattad skillnad', '1,5'], ['95 % KI', '−1,0 till 4,0']],
    numberBefore: 'Nollvärdet',
    numberAfter: 'det 95-procentiga intervallet. Därför är resultatet',
    numberAnswer: 0,
    numberUnit: '',
    wordBefore: 'Välj tolkning:',
    wordOptions: [{ id: 'includes', label: 'inte statistiskt signifikant på 5 %-nivån' }, { id: 'excludes', label: 'statistiskt signifikant på 5 %-nivån' }],
    wordAnswer: 'includes',
    explanation: 'Intervallet −1,0 till 4,0 innehåller noll. En skillnad på noll är därför förenlig med intervallet och testet är inte signifikant på 5 %-nivån.',
  },
  {
    id: 'interpret-row-percent',
    prompt: 'Tolka andelen i rad A. Tabellen visar antal svar.',
    resultRows: [['Rad A: ja', '18'], ['Rad A: nej', '22'], ['Radsumma A', '40']],
    numberBefore: 'Radprocenten som svarat ja i rad A är',
    numberAfter: '. Välj hur stor andel detta avser:',
    numberAnswer: (18 / 40) * 100,
    numberUnit: '%',
    wordBefore: 'Andelen gäller:',
    wordOptions: [{ id: 'row-a', label: 'personerna i rad A' }, { id: 'all', label: 'alla i hela urvalet' }, { id: 'yes-only', label: 'alla som svarade ja' }],
    wordAnswer: 'row-a',
    explanation: 'Radprocenten beräknas inom raden: 18 / 40 × 100 = 45 %. Den beskriver andelen ja-svar bland personerna i rad A.',
  },
  {
    id: 'interpret-negative-slope',
    prompt: 'Tolka lutningen i en modell för pendlingsminuter och arbetstillfredsställelse.',
    resultRows: [['Lutning b', '−0,8'], ['X', 'Pendlingsminuter'], ['Y', 'Tillfredsställelse']],
    numberBefore: 'Per extra pendlingsminut förutsäger modellen att tillfredsställelsen',
    numberAfter: '',
    numberAnswer: 0.8,
    numberUnit: 'poäng',
    wordBefore: 'Välj riktning:',
    wordOptions: [{ id: 'decrease', label: 'minskar' }, { id: 'increase', label: 'ökar' }, { id: 'none', label: 'inte förändras' }],
    wordAnswer: 'decrease',
    explanation: 'Lutningen är −0,8. När X ökar med en enhet minskar modellens förväntade Y med 0,8 poäng.',
  },
];

const rentRegressionOutput = `Call:
lm(formula = hyra_kr ~ avstand_km, data = lagenheter)

Residuals:
    Min      1Q  Median      3Q     Max
-4200.0 -1100.0     0.0  1050.0  3900.0

Coefficients:
             Estimate Std. Error t value Pr(>|t|)
(Intercept)  12400.0      520.0   23.85  < 2e-16
avstand_km    -145.0       20.0   -7.25  2.2e-09

Residual standard error: 1800 on 48 degrees of freedom
Multiple R-squared:  0.52,    Adjusted R-squared:  0.51
F-statistic: 52.56 on 1 and 48 DF,  p-value: 2.2e-09`;

export const rOutputTasks = [
  {
    id: 'r-output-paired-t',
    prompt: 'I en fiktiv studie mättes samma personers stress före och efter en kurs. En högre poäng betyder mer stress. Vad stöder utskriften?',
    output: `Paired t-test

data:  stress_efter and stress_fore
t = -2.65, df = 19, p-value = 0.0157
alternative hypothesis: true mean difference is not equal to 0
95 percent confidence interval:
 -2.3 -0.3
sample estimates:
mean difference
           -1.3`,
    options: [
      { id: 'decrease', label: 'Den genomsnittliga stresspoängen var lägre efter kursen; utskriften visar inte att kursen orsakade minskningen.' },
      { id: 'increase', label: 'Den genomsnittliga stresspoängen var högre efter kursen eftersom t-värdet är negativt.' },
      { id: 'causal', label: 'Kursen orsakade minskad stress hos varje deltagare.' },
      { id: 'null-probability', label: 'Nollhypotesen har 1,57 % sannolikhet att vara sann.' },
    ],
    answerId: 'decrease',
    explanation: 'Medelskillnaden efter minus före är −1,3 och intervallet ligger under noll. Det stöder en lägre genomsnittlig stresspoäng efter kursen, men ett test visar inte i sig att kursen orsakade förändringen.',
  },
  {
    id: 'r-output-welch-t',
    prompt: 'En fiktiv studie jämför restid i minuter mellan två grupper av olika personer. Vid α = 0,05, vilken slutsats stöds?',
    output: `Welch Two Sample t-test

data:  restid_min by satt
t = 1.80, df = 38.2, p-value = 0.079
alternative hypothesis: true difference in means between group Buss and group Cykel is not equal to 0
95 percent confidence interval:
 -0.3  5.2
sample estimates:
mean in group Buss mean in group Cykel
             31.4              28.9`,
    options: [
      { id: 'do-not-reject', label: 'Vi förkastar inte hypotesen om lika populationsmedelvärden; det bevisar inte att medelvärdena är lika.' },
      { id: 'reject', label: 'Vi förkastar hypotesen om lika populationsmedelvärden eftersom p-värdet är större än 0,05.' },
      { id: 'equal', label: 'Gruppernas populationsmedelvärden är bevisat lika.' },
      { id: 'buss-certain', label: 'Buss ger längre restid för varje person eftersom stickprovsmedelvärdet är större.' },
    ],
    answerId: 'do-not-reject',
    explanation: 'p = 0,079 är större än 0,05 och intervallet innehåller noll. Vi förkastar därför inte nollhypotesen, men resultatet bevisar inte att gruppernas populationsmedelvärden är lika.',
  },
  {
    id: 'r-output-chi-square',
    prompt: 'En fiktiv studie undersöker om studieform och resultatkategori hänger ihop. Vad säger chi-två-utskriften?',
    output: `             resultat
studieform    Godkänd Underkänd
  Distans          26        14
  På plats         19        31

Pearson's Chi-squared test

data:  tabell
X-squared = 6.48, df = 1, p-value = 0.0109`,
    options: [
      { id: 'association', label: 'Resultatet stöder ett samband mellan studieform och resultatkategori, men visar inte orsak eller sambandets styrka.' },
      { id: 'causation', label: 'Studieformen orsakar skillnader i resultatkategori.' },
      { id: 'strength', label: 'Testvärdet 6,48 visar att sambandet är starkt.' },
      { id: 'independent', label: 'Resultatet stöder att studieform och resultatkategori är oberoende.' },
    ],
    answerId: 'association',
    explanation: 'p = 0,0109 är mindre än 0,05 och ger stöd för ett samband mellan de kategoriska variablerna. Chi-två-testet anger inte i sig sambandsstyrka eller orsak.',
  },
  {
    id: 'r-output-correlation',
    prompt: 'I en fiktiv studie registrerades övningstimmar och provpoäng. Hur ska korrelationsutskriften tolkas?',
    output: `[1] 0.68`,
    options: [
      { id: 'positive-correlation', label: 'Det finns ett positivt, ganska tydligt linjärt samband i stickprovet; det visar inte att övning orsakar högre poäng.' },
      { id: 'slope', label: 'Varje extra övningstimme ökar provpoängen med 0,68 poäng.' },
      { id: 'r-squared', label: 'Övningstimmar förklarar 68 % av variationen i provpoäng.' },
      { id: 'causal-correlation', label: 'Övning orsakar högre provpoäng eftersom korrelationen är positiv.' },
    ],
    answerId: 'positive-correlation',
    explanation: '0,68 är en positiv korrelation och beskriver riktning och styrka i det linjära sambandet. Det är varken en lutning, en förklaringsgrad eller bevis för orsakssamband.',
  },
  {
    id: 'r-output-regression-slope',
    prompt: 'En fiktiv regressionsmodell beskriver månadshyra i kronor utifrån avstånd till en station i kilometer. Vad betyder koefficienten för avstand_km?',
    output: rentRegressionOutput,
    options: [
      { id: 'slope-negative', label: 'En kilometer längre avstånd hänger enligt modellen ihop med 145 kronor lägre förväntad månadshyra.' },
      { id: 'slope-positive', label: 'En kilometer längre avstånd hänger enligt modellen ihop med 145 kronor högre förväntad månadshyra.' },
      { id: 'percent', label: 'En kilometer längre avstånd minskar månadshyran med 145 procent.' },
      { id: 'intercept', label: 'Månadshyran är 145 kronor när avståndet till stationen är noll kilometer.' },
    ],
    answerId: 'slope-negative',
    explanation: 'Koefficienten −145 är modellens lutning: för varje kilometer större avstånd minskar modellens förväntade månadshyra med 145 kronor. Det beskriver ett samband, inte nödvändigtvis en orsak.',
  },
  {
    id: 'r-output-regression-r-squared',
    prompt: 'Samma fiktiva regressionsutskrift visas. Vad betyder Multiple R-squared = 0,52?',
    output: rentRegressionOutput,
    options: [
      { id: 'variation', label: 'Modellen förklarar 52 % av variationen i månadshyra i det analyserade materialet.' },
      { id: 'accuracy', label: 'Modellen förutsäger rätt månadshyra för 52 % av lägenheterna.' },
      { id: 'causal-r2', label: 'Avstånd till stationen orsakar 52 % av varje lägenhets månadshyra.' },
      { id: 'unexplained', label: 'Modellen förklarar 48 % av variationen i månadshyra.' },
    ],
    answerId: 'variation',
    explanation: 'R² = 0,52 anger hur stor andel av variationen i månadshyra som modellen förklarar i dessa data. Det är inte andelen individuella förutsägelser som blir rätt.',
  },
];

export const formulaTasks = [
  {
    id: 'formula-sem',
    prompt: 'Bygg formeln för det uppskattade standardfelet för medelvärdet.',
    prefix: 'SE =',
    layout: 'fraction',
    slots: [{ id: 'numerator', correct: 's' }, { id: 'denominator', correct: 'sqrt-n' }],
    symbols: [{ id: 's', label: 's' }, { id: 'sqrt-n', label: '√n' }, { id: 'n', label: 'n' }, { id: 's2', label: 's²' }],
    explanation: 's är stickprovets standardavvikelse och n är antalet oberoende observationer. Därför är SE = s / √n.',
  },
  {
    id: 'formula-mean',
    prompt: 'Bygg formeln för stickprovsmedelvärdet.',
    prefix: 'x̄ =',
    layout: 'fraction',
    slots: [{ id: 'numerator', correct: 'sum-x' }, { id: 'denominator', correct: 'n' }],
    symbols: [{ id: 'sum-x', label: 'Σxᵢ' }, { id: 'n', label: 'n' }, { id: 'sqrt-n', label: '√n' }, { id: 'sum-y', label: 'Σyᵢ' }],
    explanation: 'Summera alla x-värden, Σxᵢ, och dela summan med antalet observationer n.',
  },
  {
    id: 'formula-z',
    prompt: 'Bygg formeln för z-värdet när ett stickprovsmedelvärde jämförs med μ₀.',
    prefix: 'z =',
    layout: 'fraction-difference',
    slots: [{ id: 'num-left', correct: 'xbar' }, { id: 'num-right', correct: 'mu0' }, { id: 'denominator', correct: 'se' }],
    symbols: [{ id: 'xbar', label: 'x̄' }, { id: 'mu0', label: 'μ₀' }, { id: 'se', label: 'SE' }, { id: 's', label: 's' }, { id: 'n', label: 'n' }],
    explanation: 'Täljaren är avståndet mellan stickprovsmedelvärdet x̄ och nollhypotesens värde μ₀. Dela avståndet med standardfelet SE.',
  },
  {
    id: 'formula-iqr',
    prompt: 'Bygg formeln för kvartilavståndet.',
    prefix: 'IQR =',
    layout: 'difference',
    slots: [{ id: 'left', correct: 'q3' }, { id: 'right', correct: 'q1' }],
    symbols: [{ id: 'q3', label: 'Q₃' }, { id: 'q1', label: 'Q₁' }, { id: 'q2', label: 'Q₂' }, { id: 'n', label: 'n' }],
    explanation: 'Kvartilavståndet är övre kvartilen minus nedre kvartilen: Q₃ − Q₁.',
  },
  {
    id: 'formula-residual',
    prompt: 'Bygg formeln för residualen för observation i.',
    prefix: 'eᵢ =',
    layout: 'difference',
    slots: [{ id: 'left', correct: 'observed' }, { id: 'right', correct: 'predicted' }],
    symbols: [{ id: 'observed', label: 'yᵢ' }, { id: 'predicted', label: 'ŷᵢ' }, { id: 'x', label: 'xᵢ' }, { id: 'mean', label: 'ȳ' }],
    explanation: 'Residualen är det observerade utfallet minus modellens förutsagda utfall: eᵢ = yᵢ − ŷᵢ.',
  },
  {
    id: 'formula-expected',
    prompt: 'Bygg formeln för förväntat antal i en cell i en korstabell vid oberoende.',
    prefix: 'fₑ =',
    layout: 'fraction-product',
    slots: [{ id: 'num-left', correct: 'row-total' }, { id: 'num-right', correct: 'column-total' }, { id: 'denominator', correct: 'total' }],
    symbols: [{ id: 'row-total', label: 'Radsumma' }, { id: 'column-total', label: 'Kolumnsumma' }, { id: 'total', label: 'Totalsumma' }, { id: 'observed', label: 'Observerat antal' }],
    explanation: 'Multiplicera cellens radsumma med dess kolumnsumma och dela med hela tabellens totalsumma.',
  },
];

const expectedCountTable = {
  rows: ['A', 'B'],
  columns: ['X', 'Y'],
  cells: [[10, 30], [20, 40]],
};
const expectedCountRowTotal = expectedCountTable.cells[0].reduce((sum, value) => sum + value, 0);
const expectedCountColumnTotal = expectedCountTable.cells.reduce((sum, row) => sum + row[0], 0);
const expectedCountGrandTotal = expectedCountTable.cells.flat().reduce((sum, value) => sum + value, 0);
const expectedCountValue = (expectedCountRowTotal * expectedCountColumnTotal) / expectedCountGrandTotal;

export const stepCalculationTasks = [
  {
    id: 'steps-expected-count',
    prompt: 'Räkna det förväntade antalet i cellen rad A, kolumn X under antagandet om oberoende.',
    table: expectedCountTable,
    steps: [
      { prompt: 'Vad är radsumman för rad A?', answer: expectedCountRowTotal, hint: 'Addera antalen i rad A: 10 + 30.' },
      { prompt: 'Vad är kolumnsumman för kolumn X?', answer: expectedCountColumnTotal, hint: 'Addera antalen i kolumn X: 10 + 20.' },
      { prompt: 'Vad är tabellens totalsumma?', answer: expectedCountGrandTotal, hint: 'Addera alla fyra observerade cellantal.' },
      { prompt: 'Beräkna förväntat antal: radsumma × kolumnsumma ÷ totalsumma.', answer: expectedCountValue, hint: 'Sätt in värdena i formeln: 40 × 30 ÷ 100.' },
      {
        prompt: 'Vad betyder det förväntade antalet 12?',
        options: [
          { id: 'expected', label: 'Antalet i cellen som förväntas om variablerna är oberoende', correct: true },
          { id: 'observed', label: 'Det observerade antalet i cellen' },
          { id: 'probability', label: 'Sannolikheten att nollhypotesen är sann' },
        ],
        answerId: 'expected',
        hint: 'Förväntat antal räknas fram från rad- och kolumnsummorna under oberoende.',
      },
    ],
    explanation: 'Vid oberoende förväntas 12 observationer i cellen A–X. Det är ett beräknat jämförelsevärde, inte det observerade antalet.',
  },
  {
    id: 'steps-sem',
    prompt: 'Beräkna standardfelet för medelvärdet. Avrunda inte.',
    facts: [['Standardavvikelse s', 12], ['Stickprovsstorlek n', 36]],
    s: 12,
    n: 36,
    steps: [
      { prompt: 'Vad är √n?', answer: Math.sqrt(36), hint: '√36 = 6.' },
      { prompt: 'Beräkna SEM = s / √n.', answer: 12 / Math.sqrt(36), hint: 'Dela standardavvikelsen 12 med svaret från föregående steg.' },
    ],
    explanation: 'SEM = s / √n = 12 / 6 = 2. Medelvärdets standardfel är 2 enheter.',
  },
  {
    id: 'steps-z',
    prompt: 'Räkna z-värdet för stickprovsmedelvärdet.',
    facts: [['Stickprovsmedelvärde x̄', 54], ['Nollhypotesens värde μ₀', 50], ['Standardfel SE', 2]],
    xbar: 54,
    mu0: 50,
    se: 2,
    steps: [
      { prompt: 'Hur stor är skillnaden x̄ − μ₀?', answer: 54 - 50, hint: 'Subtrahera 50 från 54.' },
      { prompt: 'Beräkna z = (x̄ − μ₀) / SE.', answer: (54 - 50) / 2, hint: 'Dela skillnaden från förra steget med standardfelet 2.' },
    ],
    explanation: 'z = (54 − 50) / 2 = 2. Stickprovsmedelvärdet ligger två standardfel över nollhypotesens värde.',
  },
  {
    id: 'steps-residual',
    prompt: 'Beräkna residualen för observationen.',
    facts: [['Observerat värde yᵢ', 8], ['Förutsagt värde ŷᵢ', 6.5]],
    observed: 8,
    predicted: 6.5,
    steps: [
      { prompt: 'Ange residualens ordning: observerat värde minus förutsagt värde. Vad är yᵢ − ŷᵢ?', answer: 8 - 6.5, hint: 'Residual = observerat − förutsagt. Beräkna 8 − 6,5.' },
    ],
    explanation: 'Residualen är 8 − 6,5 = 1,5. Modellen underskattade observationen med 1,5 enheter.',
  },
  {
    id: 'steps-ci',
    prompt: 'Beräkna ett symmetriskt konfidensintervall från skattning och felmarginal.',
    facts: [['Skattning', 5], ['Felmarginal M', 2]],
    estimate: 5,
    margin: 2,
    steps: [
      { prompt: 'Vad är intervallets nedre gräns (skattning − M)?', answer: 5 - 2, hint: 'Subtrahera felmarginalen 2 från skattningen 5.' },
      { prompt: 'Vad är intervallets övre gräns (skattning + M)?', answer: 5 + 2, hint: 'Addera felmarginalen 2 till skattningen 5.' },
    ],
    explanation: 'Intervallet är 5 ± 2, alltså från 3 till 7.',
  },
  {
    id: 'steps-mean',
    prompt: 'Beräkna medelvärdet av de fyra observationerna.',
    facts: [['Observationer', '3, 5, 7, 9']],
    values: [3, 5, 7, 9],
    steps: [
      { prompt: 'Vad är summan av observationerna?', answer: [3, 5, 7, 9].reduce((sum, value) => sum + value, 0), hint: 'Addera 3 + 5 + 7 + 9.' },
      { prompt: 'Dela summan med antalet observationer. Vad är medelvärdet?', answer: [3, 5, 7, 9].reduce((sum, value) => sum + value, 0) / 4, hint: 'Det finns fyra observationer. Dela summan från föregående steg med 4.' },
    ],
    explanation: 'Summan är 24 och det finns 4 observationer. Medelvärdet är 24 / 4 = 6.',
  },
];

export const chartTasks = [
  {
    id: 'chart-median',
    prompt: 'Klicka på medianlinjen i låddiagrammet.',
    chart: { type: 'boxplot', min: 12, q1: 18, median: 24, q3: 32, max: 40, outliers: [65], axisMin: 0, axisMax: 80 },
    targetId: 'median',
    explanation: 'Medianen är den lodräta linjen inne i lådan. Hälften av observationerna ligger på vardera sidan.',
  },
  {
    id: 'chart-iqr',
    prompt: 'Markera lådan som innehåller de mittersta 50 procenten av observationerna.',
    chart: { type: 'boxplot', min: 2, q1: 10, median: 20, q3: 35, max: 50, outliers: [], axisMin: 0, axisMax: 60 },
    targetId: 'box',
    explanation: 'Lådan går från Q₁ till Q₃ och innehåller de mittersta 50 % av observationerna.',
  },
  {
    id: 'chart-outlier',
    prompt: 'Klicka på extremvärdet längst till höger.',
    chart: { type: 'boxplot', min: 22, q1: 30, median: 38, q3: 45, max: 55, outliers: [82], axisMin: 0, axisMax: 90 },
    targetId: 'outlier-0',
    explanation: 'Punkten utanför whiskern visar ett extremvärde i förhållande till resten av fördelningen.',
  },
  {
    id: 'chart-upper-quartile',
    prompt: 'Klicka på övre kvartilen, Q₃, vid lådans högra kant.',
    chart: { type: 'boxplot', min: 5, q1: 14, median: 23, q3: 31, max: 42, outliers: [], axisMin: 0, axisMax: 50 },
    targetId: 'q3',
    explanation: 'Q₃ är övre kvartilen. Ungefär 75 % av observationerna ligger vid eller under denna nivå.',
  },
  {
    id: 'chart-largest-residual',
    prompt: 'Klicka på punkten med störst absolut residual från regressionslinjen.',
    chart: {
      type: 'scatter',
      xMin: 0, xMax: 10, yMin: 0, yMax: 12, slope: 0.8, intercept: 1,
      points: [{ id: 'p1', x: 1, y: 2.4 }, { id: 'p2', x: 3, y: 3.2 }, { id: 'p3', x: 5, y: 7.8 }, { id: 'p4', x: 7, y: 6.8 }, { id: 'p5', x: 9, y: 8.5 }],
    },
    targetId: 'p3',
    explanation: 'Residualen är observerat y minus modellens förutsagda y. Punkt p3 ligger längst från linjen i vertikal riktning.',
  },
  {
    id: 'chart-negative-residual',
    prompt: 'Klicka på punkten som ligger längst under regressionslinjen.',
    chart: {
      type: 'scatter',
      xMin: 0, xMax: 10, yMin: 0, yMax: 12, slope: 0.7, intercept: 2,
      points: [{ id: 'a', x: 1, y: 3.2 }, { id: 'b', x: 3, y: 2.8 }, { id: 'c', x: 5, y: 6.5 }, { id: 'd', x: 7, y: 7.8 }, { id: 'e', x: 9, y: 9.5 }],
    },
    targetId: 'b',
    explanation: 'En punkt under linjen har negativ residual. Punkt b har störst negativ avvikelse från det förutsagda värdet.',
  },
];

export const sortGroupTasks = [
  {
    id: 'sort-population-sample',
    prompt: 'Sortera varje symbol efter om den beskriver en population eller ett stickprov.',
    categories: [{ id: 'population', label: 'Population' }, { id: 'sample', label: 'Stickprov' }],
    cards: [
      { id: 'mu', text: 'μ', categoryId: 'population', explanation: 'μ är populationens medelvärde.' },
      { id: 'sigma', text: 'σ', categoryId: 'population', explanation: 'σ är populationens standardavvikelse.' },
      { id: 'pi', text: 'π', categoryId: 'population', explanation: 'π är den sanna andelen i populationen.' },
      { id: 'xbar', text: 'x̄', categoryId: 'sample', explanation: 'x̄ är medelvärdet i stickprovet.' },
      { id: 's', text: 's', categoryId: 'sample', explanation: 's är stickprovets standardavvikelse.' },
      { id: 'pihat', text: 'π̂', categoryId: 'sample', explanation: 'π̂ är andelen i det stickprov som undersökts.' },
    ],
  },
  {
    id: 'sort-nominal-ordinal',
    prompt: 'Sortera variabler efter mätnivå.',
    categories: [{ id: 'nominal', label: 'Nominal' }, { id: 'ordinal', label: 'Ordinal' }],
    cards: [
      { id: 'blood', text: 'Blodgrupp', categoryId: 'nominal', explanation: 'Blodgrupper är kategorier utan inbördes ordning.' },
      { id: 'department', text: 'Avdelning', categoryId: 'nominal', explanation: 'Avdelningsnamn är kategorier utan rangordning.' },
      { id: 'transport', text: 'Färdsätt till arbetet', categoryId: 'nominal', explanation: 'Färdsätten saknar naturlig ordning.' },
      { id: 'satisfaction', text: 'Låg, medel, hög nöjdhet', categoryId: 'ordinal', explanation: 'Nöjdhetsnivåerna kan rangordnas.' },
      { id: 'education', text: 'Grundskola, gymnasium, universitet', categoryId: 'ordinal', explanation: 'Utbildningsnivåerna har en naturlig ordning.' },
      { id: 'agreement', text: 'Instämmer inte till instämmer helt', categoryId: 'ordinal', explanation: 'Svarsalternativen går från lägre till högre grad av instämmande.' },
    ],
  },
  {
    id: 'sort-discrete-continuous',
    prompt: 'Sortera numeriska variabler efter vilka värden de kan anta.',
    categories: [{ id: 'discrete', label: 'Diskret' }, { id: 'continuous', label: 'Kontinuerlig' }],
    cards: [
      { id: 'children', text: 'Antal barn i en familj', categoryId: 'discrete', explanation: 'Antal barn räknas i heltal.' },
      { id: 'calls', text: 'Antal inkomna samtal', categoryId: 'discrete', explanation: 'Samtal räknas och kan inte vara delar av ett samtal.' },
      { id: 'errors', text: 'Antal fel i ett formulär', categoryId: 'discrete', explanation: 'Antal fel är ett räknat heltal.' },
      { id: 'height', text: 'Kroppslängd i centimeter', categoryId: 'continuous', explanation: 'Längd kan i princip anta alla värden inom ett intervall.' },
      { id: 'time', text: 'Tid för att lösa en uppgift', categoryId: 'continuous', explanation: 'Tid kan mätas med godtycklig precision.' },
      { id: 'temperature', text: 'Temperatur i ett rum', categoryId: 'continuous', explanation: 'Temperatur kan anta kontinuerliga värden.' },
    ],
  },
  {
    id: 'sort-independent-paired',
    prompt: 'Sortera upplägg efter om observationerna är oberoende eller parade.',
    categories: [{ id: 'independent', label: 'Oberoende' }, { id: 'paired', label: 'Parade' }],
    cards: [
      { id: 'two-teams', text: 'Olika personer i två arbetslag', categoryId: 'independent', explanation: 'Personerna i arbetslagen är olika och bildar inga naturliga par.' },
      { id: 'two-schools', text: 'Elever från två olika skolor', categoryId: 'independent', explanation: 'Varje elev tillhör en av grupperna och mäts inte i båda.' },
      { id: 'two-treatments', text: 'Två separata grupper får varsin behandling', categoryId: 'independent', explanation: 'Grupperna består av olika individer.' },
      { id: 'before-after', text: 'Samma anställda före och efter en förändring', categoryId: 'paired', explanation: 'Varje person bidrar med två sammankopplade mätningar.' },
      { id: 'twins', text: 'Tvillingar matchade i par', categoryId: 'paired', explanation: 'Observationerna har kopplats ihop i tvillingpar.' },
      { id: 'matched', text: 'Varje deltagare matchas med en liknande deltagare', categoryId: 'paired', explanation: 'Matchningen skapar par av beroende observationer.' },
    ],
  },
  {
    id: 'sort-parameter-statistic',
    prompt: 'Sortera symbolerna efter om de vanligen beskriver en populationsparameter eller ett stickprovsmått.',
    categories: [{ id: 'parameter', label: 'Populationsparameter' }, { id: 'statistic', label: 'Stickprovsmått' }],
    cards: [
      { id: 'rho', text: 'ρ', categoryId: 'parameter', explanation: 'ρ betecknar den sanna korrelationen i populationen.' },
      { id: 'mu2', text: 'μ', categoryId: 'parameter', explanation: 'μ betecknar populationens medelvärde.' },
      { id: 'sigma2', text: 'σ²', categoryId: 'parameter', explanation: 'σ² betecknar populationens varians.' },
      { id: 'r', text: 'r', categoryId: 'statistic', explanation: 'r är Pearsons korrelation beräknad från ett stickprov.' },
      { id: 's2', text: 's²', categoryId: 'statistic', explanation: 's² är stickprovets varians.' },
      { id: 'pihat2', text: 'π̂', categoryId: 'statistic', explanation: 'π̂ är stickprovets observerade andel.' },
    ],
  },
  {
    id: 'sort-categorical-numeric',
    prompt: 'Sortera variabler efter om de är kategoriska eller numeriska.',
    categories: [{ id: 'categorical', label: 'Kategorisk' }, { id: 'numeric', label: 'Numerisk' }],
    cards: [
      { id: 'region', text: 'Bostadsregion', categoryId: 'categorical', explanation: 'Region anger en grupp eller kategori.' },
      { id: 'marital', text: 'Civilstånd', categoryId: 'categorical', explanation: 'Civilstånd består av kategorier.' },
      { id: 'contract', text: 'Anställningsform', categoryId: 'categorical', explanation: 'Anställningsform är en kategorisk variabel.' },
      { id: 'income', text: 'Månadsinkomst i kronor', categoryId: 'numeric', explanation: 'Inkomst anges som ett numeriskt belopp.' },
      { id: 'age', text: 'Ålder i år', categoryId: 'numeric', explanation: 'Ålder uttrycks numeriskt.' },
      { id: 'distance', text: 'Avstånd till jobbet i kilometer', categoryId: 'numeric', explanation: 'Avstånd är en numerisk mätning.' },
    ],
  },
];

export const predictionTasks = [
  {
    id: 'predict-sem-n',
    prompt: 'Stickprovsstorleken ökar från 25 till 100. Standardavvikelsen ligger kvar på 10. Vad händer med SEM?',
    kind: 'sem-n',
    predictionOptions: [{ id: 'half', label: 'SEM halveras' }, { id: 'double', label: 'SEM fördubblas' }, { id: 'same', label: 'SEM är oförändrat' }],
    predictionAnswer: 'half',
    slider: { label: 'Stickprovsstorlek n', min: 25, max: 100, step: 1, start: 25 },
    s: 10,
    explanation: 'SEM = s / √n. När n ökar från 25 till 100 går √n från 5 till 10, så SEM går från 2 till 1.',
  },
  {
    id: 'predict-outlier-mean',
    prompt: 'Du lägger till ett allt större extremvärde till en grupp med små värden. Vad händer med medelvärdet?',
    kind: 'mean-outlier',
    predictionOptions: [{ id: 'increase', label: 'Medelvärdet ökar' }, { id: 'decrease', label: 'Medelvärdet minskar' }, { id: 'same', label: 'Medelvärdet är oförändrat' }],
    predictionAnswer: 'increase',
    slider: { label: 'Nytt extremvärde', min: 5, max: 30, step: 1, start: 5 },
    baseValues: [2, 3, 4, 5],
    explanation: 'Ett högt värde drar upp summan och därmed medelvärdet. Här beräknas medelvärdet direkt från de fyra basvärdena och reglagets värde.',
  },
  {
    id: 'predict-confidence',
    prompt: 'Stickprovsdata och standardfel hålls konstanta. Vad händer med felmarginalen när konfidensgraden höjs?',
    kind: 'confidence',
    predictionOptions: [{ id: 'increase', label: 'Felmarginalen ökar' }, { id: 'decrease', label: 'Felmarginalen minskar' }, { id: 'same', label: 'Felmarginalen är oförändrad' }],
    predictionAnswer: 'increase',
    slider: { label: 'Konfidensgrad (%)', min: 90, max: 99, step: 1, start: 90 },
    standardError: 2,
    estimate: 50,
    explanation: 'Högre konfidensgrad kräver ett större kritiskt z-värde. Med samma standardfel blir felmarginalen större och intervallet bredare.',
  },
  {
    id: 'predict-slope',
    prompt: 'X hålls vid 4 och interceptet vid 10. Vad händer med modellens förutsagda Y när lutningen ökar från 0,5?',
    kind: 'slope',
    predictionOptions: [{ id: 'increase', label: 'Förutsagt Y ökar' }, { id: 'decrease', label: 'Förutsagt Y minskar' }, { id: 'same', label: 'Förutsagt Y är oförändrat' }],
    predictionAnswer: 'increase',
    slider: { label: 'Lutning b', min: 0.5, max: 2, step: 0.1, start: 0.5 },
    x: 4,
    intercept: 10,
    explanation: 'Ŷ = a + bX. När X = 4 och interceptet är 10 ger en större positiv lutning ett större förutsagt värde.',
  },
  {
    id: 'predict-sem-s',
    prompt: 'Stickprovsstorleken är 36. Standardavvikelsen s ökar från 4 till 12. Vad händer med SEM?',
    kind: 'sem-s',
    predictionOptions: [{ id: 'triple', label: 'SEM blir tre gånger så stort' }, { id: 'third', label: 'SEM blir en tredjedel' }, { id: 'same', label: 'SEM är oförändrat' }],
    predictionAnswer: 'triple',
    slider: { label: 'Standardavvikelse s', min: 4, max: 12, step: 0.1, start: 4 },
    n: 36,
    explanation: 'SEM = s / √n. n hålls vid 36, så √n = 6 hela tiden. När s tredubblas från 4 till 12 tredubblas även SEM.',
  },
  {
    id: 'predict-mean-median',
    prompt: 'Ett allt större extremvärde läggs till samma fyra observationer. Vad händer med medelvärde och median?',
    kind: 'mean-median',
    predictionOptions: [{ id: 'mean-only', label: 'Medelvärdet ökar; medianen ligger kvar' }, { id: 'both', label: 'Både medelvärde och median ökar' }, { id: 'neither', label: 'Varken medelvärde eller median förändras' }],
    predictionAnswer: 'mean-only',
    slider: { label: 'Tillagt extremvärde', min: 8, max: 40, step: 1, start: 8 },
    baseValues: [4, 5, 6, 7],
    explanation: 'När värdet ökar flyttas medelvärdet upp. Med värdena 4, 5, 6, 7 och ett extremvärde över 7 är medianen mittvärdet 6 och ligger kvar.',
  },
];
