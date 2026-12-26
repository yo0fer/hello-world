// Invented people for call logs and customer lists. Phone numbers use the 555 exchange, email uses example.com.
import { u, pickAt } from './rng.js';

const FIRST = 'Aisha,Alan,Alejandra,Amara,Andre,Angela,Anita,Ben,Beth,Bianca,Brian,Camila,Carl,Carmen,Cheryl,Chris,Cora,Damon,Daniel,Denise,Derek,Diana,Eduardo,Elaine,Eli,Emeka,Erin,Esther,Farah,Felix,Frank,Gail,George,Gloria,Grace,Greg,Hana,Hector,Helen,Ian,Imani,Irene,Ivan,Jada,James,Janet,Jorge,Josie,Kareem,Karen,Keisha,Ken,Lamar,Laura,Leah,Leon,Lucia,Marcus,Maria,Mark,Mei,Miguel,Mina,Monica,Nadia,Nate,Nina,Noah,Olga,Omar,Paula,Pedro,Phil,Quinn,Rachel,Raj,Rosa,Roy,Sam,Sandra,Sofia,Steve,Tamika,Tara,Teresa,Tom,Tony,Uma,Vera,Victor,Wanda,Wes,Yolanda,Yusuf,Zoe'.split(',');
const LAST = 'Abbott,Acosta,Adeyemi,Ahmed,Alvarez,Baker,Banks,Barnes,Bello,Benson,Bishop,Brooks,Campos,Carter,Castillo,Chan,Chavez,Cohen,Cole,Cruz,Dalton,Das,Davis,Diaz,Dixon,Doyle,Duarte,Eaton,Ellis,Farrow,Fields,Flores,Foster,Franco,Garza,Gibbs,Gomez,Grant,Gupta,Hale,Harris,Hayes,Herrera,Hoang,Hughes,Ibarra,Jensen,Joshi,Kaplan,Kelley,Khan,Kim,Lane,Larsen,Lee,Lopez,Lowe,Lucero,Malik,Mason,Mejia,Mendez,Meyer,Molina,Moore,Morris,Nash,Navarro,Newton,Nguyen,Norris,Ochoa,Olsen,Ortega,Osei,Park,Patel,Pena,Perry,Pham,Porter,Quiroz,Ramos,Reed,Reyes,Rhodes,Rios,Robbins,Rojas,Ruiz,Salas,Santos,Shaw,Silva,Singh,Soto,Stone,Tate,Torres,Tran,Vance,Vargas,Vega,Walsh,Ward,Webb,Wells,Wong,Yates,Young,Zamora'.split(',');
const STREET = 'Alder,Ash,Birch,Bluff,Canyon,Cedar,Clover,Creek,Dogwood,Elm,Fern,Glen,Harbor,Hickory,Juniper,Lake,Laurel,Linden,Maple,Mesa,Mill,Oak,Orchard,Pecan,Pine,Prairie,Quarry,Ridge,River,Sage,Spruce,Sycamore,Valley,Willow'.split(',');
const WAY = ['St', 'Ave', 'Ln', 'Dr', 'Ct', 'Rd', 'Way'];

export function person(seed, key, area = '512') {
  const first = pickAt(u(seed, key, 'first'), FIRST), last = pickAt(u(seed, key, 'last'), LAST);
  const digits = String(1000 + Math.floor(u(seed, key, 'phone') * 9000));
  return {
    first, last, name: `${first} ${last}`,
    phone: `(${area}) 555-${digits}`,
    email: `${first}.${last}${digits.slice(2)}@example.com`.toLowerCase(),
    street: `${100 + Math.floor(u(seed, key, 'no') * 8900)} ${pickAt(u(seed, key, 'street'), STREET)} ${pickAt(u(seed, key, 'way'), WAY)}`,
  };
}
