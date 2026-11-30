const templates = [
  {
    id: 'ttest-pendling',
    family: 't.test',
    topic: 'tolka skillnaden mellan två gruppmedelvärden',
    scenario: 'En fiktiv studie jämför restid i minuter för personer som pendlar med buss respektive cykel. Grupperna består av olika personer.',
    code: `pendling$satt <- factor(pendling$satt, levels = c("Buss", "Cykel"))
t.test(restid_min ~ satt, data = pendling)`,
    output: `Welch Two Sample t-test

data:  restid_min by satt
t = 1.80, df = 38.2, p-value = 0.079
alternative hypothesis: true difference in means between group Buss and group Cykel is not equal to 0
95 percent confidence interval:
 -0.3  5.2
sample estimates:
mean in group Buss mean in group Cykel
             31.4              28.9`,
    facts: {
      studyDesign: 'Två oberoende grupper av olika personer.',
      variables: { outcome: 'restid_min: restid i minuter', group: 'satt: buss eller cykel' },
      groupOrder: ['Buss', 'Cykel'],
      nullHypothesis: 'Populationernas medelrestid är lika.',
      result: 'p = 0,079 och 95-procentsintervallet för Buss minus Cykel innehåller noll.',
      interpretation: 'Vid alfa 0,05 förkastar vi inte nollhypotesen. Resultatet bevisar inte att populationernas medelvärden är lika.',
      difference: 'Stickprovsmedelvärdet för Buss minus Cykel är 2,5 minuter.',
      units: 'Restid anges i minuter.',
      expectedAnswers: {
        code: 'Koden jämför medelrestiden i två oberoende grupper med ett Welch-tvåstickprovs t-test.',
        output: 'Vid alfa 0,05 förkastar vi inte nollhypotesen. Det bevisar inte att gruppernas populationsmedelvärden är lika.',
        code_output: 'Utskriften jämför medelvärdet för Buss minus medelvärdet för Cykel; stickprovet visar 2,5 minuter längre restid för Buss.',
      },
      longAnswers: [
        'Testet jämför medelrestid i två oberoende grupper: Buss och Cykel.',
        'Skillnaden är Buss minus Cykel, i minuter; stickprovsskillnaden är 2,5 minuter.',
        'Eftersom p = 0,079 är större än 0,05 förkastar vi inte nollhypotesen. Det bevisar inte att populationsmedelvärdena är lika.',
      ],
    },
  },
  {
    id: 'ttest-paired-stress',
    family: 't.test',
    topic: 'tolka en parad jämförelse av medelvärden',
    scenario: 'En fiktiv studie mäter stresspoäng hos samma personer före och efter en kurs. En högre poäng betyder mer stress.',
    code: `t.test(stress_efter, stress_fore, paired = TRUE)`,
    output: `Paired t-test

data:  stress_efter and stress_fore
t = -2.65, df = 19, p-value = 0.0157
alternative hypothesis: true mean difference is not equal to 0
95 percent confidence interval:
 -2.3 -0.3
sample estimates:
mean difference
           -1.3`,
    facts: {
      studyDesign: 'Samma personer mättes två gånger; detta är en parad jämförelse.',
      variables: { before: 'stress_fore: stresspoäng före kursen', after: 'stress_efter: stresspoäng efter kursen' },
      groupOrder: ['stress_efter', 'stress_fore'],
      nullHypothesis: 'Populationens genomsnittliga förändring efter minus före är noll.',
      result: 'p = 0,0157 och intervallet för efter minus före är helt under noll.',
      interpretation: 'Vid alfa 0,05 finns statistiskt stöd för att den genomsnittliga stresspoängen minskade efter kursen. Testet visar inte att kursen orsakade förändringen.',
      difference: 'Medelskillnaden efter minus före är -1,3 stresspoäng.',
      units: 'Stresspoäng.',
      expectedAnswers: {
        code: 'Koden gör ett parat t-test eftersom samma personer mättes före och efter kursen.',
        output: 'Resultatet ger stöd för en lägre genomsnittlig stresspoäng efter kursen, men visar inte att kursen orsakade förändringen.',
        code_output: 'Skillnaden räknas som efter minus före. Det negativa resultatet betyder att stresspoängen i genomsnitt var lägre efter kursen.',
      },
      longAnswers: [
        'Samma personer mäts före och efter kursen, så observationerna hör ihop och testet är parat.',
        'Skillnaden är efter minus före och anges i stresspoäng. Stickprovets genomsnittliga skillnad är -1,3.',
        'p = 0,0157 är mindre än 0,05, vilket ger stöd för en minskning i populationen. Det visar inte i sig att kursen orsakade minskningen.',
      ],
    },
  },
  {
    id: 'chisq-studieform',
    family: 'table + chisq.test',
    topic: 'tolka ett chi-två-test för oberoende',
    scenario: 'En fiktiv studie undersöker om studieform och resultatkategori hänger ihop bland deltagare i en kurs.',
    code: `tabell <- table(studieform, resultat)
chisq.test(tabell, correct = FALSE)`,
    output: `             resultat
studieform    Godkänd Underkänd
  Distans          26        14
  På plats         19        31

Pearson's Chi-squared test

data:  tabell
X-squared = 6.48, df = 1, p-value = 0.0109`,
    facts: {
      variables: { first: 'studieform: distans eller på plats', second: 'resultat: godkänd eller underkänd' },
      tableDimensions: 'Korstabellen har två rader och två kolumner; frihetsgraderna beräknas som (rader - 1) gånger (kolumner - 1).',
      nullHypothesis: 'Studieform och resultatkategori är oberoende i populationen.',
      result: 'p = 0,0109, vilket är mindre än 0,05.',
      interpretation: 'Resultatet ger stöd för ett samband mellan studieform och resultatkategori. Det visar inte sambandets styrka eller att studieformen orsakar resultatet.',
      cell: 'Bland deltagare på distans var 14 underkända.',
      expectedAnswers: {
        code: 'Koden skapar en korstabell och testar om studieform och resultatkategori är oberoende.',
        output: 'Det låga p-värdet ger stöd för ett samband mellan studieform och resultatkategori, men visar inte orsakssamband.',
        code_output: 'Frihetsgraderna bestäms av tabellens rader och kolumner: en färre än antalet kategorier i varje variabel multipliceras.',
      },
      longAnswers: [
        'Testet undersöker om studieform och resultatkategori är oberoende eller har ett samband i populationen.',
        'Cellen Distans och Underkänd innehåller 14 deltagare.',
        'Eftersom p = 0,0109 är mindre än 0,05 förkastar vi hypotesen om oberoende. Resultatet stödjer ett samband, inte en orsak eller ett mått på sambandets styrka.',
      ],
    },
  },
  {
    id: 'cor-practice-score',
    family: 'plot + cor',
    topic: 'tolka Pearsons korrelation',
    scenario: 'En fiktiv studie registrerar antal övningstimmar och provpoäng för deltagare på en kurs.',
    code: `plot(kurs$ovningstimmar, kurs$provpoang,
     xlab = "Övningstimmar", ylab = "Provpoäng")
cor(kurs$ovningstimmar, kurs$provpoang)`,
    output: `[1] 0.68`,
    facts: {
      variables: { x: 'ovningstimmar: antal timmar', y: 'provpoang: poäng på provet' },
      units: { x: 'timmar', y: 'provpoäng' },
      result: 'Pearsons r = 0,68.',
      interpretation: 'Det finns ett positivt, ganska tydligt linjärt samband i stickprovet. Korrelationen är inte en lutning, förklaringsgrad eller bevis för orsakssamband.',
      expectedAnswers: {
        code: 'Koden ritar övningstimmar på x-axeln och provpoäng på y-axeln samt beräknar Pearsons korrelation.',
        output: 'r = 0,68 visar ett positivt, ganska tydligt linjärt samband i stickprovet. Det visar inte att övning orsakar högre poäng.',
        code_output: 'X-axeln visar antal övningstimmar och y-axeln visar provpoäng.',
      },
      longAnswers: [
        'Studien undersöker det linjära sambandet mellan antal övningstimmar och provpoäng.',
        'r = 0,68 anger ett positivt och ganska tydligt linjärt samband; r är dimensionslöst och inte en lutning.',
        'Sambandet visar inte att övning orsakar högre poäng. Korrelationen anger inte heller hur många provpoäng som tillkommer per timme.',
      ],
    },
  },
  {
    id: 'lm-rent-distance',
    family: 'lm + summary',
    topic: 'tolka en enkel linjär regression',
    scenario: 'En fiktiv studie undersöker sambandet mellan avstånd till en station och månadshyra för lägenheter.',
    code: `modell <- lm(hyra_kr ~ avstand_km, data = lagenheter)
summary(modell)`,
    output: `Coefficients:
              Estimate Std. Error t value Pr(>|t|)
(Intercept)   12400.0      520.0   23.85  < 2e-16
avstand_km     -145.0       20.0   -7.25  2.2e-09

Multiple R-squared: 0.52`,
    facts: {
      variables: { response: 'hyra_kr: månadshyra i kronor', explanatory: 'avstand_km: avstånd i kilometer' },
      units: { estimate: 'kronor per kilometer', response: 'kronor per månad' },
      result: 'Lutningen är -145 kronor per kilometer och R² = 0,52.',
      interpretation: 'Modellen beskriver 52 procent av variationen i månadshyra i dessa data. Det betyder inte att den förutsäger rätt hyra för 52 procent av lägenheterna.',
      expectedAnswers: {
        code: 'Koden modellerar månadshyra som ett linjärt samband med avståndet till stationen.',
        output: 'R² = 0,52 betyder att modellen beskriver 52 procent av variationen i månadshyra i dessa data, inte att 52 procent av förutsägelserna är rätt.',
        code_output: 'Modellen försöker förklara månadshyra i kronor; den står till vänster om tecknet ~ i koden.',
      },
      longAnswers: [
        'Responsvariabeln är månadshyra i kronor eftersom hyra_kr står till vänster om ~.',
        'En kilometer längre avstånd hänger enligt modellen ihop med 145 kronor lägre förväntad månadshyra. Lutningen anges i kronor per kilometer.',
        'Påståendet är fel. R² = 0,52 beskriver andelen variation i månadshyra som modellen förklarar i dessa data, inte andelen individuella förutsägelser som är korrekta.',
      ],
    },
  },
];

