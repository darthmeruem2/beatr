// Demonstration catalog adapted from the supplied designs. Dates, prices and cities
// illustrate the interface; these are not active event listings or tickets for sale.
export const events = [
  { id: 'ultra', name: 'Ultra Music Festival', image: 'ultra', genre: 'Eletrônica', city: 'São Paulo', place: 'Autódromo de Interlagos', category: 'Festival', date: '2026-09-19', price: 550 },
  { id: 'maya', name: 'Maya Music Festival', image: 'maya', genre: 'Eletrônica', city: 'São Paulo', place: 'Parque Villa-Lobos', category: 'Festival', date: '2026-09-20', price: 350 },
  { id: 'colors', name: 'Festival das Cores', image: 'colors', genre: 'Eletrônica', city: 'São Paulo', place: 'Memorial da América Latina', category: 'Festival', date: '2026-09-20', price: 400 },
  { id: 'tomorrowland', name: 'Tomorrowland', image: 'tomorrowland', genre: 'House', city: 'Itu', place: 'Parque Maeda', category: 'Festival', date: '2026-10-10', price: 800 },
  { id: 'edc', name: 'Electric Daisy Carnival', image: 'edc', genre: 'Eletrônica', city: 'São Paulo', place: 'Autódromo de Interlagos', category: 'Festival', date: '2026-10-14', price: 400 },
  { id: 'carnage-festival', name: 'Carnage Festival', image: 'carnage-festival', genre: 'Eletrônica', city: 'São Paulo', place: 'Audio', category: 'Festival', date: '2026-10-16', price: 120 },
  { id: 'lil-pump', name: 'Lil Pump', image: 'lil-pump', genre: 'Hip-hop', city: 'São Paulo', place: 'Audio', category: 'Show', date: '2026-09-19', price: 180 },
  { id: 'travis-show', name: 'Travis Scott', image: 'travis-show', genre: 'Hip-hop', city: 'São Paulo', place: 'Allianz Parque', category: 'Show', date: '2026-09-20', price: 280 },
  { id: 'migos', name: 'Migos', image: 'migos', genre: 'Hip-hop', city: 'São Paulo', place: 'Espaço Unimed', category: 'Show', date: '2026-10-08', price: 200 },
];
export const artists = [
  {id:'kendrick', name:'Kendrick Lamar'}, {id:'snake', name:'DJ Snake'}, {id:'carnage', name:'DJ Carnage'}, {id:'travis', name:'Travis Scott'},
  {id:'diplo', name:'Diplo'}, {id:'skrillex', name:'Skrillex'}, {id:'martin', name:'Martin Garrix'}, {id:'aoki', name:'Steve Aoki'},
];
export const venueEvents = ['Karaokê box oriental','Samba ao vivo','3Arena','Karaokê','House','House'].map((name,i)=>({
  id:`tokyo-${i+1}`, name, image:'venue-cover', genre:i===1?'Samba':i>3?'House':'Música', city:'São Paulo',
  place:'Tokyo', category:'Evento no local', date:`2026-10-${String(20+i).padStart(2,'0')}`, price:40+i*10,
}));
export const allEvents=[...events,...venueEvents];
export const venues = [
  {id:'moezinho', name:'Bar do Mãozinha', location:'São Paulo, SP'},
  {id:'gilberts', name:'Gilbertin Bar', location:'São Paulo, SP'},
  {id:'xipin', name:'Xiquin Bar', location:'São Paulo, SP'},
  {id:'luciardo', name:'Bar do Leandro', location:'São Paulo, SP'},
  {id:'pub', name:'Pub', location:'São Paulo, SP'},
  {id:'klipper', name:'Klippkroog', location:'São Paulo, SP'},
  {id:'tokyo', name:'Tokyo', location:'República, São Paulo', image:'venue-cover'},
];
export const promotion = {
  artistas: {label:'Sou artista', title:'Seu som merece novos encontros.', description:'Reúna sua agenda, apresente seu trabalho e ajude seus fãs a encontrar o próximo show.', image:'artist-promo', action:'Criar perfil de artista', features:[['Um perfil com a sua identidade','Sua história, suas redes e seus próximos shows no mesmo lugar.'],['Da descoberta ao encontro','Quem encontra seu trabalho também encontra onde ver você ao vivo.'],['Sua agenda sempre por perto','Reúna as datas e compartilhe seu perfil com quem acompanha você.']]},
  locais: {label:'Tenho um local', title:'Seu lugar. O próximo destino de alguém.', description:'Mostre o que faz seu espaço ser único e coloque sua programação no caminho de quem quer sair.', image:'venue-editorial', action:'Criar perfil de local', features:[['Um endereço para descobrir','Fotos, localização e programação ajudam as pessoas a escolher seu espaço.'],['Toda a programação reunida','Apresente seus próximos eventos em uma página fácil de encontrar e compartilhar.'],['Mais motivos para voltar','Quem segue seu local pode acompanhar o que vem por aí.']]},
  eventos: {label:'Organizo eventos', title:'Você faz acontecer. A descoberta começa aqui.', description:'Apresente seu evento com as informações que o público precisa para decidir ir.', image:'party', action:'Criar evento', features:[['O essencial, bem apresentado','Data, local, line-up e ingressos organizados na página do evento.'],['Um link que reúne tudo','Compartilhe a programação e facilite o caminho até o ingresso.'],['Conecte quem faz a cena','Associe artistas e locais para que cada perfil leve a uma nova descoberta.']]},
  promoters: {label:'Sou promoter', title:'Os melhores planos merecem ser compartilhados.', description:'Leve eventos para quem acompanha você e faça parte dos próximos encontros.', image:'promoter', action:'Criar perfil de promoter', features:[['Eventos que combinam com você','Escolha o que faz sentido para seu público e sua comunidade.'],['Divulgação com contexto','Compartilhe um evento com sua programação, artistas e localização.'],['Faça parte desde o começo','Prepare seu perfil para quando o programa de promoters estiver disponível.']]},
};
export const photo = name => `/images/${name}.webp`;
export const money = value => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(value);
export const dateLabel = date => new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'}).format(new Date(date+'T12:00:00'));
