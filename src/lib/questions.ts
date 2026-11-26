export const questions = [
  {
    slug: "zdravi-firmy",
    section: "A. Firma jako celek",
    number: 1,
    title: "Je firma v roce 2026 zdravější než v roce 2021?",
    assignment: [
      "Navrhněte nejvýš pět ukazatelů, podle kterých jde z těchto dat posoudit obchodní zdraví firmy, a porovnejte podle nich oba roky. U každého ukazatele napište, proč jste ho vybrali, co ukazuje a jestli se situace zlepšila, zhoršila, nebo zůstala stejná.",
      "Pozor na slovo marže. Dataset umožňuje počítat ziskovost nejméně třemi způsoby a ne všechny vyprávějí o roce 2026 totéž. Vyberte si jeden, řekněte proč, a držte se ho v celém cvičení.",
      "Na závěr napište nejvýš tři věty, které byste řekli generálnímu řediteli.",
    ],
  },
  {
    slug: "rozklad-marze",
    section: "A. Firma jako celek",
    number: 2,
    title: "Čím se zlepšila marže?",
    assignment: [
      "Hrubá marže firmy se mezi lety 2021 a 2026 výrazně zlepšila. Rozhodněte, kolik z toho zlepšení udělalo to, že se zlepšila marže uvnitř jednotlivých produktových skupin, a kolik to, že se změnila skladba prodeje mezi skupinami.",
      "Rozklad proveďte na úrovni PS1_SKUPINA a ukažte, že se složky sečtou na celkovou změnu. Výsledek okomentujte jednou větou pro vedení: zlepšila se firma, nebo jen prodává něco jiného?",
    ],
  },
  {
    slug: "odchod-zakaznika",
    section: "B. Zákazníci",
    number: 3,
    title: "Čí odchod by firmu bolel nejvíc?",
    assignment: [
      "Jeden odběratel od ledna 2027 přestane nakupovat. Najděte toho, jehož odchod by měl podle dat největší ekonomický dopad. Nemusí to být ten s nejvyššími tržbami.",
      "Vyčíslete ztracené tržby, ztracenou marži a podíl na výsledku firmy. Napište také, co o skutečném dopadu jeho odchodu z těchto dat zjistit nedokážete.",
    ],
  },
  {
    slug: "ohrozeni-zakaznici",
    section: "B. Zákazníci",
    number: 4,
    title: "Které zákazníky firma možná ztrácí?",
    assignment: [
      "Nejdřív napište definici ohroženého zákazníka, teprve potom podle ní hledejte. Může jít o klesající nákupy, o dlouhou dobu od posledního nákupu, o klesající frekvenci objednávek nebo o kombinaci.",
      "Odevzdejte seznam nejméně deseti odběratelů, které by měl obchod prověřit, u každého důvod, a k tomu jednu větu o tom, jak by se ten seznam změnil, kdybyste definici postavili jinak.",
    ],
  },
  {
    slug: "novi-zakaznici",
    section: "B. Zákazníci",
    number: 5,
    title: "Kdo je nový zákazník?",
    assignment: [
      "Porovnejte zákazníky, kteří jsou s firmou dlouho, s těmi, kteří přibyli nedávno. Zjistíte, že samotné slovo nový potřebuje definici, a že podle toho, kterou zvolíte, dostanete výrazně jinou skupinu i jiný závěr.",
      "Vyberte si definici, sestavte skupiny a porovnejte jejich velikost, marži a nákupní aktivitu. Rozhodněte, jestli firma novými zákazníky kvalitativně nahrazuje ty, kteří odcházejí.",
    ],
  },
  {
    slug: "strukturalni-zmena",
    section: "C. Čas a změna",
    number: 6,
    title: "Najděte strukturální změnu",
    assignment: [
      "Najděte v období 2021 až 2026 okamžik, kdy se nějaká důležitá část podnikání začala chovat jinak než předtím, a nevrátila se. Nejde o jeden mimořádný měsíc.",
      "Ukažte, jak to vypadalo před změnou, kdy k ní přibližně došlo a jak to vypadá potom. Navrhněte vysvětlení a jasně oddělte, co dokazují data a co je vaše hypotéza.",
    ],
  },
  {
    slug: "sezonnost",
    section: "C. Čas a změna",
    number: 7,
    title: "Sezónnost není jedna",
    assignment: [
      "Celkové tržby mají sezónní profil. To neznamená, že ho mají všechny části firmy stejný.",
      "Porovnejte sezónnost aspoň tří vhodně zvolených skupin a najděte případ, kdy celofiremní průměr skrývá výrazně odlišné chování jedné z nich. Vysvětlete, proč na tom záleží při plánování výroby.",
    ],
  },
  {
    slug: "predikce-zakazniku",
    section: "D. Předpověď bez budoucích dat",
    number: 8,
    title: "Kdo u nás nakoupí i příští rok?",
    assignment: [
      "Je 31. prosince 2026 a máte odhadnout, kteří odběratelé budou aktivní i v roce 2027. Data za rok 2027 nemáte, takže si postavte historický experiment: použijte data do konce roku 2025 a ověřte předpověď na roce 2026.",
      "Můžete použít jednoduché pravidlo, skóre i model. Složitější řešení není automaticky lepší. Vyhodnoťte ho na období, které při tvorbě nevidělo.",
    ],
  },
  {
    slug: "presnost-modelu",
    section: "D. Předpověď bez budoucích dat",
    number: 9,
    title: "Model má přesnost 90 procent. Je dobrý?",
    assignment: [
      "Výsledek předchozí úlohy popište dvakrát. Technicky – přesnost, přesnost kladné předpovědi, úplnost, matice záměn. A obchodně: obchodníci mají kapacitu obvolat dvacet odběratelů, které mají obvolat a proč.",
      "Nejdřív ale spočítejte, jaké přesnosti dosáhne pravidlo „zůstanou všichni“. Teprve proti němu má smysl cokoli poměřovat.",
    ],
  },
  {
    slug: "klamave-cislo",
    section: "E. Závěr",
    number: 10,
    title: "Najděte pravdivé číslo, kterým se dá vedení oklamat",
    assignment: [
      "Najděte v datech číslo, které je spočítané správně, a přesto by z něj šlo vyvodit výrazně zavádějící závěr. Číslo nesmíte zfalšovat.",
      "Ukažte zavádějící tvrzení, číslo, které ho zdánlivě podporuje, informaci, která ho staví do jiného světla, a korektnější výklad. Nesmí jít o opakování něčeho, co jste počítali v úlohách výš.",
    ],
  },
] as const;

export type QuestionSlug = (typeof questions)[number]["slug"];

export function getQuestion(slug: QuestionSlug) {
  return questions.find((question) => question.slug === slug)!;
}
