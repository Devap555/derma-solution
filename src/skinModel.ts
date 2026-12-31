import * as THREE from 'three'
import type { SceneId } from './MedicineGuide'

// Cutaway with a shared, undulating boundary between the epidermis and dermis.
export function skinModel(id: SceneId) {
  const root = new THREE.Group()
  const layers = [new THREE.Group(),new THREE.Group(),new THREE.Group()]
  const [fat, dermis, surface] = layers
  root.add(...layers)
  const materials = new Map<string, THREE.MeshStandardMaterial>()
  const ball = new THREE.SphereGeometry(1, 18, 12)
  function mesh(parent: THREE.Group, geo: THREE.BufferGeometry, color: string) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color,roughness:0.76}))
    const item = new THREE.Mesh(geo, materials.get(color))
    parent.add(item)
    return item
  }
  function oval(group: THREE.Group, color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    const item = mesh(group,ball,color)
    item.position.set(x,y,z)
    item.scale.set(sx,sy,sz)
    return item
  }
  function tube(group: THREE.Group, path: number[][], color: string, radius: number) {
    const line = new THREE.CatmullRomCurve3(path.map(([x,y,z]) => new THREE.Vector3(x,y,z)))
    mesh(group,new THREE.TubeGeometry(line,24,radius,8),color)
  }
  const top = (x: number,z: number) => {
    const r = x*x + (z-.24)**2
    const patch = id==='acne' ? .32 * Math.exp(-r*5) : id==='psoriasis' ? .16 * Math.exp(-r*r*.55) : 0
    return .71 + .012*Math.sin(6*x+z)*Math.cos(6*z)+patch
  }
  const seam = (x:number,z:number) => .48 + .04*Math.sin(11*x+z) + .018*Math.sin(14*z)
  function slab(parent: THREE.Group, color: string, bottom: (x:number,z:number)=>number, upper: (x:number,z:number)=>number) {
    const box = new THREE.BoxGeometry(3.9,1,2.55,52,1,34)
    const a = box.attributes.position
    for(let i=0;i<a.count;i++) {
      const x=a.getX(i), z=a.getZ(i)
      a.setY(i,(a.getY(i)>0 ? upper : bottom)(x,z))
    }
    box.computeVertexNormals()
    mesh(parent,box,color)
  }
  slab(fat,'#eab35d',()=>-1.1,()=>-.56)
  for(let j=0;j<2;j++) for(let i=0;i<13;i++){
    oval(fat,(i+j)%2?'#f3bb63':'#ffd483',-1.8+i*.30+.035*j,-.96+.253*j,1.215,.162,.132+.015*Math.sin(i*3+j),.13)
  }
  slab(dermis,'#df8875',()=>-.56,seam)
  slab(surface,'#ecaa88',seam,(x,z)=>top(x,z)-.045)
  slab(surface,'#f2c2a0',(x,z)=>top(x,z)-.045,top)
  for (const offset of [-1,1]) {
    const row = Array.from({length:15},(_,i)=>[-1.94+i*.277,-.35+offset*.07+.048*Math.cos(i),1.284])
    const color = offset===1?'#b23745':'#50688c'
    tube(dermis,row,color,.032)
    for(const i of [2,6,10]){
      const [x,y,z] = row[i]
      tube(dermis,[[x,y,z],[x+.08*offset,-.14,z],[x-.06*offset,.15,z],[x,.32,z],[x+.12,.14,z],[x+.21,y,z]],color,.013)
    }
  }
  for (const x of [-1.15,1.06]) {
    const strand = [[x+.18,-.32,1.31],[x+.1,-.1,1.31],[x,.46,1.29]]
    tube(dermis,strand,'#ab554b',.102)
    oval(dermis,'#a24b47',x+.18,-.31,1.32,.128,.16,.09)
    for(const dx of [.14,.23,.18]) oval(dermis,'#f9cf87',x+dx,.23+Math.sin(dx*39)*.07,1.33,.085,.105,.062)
    tube(dermis,strand,'#653827',.04)
    tube(surface,[[x,.46,1.29],[x-.04,.72,1.27],[x-.14,1.01,1.2],[x-.22,1.13,1.17]],'#583427',.026)
  }
  if (id==='acne') {
    oval(surface,'#d97567',0,.765,.24,.53,.286,.5)
    oval(surface,'#f9deae',0,1.026,.24,.18,.087,.175)
    oval(surface,'#a0523b',0,1.105,.24,.085,.018,.08)
  }
  if (id==='psoriasis' || id==='eczema') {
    const scales=id==='psoriasis'
    for(let i=0;i<48;i++){
      const angle=i*2.4,r=Math.sqrt((i+.4)/48)
      const x=Math.cos(angle)*r*1.15,z=.05+Math.sin(angle)*r*.86
      oval(surface,i%2?'#d87a68':'#e78c78',x,top(x,z),z,.285,.055,.202)
      if(scales) {
        const flake=oval(surface,i%3?'#ffe0ca':'#ffefdf',x,top(x,z)+.064,z,.185,.032,.12)
        flake.rotation.z=.12*Math.sin(i)
      }
    }
    if(!scales) for(let j=-2;j<3;j++){
      const crack = Array.from({length:10},(_,i)=>{
        const x=j*.45+.102*Math.sin(i*3.7+j), z=i*.155-.67
        return [x,top(x,z)+.049,z]
      })
      tube(surface,crack,'#aa5542',.016)
      for(const k of [2,5]) {
        const [x,y,z] = crack[k]
        tube(surface,[[x,y,z],[x+.114,y+.009,z+.06],[x+.315,y,z-.02]],'#b35945',.013)
      }
    }
  }
  return { root, layers, dispose(){
    const geometries = new Set<THREE.BufferGeometry>()
    root.traverse(node=>{ if(node instanceof THREE.Mesh) geometries.add(node.geometry) })
    geometries.forEach(geo=>geo.dispose())
    materials.forEach(material=>material.dispose())
  }}
}
