import { engine, type Message } from './render.ts'

const engines=new Map<number,(message:Message)=>void>()
self.onmessage=({data}:MessageEvent<{id:number;message:Message}>)=>{
  if(!data || (data.id!==0 && data.id!==1))return // Board and confetti canvases.
  const {id,message}=data
  if(!message || typeof message!=='object')return
  let send=engines.get(id)
  if(!send){
    if(!('open' in message))return
    send=engine(reply=>self.postMessage({id,reply}))
    engines.set(id,send)
  }
  send(message)
}
