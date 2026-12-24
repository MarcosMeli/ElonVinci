// What lies on the table. An entry with `href` opens that page. Without it the page is still to come, and its object is see-through.
// `model` is the id of the object in src/models.js, and `leo` holds year, heading, text, source and its address.
export const PAGES = [
  { id: 'line', name: 'Timeline', href: '../',
    leo: ['1485', 'He filled notebooks with everything', 'From about the mid-1480s he noted machines, bodies and water side by side, in mirror writing that runs from right to left.', 'V&A: Leonardo da Vinci’s notebooks', 'https://www.vam.ac.uk/articles/leonardo-da-vincis-notebooks'],
    musk: ['One line through every success and failure', 'It climbs with what went live and drops with what failed. The other pages on this table each take one part of it.'] },
  { id: 'tesla', model: 'tesla', name: 'Tesla', href: '../Tesla/',
    leo: ['1478', 'He drew a cart that moves by itself', 'Springs and gears drove it for a few metres. It was meant to amaze guests at court, not to carry anyone.', 'Museo Galileo: the self-propelled cart', 'https://mostre.museogalileo.it/motus/en/il-carro-automotore-en'],
    musk: ['Every car, and the year it almost ended', 'From the Roadster to the Cybercab, with the near-bankruptcy and the Model 3 “production hell”.'] },
  { id: 'neuralink', model: 'neuralink', name: 'Neuralink', href: '../Neuralink/',
    leo: ['1509', 'He looked inside the brain', 'He injected molten wax into its hollows to learn their true shape. In all he dissected perhaps thirty bodies.', 'Royal Collection Trust: Leonardo’s study of anatomy', 'https://www.rct.uk/collection/stories/leonardo-in-the-royal-collection/leonardos-study-of-anatomy'],
    musk: ['A journey inside the brain', 'Follow the threads to the implant, and see what the patients can do with it.'] },
  { id: 'optimus', model: 'optimus', name: 'Optimus', href: '../Optimus/',
    leo: ['1495', 'He designed a mechanical knight', 'Pulleys let it sit up, move its arms and open its jaw. No complete drawing survives, and nobody knows if he finished one.', 'Wikipedia: Leonardo’s robot', 'https://en.wikipedia.org/wiki/Leonardo%27s_robot'],
    musk: ['It began as a person in a suit', 'Each robot generation since then, walking side by side.'] },
  { id: 'falcon', model: 'landing', name: 'Falcon', href: '../Falcon/',
    leo: ['1505', 'He studied birds to build wings for people', 'He wrote more than 35,000 words and drew 500 sketches on flight. A practical flying machine was still centuries away.', 'Smithsonian: Codex on the Flight of Birds', 'https://airandspace.si.edu/exhibitions/codex'],
    musk: ['Three failures, then routine landings', 'The first three Falcon 1 launches were lost. Later boosters crashed on drone ships before landing became normal.'] },
  { id: 'starship', model: 'starship', name: 'Starship', href: '../Starship/',
    leo: ['1487', 'He drew a screw to climb through the air', 'Turned fast enough, the linen spiral was meant to lift itself. No material or engine of his time could have made it work.', 'Wikipedia: Leonardo’s aerial screw', 'https://en.wikipedia.org/wiki/Leonardo%27s_aerial_screw'],
    musk: ['Every flight, every catch, every explosion', 'From a steel shape that hopped 20 metres to a tower that caught both halves of the same rocket.'] }
];
