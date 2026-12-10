// EKKO — los 66 libros de la Biblia en español: nombre, abreviaturas y número de capítulos.
export const CHAPTERS = [50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
export const BOOKS = [
  ['Génesis', 'gn gen genesis'], ['Éxodo', 'ex exo exodo'], ['Levítico', 'lv lev levitico'], ['Números', 'nm num numeros'], ['Deuteronomio', 'dt deut deuteronomio'],
  ['Josué', 'jos josue'], ['Jueces', 'jue jueces'], ['Rut', 'rt rut'], ['1 Samuel', '1s 1sa 1sam 1samuel'], ['2 Samuel', '2s 2sa 2sam 2samuel'],
  ['1 Reyes', '1r 1re 1rey 1reyes'], ['2 Reyes', '2r 2re 2rey 2reyes'], ['1 Crónicas', '1cr 1cro 1cronicas'], ['2 Crónicas', '2cr 2cro 2cronicas'], ['Esdras', 'esd esdras'],
  ['Nehemías', 'neh nehemias'], ['Ester', 'est ester'], ['Job', 'job'], ['Salmos', 'sal salmo salmos sl'], ['Proverbios', 'pr prov proverbios'],
  ['Eclesiastés', 'ec ecl eclesiastes'], ['Cantares', 'cnt cant cantares cantar'], ['Isaías', 'is isa isaias'], ['Jeremías', 'jer jeremias'], ['Lamentaciones', 'lm lam lamentaciones'],
  ['Ezequiel', 'ez eze ezequiel'], ['Daniel', 'dn dan daniel'], ['Oseas', 'os oseas'], ['Joel', 'jl joel'], ['Amós', 'am amos'],
  ['Abdías', 'abd abdias'], ['Jonás', 'jon jonas'], ['Miqueas', 'mi miq miqueas'], ['Nahúm', 'nah nahum'], ['Habacuc', 'hab habacuc'],
  ['Sofonías', 'sof sofonias'], ['Hageo', 'hag hageo'], ['Zacarías', 'zac zacarias'], ['Malaquías', 'mal malaquias'],
  ['Mateo', 'mt mat mateo'], ['Marcos', 'mr mc mar marcos'], ['Lucas', 'lc luc lucas'], ['Juan', 'jn jua juan'], ['Hechos', 'hch hech hechos'],
  ['Romanos', 'ro rom romanos'], ['1 Corintios', '1co 1cor 1corintios'], ['2 Corintios', '2co 2cor 2corintios'], ['Gálatas', 'ga gal galatas'], ['Efesios', 'ef efe efesios'],
  ['Filipenses', 'fil flp filipenses'], ['Colosenses', 'col colosenses'], ['1 Tesalonicenses', '1ts 1tes 1tesalonicenses'], ['2 Tesalonicenses', '2ts 2tes 2tesalonicenses'], ['1 Timoteo', '1ti 1tim 1timoteo'],
  ['2 Timoteo', '2ti 2tim 2timoteo'], ['Tito', 'tit tito'], ['Filemón', 'flm filemon'], ['Hebreos', 'he heb hebreos'], ['Santiago', 'stg sant santiago'],
  ['1 Pedro', '1p 1pe 1ped 1pedro'], ['2 Pedro', '2p 2pe 2ped 2pedro'], ['1 Juan', '1jn 1jua 1juan'], ['2 Juan', '2jn 2jua 2juan'], ['3 Juan', '3jn 3jua 3juan'],
  ['Judas', 'jud judas'], ['Apocalipsis', 'ap apo apoc apocalipsis'],
];

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s.]+/g, '');

const match = (n) => {
  for (let i = 0; i < BOOKS.length; i++) {
    const [full, alts] = BOOKS[i];
    if (norm(full) === n || alts.split(' ').includes(n)) return i;
  }
  for (let i = 0; i < BOOKS.length; i++) if (norm(BOOKS[i][0]).startsWith(n) && n.length >= 3) return i;
  return -1;
};
export function findBook(name) {
  const n = norm(name);
  const i = match(n); // primero tal cual: "Isaías" empieza por I, pero no es un número romano
  if (i >= 0) return i;
  return match(n.replace(/^(i{1,3})(?=[a-z])/, (m) => String(m.length)).replace(/^(primera|primer|1ra|1era)(de)?/, '1').replace(/^(segunda|2da)(de)?/, '2').replace(/^(tercera|3ra)(de)?/, '3'));
}
