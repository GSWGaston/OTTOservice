// Câmera da seção "Escolha o serviço" (carro 3D).
// Eixos do carro: x = frente (+), y = cima, z = lado direito do carro (+); o motorista fica em z negativo. Unidade: metro, chão em y = 0.
// O carro mede ~4,3 m; as rodas ficam em x = 1.30 (frente) e -1.055 (trás), y = 0.28, z = ±0.64.
// Cada pose: position = onde a câmera fica, target = para onde ela olha, fov = abertura (graus).
// hood: true abre o capô nessa pose. As chaves batem com data-pose dos botões no index.html.
export default {
  // Modelo .glb opcional: coloque o arquivo em models/car.glb e troque null por '/models/car.glb'.
  // Com null o site nem procura o arquivo (evita um erro 404 no console). Sem o arquivo, usa o carro procedural.
  model: null,
  modelRotationY: 0,                   // gire o .glb (radianos) se ele não estiver com a frente para +x
  duration: 1.2,             // segundos de cada transição
  hoodAngle: 0.6,            // quanto o capô abre (radianos)
  doorAngle: 1.1,            // quanto a porta do motorista abre (radianos)
  autoRotateSpeed: 0.6,      // giro lento na visão geral, antes do primeiro clique
  drag: { azimuth: 0.35, polar: 0.2, distance: 0.15 }, // folga do arraste depois de aproximar

  poses: {
    geral:            { position: [4.6, 1.9, 4.3],  target: [0, 0.6, 0],      fov: 32 },
    suspensao:        { position: [-0.3, 0.35, 2.5], target: [-1.05, 0.42, 0.7], fov: 34 },
    // door: true abre a porta do motorista (lado z negativo); via: passa antes por essa pose (de fora da porta) e entra em linha reta.
    'ar-condicionado':{ position: [0.0, 1.0, -0.30], target: [0.58, 0.80, 0],   fov: 55, door: true, via: 'porta' },
    porta:            { position: [0.15, 1.05, -1.9], target: [0.08, 0.95, -0.3], fov: 45, door: true }, // só de passagem, sem botão
    freios:           { position: [2.35, 0.55, 2.5], target: [1.30, 0.30, 0.66], fov: 30 },
    oleo:             { position: [3.4, 2.4, 1.6],  target: [1.35, 0.7, 0],    fov: 34, hood: true },
    diagnostico:      { position: [4.3, 2.3, 0],    target: [1.2, 0.7, 0],     fov: 34, hood: true },
    alinhamento:      { position: [0, 0.6, 5.5],    target: [0, 0.35, 0.8],    fov: 34 },
    injecao:          { position: [3.4, 2.4, -1.6], target: [1.35, 0.7, 0],    fov: 34, hood: true },
    escapamento:      { position: [-4.0, 0.45, 2.2], target: [-1.9, 0.25, 0.4], fov: 34 },
  },
};
