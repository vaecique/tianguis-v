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
      [-89.6497866, 21.0328409],
      [-89.6492339, 21.0326372],
      [-89.6495451, 21.0318558],
      [-89.6501015, 21.0320662],
      [-89.6497866, 21.0328409]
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
