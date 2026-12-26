import StageWorker from './stage.worker.ts?worker&inline'
import { engine, type Command, type Message, type Reply, type SheetName, type View } from './render.ts'
import droplets from './droplets.webp'
import extras from './extras.webp'
import orbs from './orbs.webp'
import swimmers from './swimmers.webp'

// Keep one copy for both canvases and for offline context restoration.
const [orbSheet, extraSheet, dropSheet, swimmerSheet] = await Promise.all(
  [orbs, extras, droplets, swimmers].map(async url => {
    const response = await fetch(url)
    if (!response.ok) throw Error('Missing mobile artwork')
    return response.blob()
  })
)
export const boardSheets = {orbs:orbSheet, extras:extraSheet, droplets:dropSheet, swimmers:swimmerSheet}
export const burstSheets = {droplets:dropSheet}

// These two fallback images live for the lifetime of the game document.
const style=document.createElement('style')
style.textContent=`.swimBody>span{background-image:url("${URL.createObjectURL(swimmerSheet)}")}
.mobileArt :is(#board,#glowGrid) .bubble:not(.power) .orb::before{background-image:url("${URL.createObjectURL(orbSheet)}")}`

type Stage={open:()=>void;receive:(reply:Reply)=>void}
const stages:Stage[]=[]
// Undefined until needed, null when this page cannot use a drawing worker.
let worker:Worker|null|undefined
function drawingWorker() {
  if(worker!==undefined)return worker
  if(!HTMLCanvasElement.prototype.transferControlToOffscreen || typeof Worker==='undefined')return worker=null
  try {
    const w=worker=new StageWorker()
    w.onmessage=({data})=>stages[data.id].receive(data.reply)
    w.onerror=e=>{
      e.preventDefault()
      retire()
    }
  } catch { worker=null }
  return worker
}
function retire() {
  if(!worker)return
  worker.terminate()
  worker=null
  for(const stage of stages){
    stage.receive('lost')
    stage.open()
  }
}

export function createStage(sources:Partial<Record<SheetName,Blob>>,changed:()=>void) {
  style.isConnected || document.head.append(style)
  let canvas:HTMLCanvasElement, send:(message:Message)=>void, view='', live=false
  let queue:Command[]=[], shown:(()=>void)|undefined
  const id=stages.length
  const keys=new WeakMap<Element,number>()
  let count=0, bursts=0
  function key(el:Element) {
    let n=keys.get(el)
    if(!n)keys.set(el,n=++count)
    return n
  }
  function open() {
    canvas?.remove()
    canvas=document.createElement('canvas')
    canvas.className='stage'
    view=''
    const thread=drawingWorker()
    if(thread){
      const surface=canvas.transferControlToOffscreen()
      thread.postMessage({id,message:{open:surface,sources}},[surface])
      send=message=>thread.postMessage({id,message})
    }else{
      send=engine(receive)
      send({open:canvas,sources})
    }
  }
  function receive(reply:Reply) {
    if(reply==='empty'){
      // Discard the transparent layer only after the last live particle.
      if(bursts>0)bursts--
      if(!bursts)canvas.hidden=true
    }else if(reply==='shown')shown?.()
    else if(reply==='failed')retire()
    else {
      live=reply==='ready'
      if(!live)bursts=0
      changed()
    }
  }
  stages.push({open,receive})
  open()
  return {
    get live(){return live},
    get canvas(){return canvas},
    key,
    // One message per task, so everything in a wave starts on the same frame.
    run(...commands:Command[]) {
      if(!live)return
      if(!queue.length)queueMicrotask(()=>{
        if(!sources.orbs){
          canvas.hidden=false
          bursts++
        }
        send({run:queue})
        queue=[]
      })
      queue.push(...commands)
    },
    // Place the canvas in its host, covering the whole screen or dialog around it.
    look(host:HTMLElement,columns:number,{row=0,star=false,clear,glow}:{row?:number;star?:boolean;clear?:number;glow?:number}={}) {
      if(!live)return
      if(canvas.parentElement!==host)host.prepend(canvas)
      const cover=host.closest('#sea,dialog')!
      const area=cover.getBoundingClientRect(), at=host.getBoundingClientRect()
      const next:View={w:cover.clientWidth,h:cover.clientHeight,scale:Math.min(devicePixelRatio,3),
        x:host===cover?0:at.left-area.left,y:host===cover?0:at.top-area.top,size:host.clientWidth/columns,vw:innerWidth/100,vh:innerHeight/100,row,star,glow,
        water:clear===undefined ? undefined : {clear,w:host.clientWidth,h:host.clientHeight}}
      const text=JSON.stringify(next)
      if(text===view)return
      view=text
      canvas.style.cssText=`left:${-next.x}px;top:${-next.y}px;width:${next.w}px;height:${next.h}px`
      send({view:next})
    },
    pause(paused:boolean){send({paused})},
    // Runs once the commands sent so far are on screen.
    whenShown(done:()=>void) {
      shown=()=>{shown=undefined;done()}
      queueMicrotask(()=>send({notify:true}))
    },
  }
}
