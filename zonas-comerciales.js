// Catálogo de Tianguis, Mercados Municipales y Zonas de Comercio Local en Mérida
// Días: 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb

export const ZONAS_COMERCIALES = [
  // ============================================
  // TIANGUIS
  // ============================================
  {
    id: "caucel-discapacitados",
    categoria: "tianguis",
    nombre: "Tianguis de Ciudad Caucel",
    lugar: "Parque de C. 51-A / 39-A x 106 y 108, Ciudad Caucel",
    dias: [5, 0],
    diasTexto: "Viernes y Domingo",
    horario: "17:30 – 22:30",
    coords: [
      [-89.7176437, 21.005574],
      [-89.7162849, 21.0050263],
      [-89.7163652, 21.0045957],
      [-89.7167626, 21.0046861],
      [-89.7178228, 21.0051819],
      [-89.7176437, 21.005574]
    ]
  },
  
  {
    id: "tianguis-san-roque",
    categoria: "tianguis",
    nombre: "Tianguis de San Roque",
    lugar: "Parque de San José Tecoh (C. 54 x 139 y 147, Col. San José Tecoh)",
    dias: [0],
    diasTexto: "Domingo",
    horario: "06:00 – 14:00",
    coords: [
      [-89.6283211, 20.9204237],
      [-89.6273704, 20.9201801],
      [-89.6276204, 20.9192083],
      [-89.6276364, 20.9191636],
      [-89.6279165, 20.9182446],
      [-89.62875, 20.9182638],
      [-89.6284744, 20.9192551],
      [-89.6284608, 20.9192976],
      [-89.6283481, 20.920083],
      [-89.6283594, 20.9202135],
      [-89.6283292, 20.9203263],
      [-89.6283211, 20.9204237]
    ]
  },

  {
    id: "tianguis-madero",
    categoria: "tianguis",
    nombre: "Tianguis de la Madero",
    lugar: "Av. Madero / C. 31 x 32 y zona parque, Col. Francisco I. Madero",
    dias: [6, 0],
    diasTexto: "Sábado y Domingo",
    horario: "07:00 – 13:00",
    coords: [
      [-89.6578729, 20.9701708],
      [-89.656961, 20.96959],
      [-89.6575526, 20.9687811],
      [-89.6576867, 20.9688623],
      [-89.6574894, 20.9691556],
      [-89.6578172, 20.9693498],
      [-89.6580039, 20.9690756],
      [-89.6582196, 20.9692127],
      [-89.6580021, 20.9695376],
      [-89.6582215, 20.9696747],
      [-89.6578729, 20.9701708]
    ]
  },
  
  {
    id: "tianguis-fco-montejo-capilla",
    categoria: "tianguis",
    nombre: "Tianguis Francisco de Montejo (La Capilla)",
    lugar: "Parque de La Capilla (C. 51 x 54 y 56, Fracc. Francisco de Montejo)",
    dias: [4, 6],
    diasTexto: "Jueves y Sábado (noche)",
    horario: "18:00 – 22:30",
    coords: [
      [-89.6497866, 21.0328409],
      [-89.6492339, 21.0326372],
      [-89.6495451, 21.0318558],
      [-89.6501015, 21.0320662],
      [-89.6497866, 21.0328409]
    ]
  },

  {
    id: "tianguis-serapio-rendon",
    categoria: "tianguis",
    nombre: "Tianguis de Serapio Rendón",
    lugar: "C. 121 x 46, Col. Serapio Rendón (Sur)",
    dias: [1, 3, 5],
    diasTexto: "Lunes (mañana), Miércoles y Viernes (noche)",
    horario: "Lun: 07:30 – 13:00 | Mié y Vie: 18:00 – 22:30",
    coords: [
      [-89.6182436, 20.9321856],
      [-89.6182306, 20.9317209],
      [-89.6170806, 20.9317169],
      [-89.6170892, 20.9322117],
      [-89.6180174, 20.9321996],
      [-89.6182436, 20.9321856]
    ]
  },

  {
    id: "tianguis-esperanza",
    categoria: "tianguis",
    nombre: "Tianguis de la Esperanza",
    lugar: "Parque Col. Esperanza (C. 61 x 14 y 16, Col. Esperanza)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "07:00 – 13:00",
    coords: [
      [-89.5973766, 20.9647069],
      [-89.5977075, 20.96473],
      [-89.5976449, 20.9655738],
      [-89.5970079, 20.9655277],
      [-89.5970161, 20.9654032],
      [-89.596756, 20.9653848],
      [-89.5968857, 20.965334],
      [-89.5969914, 20.9652787],
      [-89.5970811, 20.9652217],
      [-89.5971536, 20.9651531],
      [-89.597227, 20.9650599],
      [-89.5972886, 20.9649557],
      [-89.5973414, 20.964835],
      [-89.5973766, 20.9647069]
    ]
  },

  {
    id: "tianguis-poligono-108",
    categoria: "tianguis",
    nombre: "Tianguis Polígono 108",
    lugar: "C. 31-A x 16, Col. Polígono 108 (Oriente)",
    dias: [2, 6],
    diasTexto: "Martes (mañana) y Sábado (noche)",
    horario: "Mar: 07:00 – 13:00 | Sáb: 17:30 – 22:30",
    coords: [
      [-89.5683377, 20.9894179],
      [-89.5676175, 20.9894305],
      [-89.5676408, 20.9900957],
      [-89.5683513, 20.9900686],
      [-89.5683377, 20.9894179]
    ]
  },

  {
    id: "tianguis-chuburna",
    categoria: "tianguis",
    nombre: "Tianguis de Chuburná",
    lugar: "Parque de Chuburná (C. 21 x 20, Col. Chuburná de Hidalgo)",
    dias: [0],
    diasTexto: "Domingo",
    horario: "07:00 – 13:00",
    coords: [
      [-89.6336314, 21.0133766],
      [-89.6331803, 21.0133619],
      [-89.6332479, 21.0119252],
      [-89.6333156, 21.0119252],
      [-89.6332761, 21.0128725],
      [-89.6336648, 21.0129161],
      [-89.6336314, 21.0133766]
    ]
  },

  {
    id: "tianguis-maria-luisa",
    categoria: "tianguis",
    nombre: "Tianguis de María Luisa",
    lugar: "Parque María Luisa (C. 21 x 20, Col. María Luisa)",
    dias: [2, 4],
    diasTexto: "Martes (mañana) y Jueves (noche)",
    horario: "Mar: 07:00 – 13:00 | Jue: 17:30 – 22:00",
    coords: [
      [-89.6067354, 20.9351943],
      [-89.606146, 20.9357725],
      [-89.6058671, 20.9355514],
      [-89.6063772, 20.9349493],
      [-89.6063997, 20.9349521],
      [-89.6064204, 20.9349528],
      [-89.6064425, 20.93495],
      [-89.606464, 20.9349457],
      [-89.6067354, 20.9351943]
    ]
  },

  {
    id: "tianguis-fracc-del-parque",
    categoria: "tianguis",
    nombre: "Tianguis Fraccionamiento del Parque",
    lugar: "C. 10 x 57 y 59, Fracc. del Parque",
    dias: [2, 6, 0],
    diasTexto: "Martes, Sábado y Domingo",
    horario: "17:30 – 22:30",
    coords: [
      [-89.5832275, 20.9698434],
      [-89.5829178, 20.9698434],
      [-89.5828575, 20.967733],
      [-89.5831551, 20.9677255],
      [-89.5831712, 20.9689159],
      [-89.5832275, 20.9698434]
    ]
  },

  {
    id: "tianguis-porvenir",
    categoria: "tianguis",
    nombre: "Tianguis del Porvenir",
    lugar: "C. 51 x 132, Col. El Porvenir (Poniente)",
    dias: [3],
    diasTexto: "Miércoles",
    horario: "07:00 – 13:00",
    coords: [
      [-89.6641091, 20.9949563],
      [-89.6643526, 20.9946225],
      [-89.6649146, 20.9949793],
      [-89.6646786, 20.9953081],
      [-89.6641091, 20.9949563]
    ]
  },

  {
    id: "tianguis-los-reyes",
    categoria: "tianguis",
    nombre: "Tianguis de Los Reyes",
    lugar: "C. 17 x 38 y 40, Col. Los Reyes (Oriente)",
    dias: [4, 0],
    diasTexto: "Jueves y Domingo",
    horario: "07:00 – 13:00",
    coords: [
      [-89.5748716, 20.9784457],
      [-89.5748294, 20.9782134],
      [-89.5753111, 20.9781383],
      [-89.5753043, 20.9777638],
      [-89.5742693, 20.9779573],
      [-89.5742722, 20.9785734],
      [-89.5748716, 20.9784457]
    ]
  },

  {
    id: "tianguis-chenku",
    categoria: "tianguis",
    nombre: "Tianguis de Chenkú",
    lugar: "C. 19 x 36 y 38, Fracc. Chenkú (Norponiente)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "17:30 – 22:30",
    coords: [
      [-89.6513146, 21.0099408],
      [-89.6505035, 21.0092346],
      [-89.6510898, 21.0086285],
      [-89.6513167, 21.0088129],
      [-89.65122, 21.0089208],
      [-89.6511423, 21.0090444],
      [-89.6511003, 21.0091621],
      [-89.6510877, 21.0092837],
      [-89.6511255, 21.0094367],
      [-89.6511927, 21.0095956],
      [-89.651281, 21.0097309],
      [-89.6513903, 21.0098604],
      [-89.6513146, 21.0099408]
    ]
  },

  {
    id: "tianguis-macroplaza-ctm",
    categoria: "tianguis",
    nombre: "Tianguis Macroplaza / Polígono CTM",
    lugar: "C. 35 x 20, Col. Polígono CTM (zona cercana a Macroplaza)",
    dias: [3, 5],
    diasTexto: "Miércoles y Viernes",
    horario: "17:00 – 22:00",
    coords: [
      [-89.5726609, 20.9981278],
      [-89.5718165, 20.9985032],
      [-89.5717866, 20.9984731],
      [-89.5717472, 20.9984485],
      [-89.5717016, 20.9984357],
      [-89.5716645, 20.9984384],
      [-89.5716396, 20.9983688],
      [-89.5716228, 20.9983138],
      [-89.571609, 20.9982388],
      [-89.5716062, 20.998159],
      [-89.571604, 20.9980768],
      [-89.5715913, 20.997087],
      [-89.5722729, 20.997743],
      [-89.5726609, 20.9981278]
    ]
  },

  {
    id: "tianguis-chenku",
    categoria: "tianguis",
    nombre: "Tianguis de Chenkú",
    lugar: "C. 19 x 36 y 38, Fracc. Chenkú (Norponiente)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "17:30 – 22:30",
    coords: [
      [-89.6513146, 21.0099408],
      [-89.6505035, 21.0092346],
      [-89.6510898, 21.0086285],
      [-89.6513167, 21.0088129],
      [-89.65122, 21.0089208],
      [-89.6511423, 21.0090444],
      [-89.6511003, 21.0091621],
      [-89.6510877, 21.0092837],
      [-89.6511255, 21.0094367],
      [-89.6511927, 21.0095956],
      [-89.651281, 21.0097309],
      [-89.6513903, 21.0098604],
      [-89.6513146, 21.0099408]
    ]
  },

  {
    id: "tianguis-chenku",
    categoria: "tianguis",
    nombre: "Tianguis de Chenkú",
    lugar: "C. 19 x 36 y 38, Fracc. Chenkú (Norponiente)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "17:30 – 22:30",
    coords: [
      [-89.6513146, 21.0099408],
      [-89.6505035, 21.0092346],
      [-89.6510898, 21.0086285],
      [-89.6513167, 21.0088129],
      [-89.65122, 21.0089208],
      [-89.6511423, 21.0090444],
      [-89.6511003, 21.0091621],
      [-89.6510877, 21.0092837],
      [-89.6511255, 21.0094367],
      [-89.6511927, 21.0095956],
      [-89.651281, 21.0097309],
      [-89.6513903, 21.0098604],
      [-89.6513146, 21.0099408]
    ]
  },

  {
    id: "tianguis-santa-rosa",
    categoria: "tianguis",
    nombre: "Tianguis de Santa Rosa",
    lugar: "C. 97 x 46 y 46-A, Col. Santa Rosa (Sur)",
    dias: [3],
    diasTexto: "Miércoles",
    horario: "07:00 – 13:00",
    coords: [
      [-89.6177815, 20.9467631],
      [-89.6178347, 20.946732],
      [-89.6173851, 20.945946],
      [-89.6169067, 20.9462005],
      [-89.6169908, 20.9463225],
      [-89.617079, 20.9462735],
      [-89.6171865, 20.9462122],
      [-89.6172522, 20.9461809],
      [-89.6173286, 20.9461776],
      [-89.6173979, 20.9462033],
      [-89.6174552, 20.9462479],
      [-89.6175089, 20.9462981],
      [-89.6175556, 20.9463659],
      [-89.6177815, 20.9467631]
    ]
  },

  {
    id: "tianguis-mulsay-caimede",
    categoria: "tianguis",
    nombre: "Tianguis de Mulsay / Caimede",
    lugar: "C. 67 x 116-A, Col. Jardines de Mulsay (Poniente)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "17:30 – 22:30",
    coords: [
      [-89.6606829, 20.9606416],
      [-89.6586484, 20.9609176],
      [-89.6584853, 20.9600095],
      [-89.6604946, 20.9596567],
      [-89.6606829, 20.9606416]
    ],
    huecos: [
      [
        [-89.6604302, 20.9597524],
        [-89.6601421, 20.9597991],
        [-89.660054, 20.9598485],
        [-89.6594955, 20.9599473],
        [-89.6594015, 20.9599171],
        [-89.6587884, 20.960019],
        [-89.6589061, 20.9608225],
        [-89.6594821, 20.9607497],
        [-89.6594491, 20.9604927],
        [-89.6597632, 20.9604572],
        [-89.6597936, 20.9607008],
        [-89.6599098, 20.9606997],
        [-89.6600213, 20.9606816],
        [-89.6601445, 20.9606311],
        [-89.6602509, 20.9605538],
        [-89.6603295, 20.9604947],
        [-89.6604121, 20.9603866],
        [-89.6604721, 20.9602723],
        [-89.6605058, 20.9601713],
        [-89.660516, 20.9601106],
        [-89.6605185, 20.9600468],
        [-89.6604737, 20.9597902],
        [-89.6604302, 20.9597524]
      ]
    ]
  },

  {
    id: "tianguis-vicente-solis",
    categoria: "tianguis",
    nombre: "Tianguis de Vicente Solís",
    lugar: "C. 30 x 79 y 81, Col. Vicente Solís (Sur-Oriente)",
    dias: [5],
    diasTexto: "Viernes",
    horario: "07:00 – 13:00",
    coords: [
      [-89.6086405, 20.9482581],
      [-89.6079986, 20.9480988],
      [-89.6079235, 20.948385],
      [-89.6078888, 20.9483724],
      [-89.6079611, 20.9480889],
      [-89.6069609, 20.9478469],
      [-89.6068773, 20.9481668],
      [-89.6068339, 20.948156],
      [-89.6069195, 20.9478391],
      [-89.6063883, 20.9477154],
      [-89.6063969, 20.9476785],
      [-89.6069287, 20.9477987],
      [-89.6070041, 20.9474922],
      [-89.607045, 20.9475029],
      [-89.6069696, 20.94781],
      [-89.6086029, 20.9482104],
      [-89.6085174, 20.9481255],
      [-89.6085339, 20.9480827],
      [-89.6092283, 20.9474318],
      [-89.6090772, 20.9472796],
      [-89.6091179, 20.9472554],
      [-89.6091824, 20.9473214],
      [-89.6092621, 20.9473997],
      [-89.6093571, 20.9473157],
      [-89.6093843, 20.94735],
      [-89.6092925, 20.9474275],
      [-89.6093799, 20.9475257],
      [-89.6093425, 20.9475517],
      [-89.6092608, 20.9474618],
      [-89.6085421, 20.9481178],
      [-89.6086642, 20.9482363],
      [-89.6086405, 20.9482581]
    ]
  },

  {
    id: "tianguis-amalia-solorzano",
    categoria: "tianguis",
    nombre: "Tianguis de Amalia Solórzano",
    lugar: "Col. Amalia Solórzano (Oriente)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "17:30 – 22:30",
    coords: [
      [-89.5717016, 20.9649635],
      [-89.5711927, 20.9648924],
      [-89.5713282, 20.9638918],
      [-89.5718415, 20.9639548],
      [-89.5717016, 20.9649635]
    ]
  },

  {
    id: "tianguis-azcorra",
    categoria: "tianguis",
    nombre: "Tianguis de Azcorra",
    lugar: "Parque Azcorra (C. 28 x 71, Col. Azcorra)",
    dias: [3, 0],
    diasTexto: "Miércoles y Domingo",
    horario: "07:00 – 13:00",
    coords: [
      [-89.6025856, 20.9525038],
      [-89.6023027, 20.9521851],
      [-89.6029492, 20.9516666],
      [-89.6032366, 20.9519894],
      [-89.6025856, 20.9525038]
    ]
  },

  {
    id: "tianguis-tixcacal-opichen",
    categoria: "tianguis",
    nombre: "Tianguis de Tixcacal Opichén",
    lugar: "Fracc. Tixcacal Opichén (Poniente)",
    dias: [4, 0],
    diasTexto: "Jueves y Domingo",
    horario: "17:30 – 22:30",
    coords: [
      [-89.6894823, 20.9510637],
      [-89.6886847, 20.9511729],
      [-89.6885842, 20.950495],
      [-89.6893839, 20.9503878],
      [-89.6894823, 20.9510637]
    ]
  },

  {
    id: "tianguis-vergel-2-amistad",
    categoria: "tianguis",
    nombre: "Tianguis Vergel II (La Amistad)",
    lugar: "Parque La Amistad, Fracc. Vergel II (Oriente)",
    dias: [4, 0],
    diasTexto: "Jueves y Domingo",
    horario: "17:30 – 22:30",
    coords: [
      [-89.5852433, 20.9537469],
      [-89.5852932, 20.9544539],
      [-89.5843127, 20.9545005],
      [-89.5842728, 20.9537837],
      [-89.5852433, 20.9537469]
    ]
  },

  {
    id: "tianguis-vergel-3-ctm",
    categoria: "tianguis",
    nombre: "Tianguis Vergel III (CTM)",
    lugar: "Fracc. Vergel III / CTM (Oriente)",
    dias: [5, 0],
    diasTexto: "Viernes y Domingo",
    horario: "17:30 – 22:30",
    coords: [
      [-89.5797387, 20.9490185],
      [-89.5791249, 20.949032],
      [-89.5793797, 20.9481923],
      [-89.5797147, 20.9482686],
      [-89.5797387, 20.9490185]
    ]
  },

  {
    id: "tianguis-misne",
    categoria: "tianguis",
    nombre: "Tianguis de Misné",
    lugar: "Fracc. Misné (Oriente)",
    dias: [2, 5],
    diasTexto: "Martes y Viernes",
    horario: "17:30 – 22:30",
    coords: [
      [-89.575948, 20.9546593],
      [-89.5757705, 20.9553746],
      [-89.5749389, 20.9552322],
      [-89.5751396, 20.9544701],
      [-89.575948, 20.9546593]
    ]
  },
  // ============================================
  // MERCADOS MUNICIPALES
  // ============================================
  {
    id: "mercado-san-roque",
    categoria: "mercado",
    nombre: "Mercado de San Roque",
    lugar: "C. 54 x 139 y 147, Col. San José Tecoh",
    dias: [0, 1, 2, 3, 4, 5, 6],
    diasTexto: "Lunes a Domingo (todos los días)",
    horario: "06:00 – 14:00",
    coords: [
      [-89.6282948, 20.9190414],
      [-89.6279445, 20.9189526],
      [-89.6280386, 20.9186489],
      [-89.6281084, 20.9186652],
      [-89.6281301, 20.9185879],
      [-89.6284091, 20.9186652],
      [-89.6282948, 20.9190414]
    ]
  }

  // ============================================
  // ZONAS DE COMERCIO LOCAL / INFORMAL
  // ============================================
];
