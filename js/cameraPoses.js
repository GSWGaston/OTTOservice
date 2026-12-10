// Câmera da seção "Escolha o serviço" (carro 3D).
// Eixos do carro: x = frente (+), y = cima, z = lado esquerdo do carro (+). Unidade: metro, chão em y = 0.
// O carro mede ~4,3 m; a roda dianteira esquerda fica em (1.25, 0.30, 0.73).
// Cada pose: position = onde a câmera fica, target = para onde ela olha, fov = abertura (graus).
// hood: true abre o capô nessa pose. As chaves batem com data-pose dos botões no index.html.
export default {
  // Modelo .glb opcional: coloque o arquivo em models/car.glb e troque null por '/models/car.glb'.
  // Com null o site nem procura o arquivo (evita um erro 404 no console). Sem o arquivo, usa o carro procedural.
  model: '/models/car.glb',
  modelRotationY: Math.PI / 2,         // gire o .glb (radianos) se ele não estiver com a frente para +x
  duration: 1.2,             // segundos de cada transição
  hoodAngle: 0.6,            // quanto o capô abre (radianos)
  autoRotateSpeed: 0.6,      // giro lento na visão geral, antes do primeiro clique
  drag: { azimuth: 0.35, polar: 0.2, distance: 0.15 }, // folga do arraste depois de aproximar

  poses: {
    geral:            { position: [4.6, 1.9, 4.3],  target: [0, 0.6, 0],      fov: 32 },
    suspensao:        { position: [-0.4, 0.35, 2.6], target: [-1.2, 0.45, 0.8], fov: 34 },
    'ar-condicionado':{ position: [0.9, 1.7, 3.2],  target: [-0.2, 1.05, 0],   fov: 34 },
    freios:           { position: [2.3, 0.55, 2.6], target: [1.25, 0.32, 0.75], fov: 30 },
    oleo:             { position: [3.4, 2.4, 1.6],  target: [1.35, 0.7, 0],    fov: 34, hood: true },
    diagnostico:      { position: [4.3, 2.3, 0],    target: [1.2, 0.7, 0],     fov: 34, hood: true },
    alinhamento:      { position: [0, 0.6, 5.5],    target: [0, 0.35, 0.8],    fov: 34 },
    injecao:          { position: [3.4, 2.4, -1.6], target: [1.35, 0.7, 0],    fov: 34, hood: true },
    escapamento:      { position: [-4.0, 0.45, 2.2], target: [-1.9, 0.25, 0.4], fov: 34 },
  },
};
