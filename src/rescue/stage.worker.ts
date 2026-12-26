import { engine, type Message } from './render.ts'

const engines=new Map<number,(message:Message)=>void>()
self.onmessage=({data:{id,message}}:MessageEvent<{id:number;message:Message}>)=>{
  let send=engines.get(id)
  if(!send)engines.set(id,send=engine(reply=>self.postMessage({id,reply})))
  send(message)
}