const families = [...new Set(templates.map(template => template.family))];
const roleFocus = {
  code: 'Visa bara R-koden och fråga kort vad den gör eller vilket test/modell den använder.',
  output: 'Visa bara R-utskriften och fråga vilken statistisk slutsats den stödjer.',
  code_output: 'Visa både R-koden och R-utskriften och fråga efter en sak som kräver att de läses tillsammans.',
};

function visibleMaterial(template, role) {
  if (role === 'code') return { code: template.code };
  if (role === 'output') return { output: template.output };
  return { code: template.code, output: template.output };
}

function assignment(template, role) {
  return {
    scenario: template.scenario,
    rTemplateId: template.id,
    rFamily: template.family,
    rRole: role,
    rMaterial: visibleMaterial(template, role),
    verifiedFacts: structuredClone(template.facts),
    expectedAnswer: template.facts.expectedAnswers[role],
    correctOptionId: 'r-correct',
    questionFocus: roleFocus[role],
  };
}

export function chooseRAssignments(random) {
  const shuffledFamilies = [...families];
  for (let index = shuffledFamilies.length - 1; index > 0; index--) {
    const swap = Math.min(index, Math.floor(random() * (index + 1)));
    [shuffledFamilies[index], shuffledFamilies[swap]] = [shuffledFamilies[swap], shuffledFamilies[index]];
  }

  const selected = shuffledFamilies.map(family => {
    const choices = templates.filter(template => template.family === family);
    const index = Math.min(choices.length - 1, Math.floor(random() * choices.length));
    return choices[index];
  });
  const roles = ['code', 'output', 'code_output'];
  return {
    multipleChoice: selected.slice(0, 3).map((template, index) =>
      assignment(template, roles[index])),
    longTask: {
      ...assignment(selected[3], 'long'),
      rMaterial: visibleMaterial(selected[3], 'code_output'),
      questionFocus: 'Skapa exakt tre textdelar: identifiera vad som undersöks, tolka ett konkret resultat med rätt riktning/enhet och bedöm en slutsats i scenariots sammanhang.',
      longAnswers: structuredClone(selected[3].facts.longAnswers),
    },
  };
}

export const R_TEMPLATE_FAMILIES = families;
