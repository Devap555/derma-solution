import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Layers, RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { skinModel } from './skinModel'
import type { SceneId } from './MedicineGuide'

export default function SkinViewer({ sceneId, title }: { sceneId: SceneId; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const [fallback,setFallback] = useState(false)
  const [split,setSplit] = useState(false)
  const target = useRef({ angle: 0, split: false, moved: false })
  useEffect(() => {
    const el = canvas.current
    if (!el || fallback) return
    const context = el.getContext('webgl2',{alpha:true,antialias:true})
    if (!context) { setFallback(true); return }
    const renderer = new THREE.WebGLRenderer({canvas:el,context,alpha:true,antialias:true})
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
    const camera = new THREE.OrthographicCamera(-3,3,2,-2,.1,50)
    camera.position.set(0,5.3,9)
    camera.lookAt(0,0,0)
    const scene = new THREE.Scene()
    const key = new THREE.DirectionalLight('#fff6ec',2.05)
    key.position.set(-4,7,5)
    scene.add(key,new THREE.HemisphereLight('#fffcfa','#ffc6b2',1.65))
    const model = skinModel(sceneId)
    scene.add(model.root)
    let separation=0
    const control = target.current
    control.angle=0
    control.moved=false
    const resize = new ResizeObserver(()=>{
      const {clientWidth:w,clientHeight:h}=el
      if(!w || !h) return
      dirty=true
      renderer.setSize(w,h,false)
      const height = Math.max(4.35,5.2*h/w)
      camera.left= -height*w/h/2
      camera.right= -camera.left
      camera.top=height/2
      camera.bottom=-height/2
      camera.updateProjectionMatrix()
    })
    resize.observe(el)
    let frame=0, visible=false, dirty=true
    const start=performance.now()
    function render(now:number) {
      const time=(now-start)/1000
      const gap=control.split ? .43 : 0
      const angle=control.angle+.38+(reduced||control.moved ? 0 : Math.sin(time*.58)*.22)
      const moving=Math.abs(model.root.rotation.y-angle)>.0001 || Math.abs(gap-separation)>.0001
      if (dirty || moving || (!reduced && !control.moved)) {
        model.root.rotation.y+=(angle-model.root.rotation.y)*(reduced ? 1 : .125)
        separation+=(gap-separation)*(reduced ? 1 : .15)
        model.layers[0].position.y=-separation
        model.layers[2].position.y=separation
        renderer.render(scene,camera)
        dirty=false
      }
      if (visible) frame=requestAnimationFrame(render)
    }
    const viewport=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) frame=requestAnimationFrame(render)
    })
    viewport.observe(el)
    const lost=()=>setFallback(true)
    el.addEventListener('webglcontextlost',lost)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      viewport.disconnect()
      el.removeEventListener('webglcontextlost',lost)
      model.dispose()
      renderer.dispose()
    }
  },[sceneId,reduced,fallback])

  const rotate = (change:number) => {
    target.current.moved=true
    target.current.angle+=change
  }
  function separate(value:boolean) {
    target.current.split=value
    setSplit(value)
  }
  return <div className="skin-view">
    {fallback ? <div className="layer-diagram" role="img" aria-label="Skin layers from outside to inside">
      <span>Epidermis</span><span>Dermis</span><span>Hypodermis</span>
      <small>3D view requires WebGL 2. The text describes each condition.</small>
    </div> : <>
      <canvas ref={canvas} role="img" aria-label={'3D skin cutaway. ' + title}
        onPointerDown={event=>event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={event=>{ if(event.currentTarget.hasPointerCapture(event.pointerId)) rotate(event.movementX * .012) }} />
      <div className="skin-controls">
        <button aria-label="Rotate left" onClick={()=>rotate(-.5)}><ChevronLeft size={18}/></button>
        <button aria-label="Reset model" onClick={()=>{target.current.angle=0;target.current.moved=false; separate(false)}}><RotateCcw size={16}/></button>
        <button aria-label="Rotate right" onClick={()=>rotate(.5)}><ChevronRight size={18}/></button>
        <button aria-pressed={split} onClick={()=>separate(!split)}><Layers size={17}/>{split?'Join layers':'Separate layers'}</button>
      </div>
    </>}
  </div>
}
