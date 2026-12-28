/* The devices as geometry, for the pages that draw them live. PEAK3D() gives
   { THREE, load(id) }; load gives one device, centred and scaled to fit in a
   sphere of radius 1: { group, parts: [{ name, mesh, home, ex, seq, mid }] },
   with ready-made part positions so that a page can take it apart (pose).
   Needs js/models/<id>.js on the page and an importmap for three. */
window.PEAK3D = async () => {
  const [THREE, { GLTFLoader }, BGU] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/BufferGeometryUtils.js')]);
  const cache = {};
  const load = (id, crease = 0.6) => (cache[id] ||= (async () => {
    const text = atob(window.PS_MODELS[id]), bin = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bin[i] = text.charCodeAt(i);
    const gltf = await new Promise((r, j) => new GLTFLoader().parse(bin.buffer, '', r, j));
    const node = gltf.scene.getObjectByName(id); node.updateWorldMatrix(true, true);
    const solids = [], box = new THREE.Box3(), v = new THREE.Vector3();
    node.traverse((o) => { if (o.isMesh) { const [a, b] = o.name.replace(`${id}_`, '').split('__'); if (!b || b.startsWith('detail')) solids.push([a, o]); if (!b) box.expandByObject(o); } });
    const c = box.getCenter(new THREE.Vector3()); let far = 0;
    solids.forEach(([, o]) => { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) far = Math.max(far, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).distanceTo(c)); });
    const norm = new THREE.Matrix4().makeScale(1 / far, 1 / far, 1 / far).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
    const by = {}, meta = {};
    solids.forEach(([n, o]) => {
      let g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
      if (!g.index) g = BGU.mergeVertices(g);
      g = BGU.toCreasedNormals(g.applyMatrix4(o.matrixWorld).applyMatrix4(norm), crease);
      (by[n] ||= []).push(g.index ? g.toNonIndexed() : g); if (!o.name.includes('__')) meta[n] = o.userData || {};
    });
    const group = new THREE.Group(), parts = Object.entries(by).map(([name, gs]) => {
      const g = gs.length > 1 ? BGU.mergeGeometries(gs) : gs[0]; g.computeBoundingBox();
      const mid = g.boundingBox.getCenter(new THREE.Vector3()), e = (meta[name] || {}).ex || [0, 0, 0], mesh = new THREE.Mesh(g);
      group.add(mesh);
      return { name, mesh, mid, ex: new THREE.Vector3(e[0], e[2], -e[1]).multiplyScalar(1 / far), seq: (meta[name] || {}).seq || [0, 1] };
    });
    const first = Math.min(...parts.map((p) => p.seq[1]));
    // apart: 0 = together, 1 = apart; parts go one after the other
    const pose = (apart, reach = 1.3, radial = 0.35) => parts.forEach((p) => { const on = (p.seq[1] - first) / Math.max(1 - first, 1e-6), k = THREE.MathUtils.smootherstep(apart, 0.45 * (1 - on), 0.55 + 0.45 * (1 - on)); p.mesh.position.copy(p.ex).multiplyScalar(k * reach).addScaledVector(p.mid, k * radial); });
    return { id, group, parts, pose };
  })());
  return { THREE, load };
};
