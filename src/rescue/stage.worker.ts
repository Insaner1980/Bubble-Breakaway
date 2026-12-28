import { engine, type Message } from './render.ts'

function stage(id:0|1) {
  let send:ReturnType<typeof engine>|undefined
  return (message:Message)=>{
    if(!send){
      if(!('open' in message))return
      send=engine(reply=>self.postMessage({id,reply}))
    }
    send(message)
  }
}

const board=stage(0)
const confetti=stage(1)
self.onmessage=({data}:MessageEvent<{id:number;message:Message}>)=>{
  if(!data?.message || typeof data.message!=='object')return
  if(data.id===0)board(data.message)
  else if(data.id===1)confetti(data.message)
}
