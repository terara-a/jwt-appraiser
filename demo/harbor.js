import * as T from './three.js';

export function harbor(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, .1, 150);
  const sun = new T.DirectionalLight(0xffe6b6, 2.2);
  sun.position.set(-5,7,3);
  scene.add(sun, new T.HemisphereLight(0xfff7eb, 0xb78d87, 1.9));
  scene.fog = new T.FogExp2(0xffe6c5,.026);
  const wood = 0x59382a, cream = 0xffedbe, red = 0xb83f2d, navy = 0x193848;
  const box = new T.BoxGeometry();
  const ball = new T.IcosahedronGeometry(1,1);
  const tube = new T.CylinderGeometry(1,1,1,16);
  function part(parent, geometry, color, x,y,z, w,h,d) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({color, flatShading:true}));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }
  function group(x,y,z) {
    const root = new T.Group();
    root.position.set(x,y,z);
    scene.add(root);
    return root;
  }

  part(scene,box,0x258899,0,-.2,-35,160,.3,80);
  for (let i=0;i<56;i++) {
    part(scene,box,0x8dcfc6,Math.sin(i*39)*18,0,-2-i%19,.3+i%5*.3,.02,.08);
  }
  for (let i=-6;i<=6;i++) {
    part(scene,new T.ConeGeometry(6,5+i*i%7,6),0x45747b,i*6,0,-31,1,1,1);
    part(scene,ball,cream,i*6,6+i*i%5,-23,3,.55,1);
  }
  const beacon = group(-6,0,-8);
  beacon.scale.setScalar(.9);
  part(beacon,ball,0x465454,0,0,0,3,.9,2);
  for (let i=0;i<5;i++) {
    const r = .87-i*.09;
    part(beacon,new T.CylinderGeometry(r-.09,r,1,12),i%2 ? red : cream,0,i+1,0,1,1,1);
  }
  part(beacon,tube,navy,0,5.5,0,.85,.18,.85);
  part(beacon,tube,0xffcf55,0,6,0,.46,.8,.46);
  part(beacon,new T.ConeGeometry(.78,.85,12),red,0,6.8,0,1,1,1);

  const ship = group(6,0,-9);
  part(ship,new T.CylinderGeometry(3,2.4,1,8),navy,0,.5,0,1,1,.4);
  part(ship,box,cream,0,1.5,0,3.6,1,1.5);
  part(ship,box,red,0,2,0,4,.16,1.7);
  part(ship,tube,red,.8,2.6,0,.4,1.2,.4);
  part(ship,tube,navy,.8,3.2,0,.43,.25,.43);
  for (let i=-2;i<=2;i++) part(ship,box,navy,i*.68,1.55,.76,.42,.46,.1);
  for (const side of [-1,1]) {
    part(scene,box,wood,side*3.5,2,1,.25,6,.45);
    part(scene,box,wood,side*6,1,-2,12,.15,.15);
    for (let i=1;i<=6;i++) part(scene,box,wood,side*i*2,.5,-2,.22,1.6,.22);
  }
  part(scene,box,wood,0,.57,1.7,30,.6,1);
  part(scene,box,0xb07a43,0,.87,1.7,30,.06,1);

  // Each visitor has a different cap, coat and face.
  const visitors = new Map();
  for (const [id,coat,skin,hair] of [
    ['mio',0x26736b,0xe6a478,0x582b21],
    ['gen',navy,0xbc8059,0xd5cbbb],
    ['suzu',0x853b56,0xf2bf92,0x342331],
    ['ren',0xcb702a,0xb57951,0x322728],
    ['noa',0x375482,0xe7ae84,0x562f26],
    ['kai',0x657034,0xd69566,0x312721]
  ]) {
    const root = group(0,0,0);
    visitors.set(id,root);
    part(root,ball,coat,0,1,0,1,1.15,.55);
    part(root,ball,hair,0,2.57,-.2,.84,.91,.73);
    part(root,ball,skin,0,2.52,.08,.72,.83,.68);
    for (const side of [-1,1]) {
      part(root,ball,skin,side*.69,2.45,0,.14,.2,.16);
      part(root,ball,0x301d19,side*.28,2.56,.71,.056,.09,.045);
      part(root,box,hair,side*.29,2.74,.69,.2,.045,.04).rotation.z = side*.12;
      part(root,ball,coat,side*.85,1.14,0,.31,.68,.4).rotation.z = side*.25;
      if (id==='noa') part(root,ball,navy,side*.74,2.5,.02,.15,.29,.29);
      if (id==='ren') part(root,new T.TorusGeometry(.19,.04,6,16),navy,side*.27,3.19,.83,1,1,1);
      if (id==='suzu') part(root,ball,hair,side*.7,2.14,-.1,.27,.62,.35);
    }
    part(root,ball,skin,0,2.38,.75,.09,.1,.09);
    part(root,box,0x813f31,0,2.18,.71,.24,.04,.04);
    if (id==='gen' || id==='kai') part(root,ball,hair,0,2.28,.75,.36,.08,.09);
    part(root,tube,id==='gen' ? cream : red,0,1.85,0,.58,.29,.57);
    part(root,ball,id==='gen' ? cream : coat,0,3.2,0,.88,.46,.86);
    part(root,tube,id==='suzu' ? red : navy,0,3,.25,.87,.09,.88);
    part(root,ball,0xf7b84f,0,3.23,.85,.14,.14,.055);
    for (let j=0;j<3;j++) part(root,ball,cream,0,1.55-j*.27,.54,.055,.055,.05);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pan = 0;
  canvas.addEventListener('pointermove', e => {
    if (!reduced.matches) pan = (e.offsetX/canvas.clientWidth-.5)*1.6;
  });
  new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
  }).observe(canvas);
  let motion;
  function walk(root, entering, direction) {
    if (reduced.matches) {
      root.visible = entering;
      root.position.set(0,0,0);
      root.rotation.set(0,0,0);
      return;
    }
    // Walk from beyond the visible edge to the counter, or back out of frame.
    const edge = 6*Math.tan(T.MathUtils.degToRad(camera.fov/2))*canvas.clientWidth/canvas.clientHeight+1.6;
    return new Promise(resolve => {
      motion = {root, entering, direction, edge, start:performance.now(), resolve};
    });
  }

  let last = 0;
  renderer.setAnimationLoop(ms => {
    if (ms-last<33) return;
    last = ms;
    const t = reduced.matches ? 0 : ms/1000;
    camera.position.set(pan,2.35,6);
    camera.lookAt(0,2.15,0);
    ship.position.y = Math.sin(t)*.1;
    for (const v of visitors.values()) v.position.y = Math.sin(t*2)*.022;
    if (motion) {
      const {root,entering,direction,edge,start,resolve} = motion;
      const progress = Math.min(1,Math.max(0,(ms-start)/800));
      const away = entering ? 1-progress : progress;
      const stride = away*away*edge;
      root.position.x = (entering ? -1 : direction)*stride;
      root.position.y += Math.abs(Math.sin(stride*3))*.085;
      root.rotation.y = direction*Math.min(1,away*3)*1.12;
      root.rotation.z = Math.sin(stride*3)*.035;
      if (progress === 1) {
        root.visible = entering;
        motion = null;
        resolve();
      }
    }
    renderer.render(scene,camera);
  });
  function enter({day,slot,id}) {
    const foggy = day === 2;
    scene.fog.density = foggy ? .078 : .026;
    scene.fog.color.set(foggy ? 0xc7d4d6 : 0xffe6c5);
    visitors.forEach((v,key) => v.visible = key===id);
    scene.background = new T.Color(foggy ? 0xc7d4d6 : [0x93d8eb,0x5abde3,0xffa46d][slot]);
    sun.color.set(slot===2 ? 0xff9955 : 0xffe6b6);
    return walk(visitors.get(id),true,1);
  }
  return {enter, leave: (id,allow) => walk(visitors.get(id),false,allow ? 1 : -1)};
}
