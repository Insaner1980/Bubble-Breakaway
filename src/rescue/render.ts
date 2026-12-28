import { animals } from './animals.ts'
import { bounds, layers, shape } from './swimmers.ts'

// Everything that moves on the play surface is drawn here in one pass, so a wave
// never makes the browser lay out, repaint or allocate layers for single bubbles.
type Kind = typeof animals[number]
export type View = {w:number;h:number;scale:number;x:number;y:number;size:number;vw:number;vh:number;row:number;star:boolean;
  // The light in the water behind the board. Not used in dialogs.
  water?:{clear:number;w:number;h:number};
  // Reach of the coloured light around each bonus bubble, in pixels.
  glow?:number}
export type Command =
  | {do:'clear'}
  | {do:'tide';ms:number}
  | {do:'tile';key:number;x:number;y:number;code:string;delay?:number}
  | {do:'rise';key:number;distance:number;ms:number;fall?:boolean}
  | {do:'pop';key:number;delay:number;bonus:boolean}
  | {do:'bump';key:number;peak:number;ms:number}
  | {do:'lit' | 'press' | 'hover';key:number;on:boolean}
  | {do:'halo';key:number;delay:number}
  | {do:'friend';key:number;x:number;y:number;kind:Kind;dir:number;width:number;phase:number;delay?:number}
  | {do:'swim';key:number;y:number;distance:number;ms:number;delay:number;free:boolean;golden:boolean}
  | {do:'burst';x:number;y:number;r:number;color:string;count:number}
  | {do:'wave' | 'glow'}
  | {do:'shoal';kinds:Kind[]}
  | {do:'leap';lights:number}
export type SheetName = 'orbs' | 'extras' | 'droplets' | 'swimmers'
type Sheets = Partial<Record<SheetName,ImageBitmap>>

type Timed = {start:number;ms:number;delay:number}
type Tile = {x:number;y:number;col:number;power:boolean;ice:boolean;intro?:Timed;rise?:Timed&{distance:number;fall:boolean};
  pop?:Timed&{bonus:boolean};bump?:Timed&{peak:number};lit:number;pressed:boolean;press:number;hover:boolean;dy:number}
type Friend = {x:number;y:number;kind:Kind;dir:number;width:number;phase:number;fins:number;intro?:Timed;
  swim?:Timed&{distance:number;free:boolean};golden:boolean}
type Particle = Timed & {x:number;y:number;dx:number;dy:number;r:number;col:number;row:number}
type Show = Timed & {type:'wave'|'glow'|'fish'|'leap'|'light';kind:Kind;i:number}

// CSS timing functions, sampled once.
function curve(x1:number,y1:number,x2:number,y2:number) {
  const table=new Float32Array(258)
  const at=(a:number,b:number,u:number)=>3*a*u*(1-u)**2+3*b*u*u*(1-u)+u**3
  for(let i=0;i<=256;i++){
    let lo=0,hi=1
    for(let k=0;k<18;k++){
      const u=(lo+hi)/2
      if(at(x1,x2,u)<i/256)lo=u
      else hi=u
    }
    table[i]=at(y1,y2,hi)
  }
  table[0]=0
  table[256]=table[257]=1
  return (t:number)=>{
    if(!(t>0))return 0
    if(t>=1)return 1
    const i=Math.floor(t*256)
    return table[i]+(table[i+1]-table[i])*(t*256-i)
  }
}
const ease=curve(.25,.1,.25,1), out=curve(0,0,.58,1), inOut=curve(.42,0,.58,1), spring=curve(.15,.83,.3,1.35)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
// An infinite CSS animation, optionally alternating, from 0 to 1.
const swing=(ms:number,period:number)=>{
  const t=ms/period, n=Math.floor(t)
  return inOut(n%2 ? 1-t+n : t-n)
}
const cycle=(ms:number,period:number)=>ms/period-Math.floor(ms/period)
const progress=(a:Timed,now:number)=>{
  if(a.start<0)a.start=now
  return (now-a.start-a.delay)/a.ms
}

const solid=[[1,.19,.39],[.04,.87,.81],[1,.8,.09],[.72,.33,1],[.48,.91,.14]]
const powers='*!#@'
const cells={ice:4,star:5,lit:6,glow:7,halo:8,trail:9,ring:10,twinkle:11,spark:12,wave:13,sea:14}
const vertexSize=9, capacity=9000

function renderer(canvas:HTMLCanvasElement|OffscreenCanvas,sheets:Sheets) {
  // Do not ask for a desynchronized canvas. It is fast, but the Galaxy A13 then shows it as
  // opaque, on black, although it is see-through in screenshots taken by the browser.
  const options={alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true} as const
  const context=(canvas.getContext('webgl2',options) ?? canvas.getContext('webgl',options)) as WebGL2RenderingContext | null
  if(!context)throw Error('WebGL unavailable')
  const gl=context
  const mips=typeof WebGL2RenderingContext!=='undefined' && gl instanceof WebGL2RenderingContext
  const textures:Partial<Record<SheetName,{texture:WebGLTexture;width:number;height:number;mips:boolean;generated?:boolean}>>={}
  const data=new Float32Array(capacity*vertexSize)
  let used=0, bound:SheetName|undefined, sheetW=1, sheetH=1

  // Both programs share one vertex layout, so switching costs nothing but the call.
  const attributes=[['place',4,0],['tint',4,16],['flat_',1,32]] as const
  function link(fragment:string) {
    const program=gl.createProgram()!
    for(const [type,source] of [
      [gl.VERTEX_SHADER,`attribute vec4 place;attribute vec4 tint;attribute float flat_;varying vec2 uv;varying vec4 color;varying float mask;
        void main(){uv=place.zw;color=tint;mask=flat_;gl_Position=vec4(place.xy,0.,1.);}`],
      [gl.FRAGMENT_SHADER,fragment],
    ] as const){
      const shader=gl.createShader(type)!
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      gl.attachShader(program,shader)
    }
    attributes.forEach(([name],i)=>gl.bindAttribLocation(program,i,name))
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program) ?? 'WebGL program')
    return program
  }
  const sprites=link(`precision mediump float;varying vec2 uv;varying vec4 color;varying float mask;uniform sampler2D sheet;
    void main(){vec4 c=texture2D(sheet,uv);gl_FragColor=mix(c,vec4(c.a),mask)*color;}`)
  // Independent, clamped textures let both samples use the interpolated UVs
  // directly. The board shade is constant even when the board changes size.
  const water=link(`precision mediump float;varying vec2 uv;varying vec4 color;uniform sampler2D sheet,shadow;
    void main(){
      float shade=texture2D(shadow,color.xy).a*.25;
      gl_FragColor=vec4(0.,.09,.259,1.)*shade+texture2D(sheet,uv)*(color.w*.25*(1.-shade));
    }`)
  const side=128
  let waterTexture:WebGLTexture, aspect=0, holes=new Uint16Array(0)
  // The light of a blurred box-shadow: it starts at the edge and is never seen through the bubble.
  const rings=link(`precision mediump float;varying vec2 uv;varying vec4 color;varying float mask;
    void main(){
      float far=length(uv)-1.,fade=max(0.,1.-far/mask);
      gl_FragColor=color*.5*fade*fade*clamp(far*40.,0.,1.);
    }`)

  function setup() {
    gl.useProgram(sprites)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    attributes.forEach(([,size,offset],i)=>{
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,vertexSize*4,offset)
    })
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    const newTexture=()=>{
      const texture=gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      return texture
    }
    if(sheets.orbs){
      waterTexture=newTexture()
      gl.useProgram(water)
      gl.uniform1i(gl.getUniformLocation(water,'shadow'),1)
      gl.activeTexture(gl.TEXTURE1)
      newTexture()
      const shade=new Uint8Array(side*side*4)
      for(let j=0;j<side;j++)for(let i=0;i<side;i++){
        const far=Math.hypot(i/(side-1)-.5,j/(side-1)-.5)
        shade[(j*side+i)*4+3]=1020*.212*Math.max(0,Math.min(1,(1-far*2)/.8))+.5
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,shade)
      gl.activeTexture(gl.TEXTURE0)
      gl.useProgram(sprites)
    }
    // Upload every sheet now. The first pop must not wait for a texture.
    for(const name of Object.keys(sheets) as SheetName[]){
      const image=sheets[name]!, texture=newTexture()
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
      textures[name]={texture,width:image.width,height:image.height,mips:false}
    }
    bound=undefined
    used=0
  }
  setup()

  let view:View={w:1,h:1,scale:1,x:0,y:0,size:1,vw:1,vh:1,row:0,star:false}
  function flush() {
    if(!used)return
    gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,used),gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.TRIANGLES,0,used/vertexSize)
    used=0
  }
  function use(name:SheetName) {
    if(bound===name)return
    flush()
    const t=textures[name]!
    gl.bindTexture(gl.TEXTURE_2D,t.texture)
    bound=name
    sheetW=t.width
    sheetH=t.height
  }

  // Current transform, colour and silhouette flag. Kept as scalars to avoid garbage while playing.
  let a=1,b=0,c=0,d=1,e=0,f=0, red=1,green=1,blue=1,alpha=1,mask=0
  function origin(x:number,y:number){a=d=1;b=c=0;e=x;f=y}
  function move(x:number,y:number){e+=a*x+c*y;f+=b*x+d*y}
  function turn(degrees:number){
    const r=degrees*Math.PI/180, cos=Math.cos(r), sin=Math.sin(r), a0=a, b0=b
    a=a0*cos+c*sin;b=b0*cos+d*sin;c=c*cos-a0*sin;d=d*cos-b0*sin
  }
  function zoom(x:number,y=x){a*=x;b*=x;c*=y;d*=y}
  function paint(r=1,g=r,bl=r,m=0){red=r;green=g;blue=bl;mask=m}
  function vertex(x:number,y:number,u:number,v:number) {
    data[used++]=(a*x+c*y+e)/view.w*2-1
    data[used++]=1-(b*x+d*y+f)/view.h*2
    data[used++]=u/sheetW
    data[used++]=v/sheetH
    data[used++]=red*alpha
    data[used++]=green*alpha
    data[used++]=blue*alpha
    data[used++]=alpha
    data[used++]=mask
  }
  // Source rectangle in sheet pixels, destination in the current transform.
  function quad(sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number) {
    if(used+6*vertexSize>data.length)flush()
    vertex(x,y,sx,sy);vertex(x+w,y,sx+sw,sy);vertex(x,y+h,sx,sy+sh)
    vertex(x,y+h,sx,sy+sh);vertex(x+w,y,sx+sw,sy);vertex(x+w,y+h,sx+sw,sy+sh)
  }
  const corner=.66*Math.tan(Math.PI/8)
  const octagon=[[corner,-.66],[.66,-corner],[.66,corner],[corner,.66],[-corner,.66],[-.66,corner],[-.66,-corner],[-corner,-.66]]
  // A round 240 px bubble in a 320 px cell. Skipping the empty corners saves fill rate.
  function round(col:number,row:number,size:number) {
    if(used+18*vertexSize>data.length)flush()
    const x=col*320+160, y=row*320+160
    for(let i=1;i<7;i++)for(let k=0;k<3;k++){
      const p=octagon[k?i+k-1:0]
      vertex(p[0]*size,p[1]*size,x+p[0]*240,y+p[1]*240)
    }
  }
  function extra(cell:number,w:number,h=w){quad(cell%5*320+1,Math.floor(cell/5)*320+1,318,318,-w/2,-h/2,w,h)}

  function creature(kind:Kind,width:number,time:number,phase:number,fins:number,glow?:number[]) {
    const row=animals.indexOf(kind), parts=layers[kind], box=bounds[kind], ratio=shape(kind), unit=width/256
    const part=(col:number)=>{
      const [x0,y0,x1,y1]=box[col]
      quad(col*256+x0,row*256+y0,x1-x0,y1-y0,x0*unit-width/2,y0*unit-width/2,(x1-x0)*unit,(y1-y0)*unit)
    }
    const full=alpha
    if(glow){
      const a0=a,b0=b,c0=c,d0=d
      paint(glow[0],glow[1],glow[2],1)
      for(const s of [1.17,1.09]){
        zoom(s)
        alpha=Math.min(1.3,full*1.3)
        part(0)
        a=a0;b=b0;c=c0;d=d0
      }
      paint()
      alpha=full
    }
    move(0,.55*view.vh)
    part(0)
    move(0,-.55*view.vh)
    for(let i=0;i<parts.length;i++){
      const p=parts[i]
      if(!p){part(i+1);continue}
      const a0=a,b0=b,c0=c,d0=d,e0=e,f0=f
      const px=(p[1]/100-.5)*width, py=(p[2]/100-.5)/ratio*width
      move(px,py)
      if(p[0]==='tail'){
        const t=swing(fins,530)
        zoom(mix(1,.62,t),1)
        turn(9*t)
      }else if(p[0]==='eye'){
        const t=cycle(time+phase,4950)
        zoom(1,t>.92&&t<.98 ? mix(1,.08,ease(t<.95?(t-.92)/.03:(.98-t)/.03)) : 1)
      }else if(p[0]==='tendrils'){
        if(kind==='jelly'){
          const t=swing(time,1000)
          move(0,mix(-.03,.06,t)*width)
          turn(mix(-7,3,t))
        }else{
          const t=swing(time+phase,740)
          zoom(mix(1,1.09,t),1)
          turn(7*t)
        }
      }else if(kind==='ray'){
        const t=swing(time,1500)
        turn(22*t)
        zoom(1,mix(1,.42,t))
      }else{
        const t=swing(fins,kind==='turtle'?1350:kind==='crab'?420:730)
        turn(-16*t)
        zoom(1,mix(1,.66,t))
      }
      move(-px,-py)
      part(i+1)
      a=a0;b=b0;c=c0;d=d0;e=e0;f=f0
    }
  }
  function sway(kind:Kind,height:number,time:number) {
    if(kind==='puffer' || kind==='jelly'){
      const puff=kind==='puffer', t=cycle(time,puff?2800:2100), top=puff?.55:.64
      const u=inOut(t<top?t/top:(1-t)/(1-top))
      move(0,(puff?mix(-.03,.03,u):mix(-.05,.06,u))*height)
      zoom(puff?mix(.92,1.09,u):mix(.94,1.08,u),puff?mix(.92,1.09,u):mix(1.05,.87,u))
    }else{
      const t=swing(time,kind==='whale'?4200:kind==='seahorse'?3600:2800)
      move(0,mix(-.03,.06,t)*height)
      turn(mix(-7,3,t))
    }
  }

  const tiles=new Map<number,Tile>(), friends=new Map<number,Friend>()
  let halos:(Timed&{tile:Tile})[]=[], particles:Particle[]=[], shows:Show[]=[]
  let wakes:(Timed&{x:number;y:number;distance:number;dir:number;upright:boolean})[]=[]
  let now=0, tide=0

  // Follow the cleared column, then turn into open water without stopping at the surface.
  let away=0
  function route(t:number,distance:number,free:boolean,dir:number,upright:boolean,size:number) {
    const path=free ? t*t*(2-t) : t*t*(3-2*t)
    const height=distance-(distance+(free?1.8:0))*path
    away=Math.max(0,-height)
    const stroke=Math.sin(t*Math.PI*2)*Math.sin(t*Math.PI)
    const tilt=free ? Math.sin(Math.min(1,t*3)*Math.PI/2)*62/(1+away*away) : Math.sin(t*Math.PI)*38
    move(dir*(.085*stroke+.62*away*away)*size,(height+.18*away*away)*size)
    turn(-dir*(tilt*(upright?.18:1)+6*stroke))
    zoom(1-.25*away)
  }

  const commands:{[K in Command['do']]:(c:Extract<Command,{do:K}>)=>void}={
    clear(){
      tiles.clear();friends.clear()
      halos=[];particles=[];shows=[];wakes=[]
    },
    tide({ms}){tide=ms-now},
    tile({key,x,y,code,delay}){
      const color=code.toUpperCase(), power=powers.includes(color)
      const old=tiles.get(key)
      tiles.set(key,{x,y,col:power?powers.indexOf(color):'RBYVG'.indexOf(color),power,ice:color!==code,lit:old?.lit??-1,
        pressed:false,press:0,hover:false,dy:0,bump:old?.bump,intro:delay===undefined?undefined:{start:-1,ms:330,delay}})
    },
    rise({key,distance,ms,fall}){
      const tile=tiles.get(key)
      if(tile)tile.rise={start:-1,ms,delay:0,distance,fall:!!fall}
    },
    pop({key,delay,bonus}){
      const tile=tiles.get(key)
      if(tile)tile.pop={start:-1,ms:bonus?185:182,delay,bonus}
    },
    bump({key,peak,ms}){
      const tile=tiles.get(key)
      if(tile)tile.bump={start:-1,ms,delay:0,peak}
    },
    lit({key,on}){
      const tile=tiles.get(key)
      if(tile)tile.lit=on?now:-1
    },
    press({key,on}){
      const tile=tiles.get(key)
      if(!tile)return
      tile.pressed=on
      // A quick tap can send both events before the next frame.
      if(on)tile.press=1
    },
    hover({key,on}){
      const tile=tiles.get(key)
      if(tile)tile.hover=on
    },
    halo({key,delay}){
      const tile=tiles.get(key)
      if(tile)halos.push({start:-1,ms:280,delay,tile})
    },
    friend({key,x,y,kind,dir,width,phase,delay}){
      friends.set(key,{x,y,kind,dir,width,phase,fins:0,golden:false,intro:delay===undefined?undefined:{start:-1,ms:380,delay}})
    },
    swim({key,y,distance,ms,delay,free,golden}){
      const friend=friends.get(key)
      if(!friend)return
      friend.y=y
      friend.golden=golden
      friend.swim={start:-1,ms,delay,distance,free}
      if(free && golden)for(let i=0;i<8;i++)wakes.push({start:-1,ms,delay:delay+46*i,distance,dir:friend.dir,upright:upright(friend.kind),x:friend.x+(i*37%47-20)/100,y:y+.22})
    },
    burst({x,y,r,color,count}){
      const col=Math.max(0,'RBYVG'.indexOf(color))
      particles.push({x,y,r,col,row:0,dx:0,dy:0,start:-1,ms:370,delay:0})
      for(let i=0;i<count;i++){
        const angle=6.28*i/count+Math.random()*.43, reach=r*(.65+Math.random()*.9)
        particles.push({x,y,r,col,row:i%3+1,dx:Math.cos(angle)*reach,dy:Math.sin(angle)*reach,start:-1,ms:410+Math.random()*330,delay:0})
      }
    },
    wave(){shows.push({type:'wave',start:-1,ms:1040,delay:0,kind:'dolphin',i:0})},
    glow(){shows.push({type:'glow',start:-1,ms:1560,delay:0,kind:'dolphin',i:0})},
    shoal({kinds}){kinds.forEach((kind,i)=>shows.push({type:'fish',start:-1,ms:1950,delay:i*140,kind,i}))},
    leap({lights}){
      shows.push({type:'leap',start:-1,ms:1760,delay:0,kind:'dolphin',i:0})
      for(let n=0;n<lights;n++){
        const i=n*16/lights
        shows.push({type:'light',start:-1,ms:680,delay:44*(i*2+4)+100,kind:'dolphin',i})
      }
    },
  }
  const upright=(kind:Kind)=>kind==='jelly'||kind==='octopus'||kind==='crab'||kind==='seahorse'

  const arc=(t:number)=>[(t*130-15)*view.vw,-Math.sin(t*Math.PI)*29*view.vh]
  function drawShow(s:Show) {
    const t=progress(s,now)
    if(t<0)return true
    if(t>=1)return false
    const {w,h,vw,vh}=view, u=out(t)
    origin(w/2,h/2)
    if(s.type==='wave'){
      use('extras')
      alpha=u<.36?u/.36:1-(u-.36)/.64
      extra(cells.wave,100*Math.max(vw,vh)*(u<.36?mix(.14,.49,u/.36):mix(.49,1.55,(u-.36)/.64)))
    }else if(s.type==='glow'){
      use('extras')
      alpha=u<.32?u/.32:1-(u-.32)/.68
      extra(cells.sea,w,h)
    }else if(s.type==='fish'){
      const width=Math.min(8*vw,10*vh)
      use('swimmers')
      origin((u<.5?mix(-15,40,u*2):mix(40,110,u*2-1))*vw+width/2,
        h*(34+[0,6,-6,9,-9][s.i])/100+(u<.5?mix(0,-6,u*2):mix(-6,1,u*2-1))*vh+width/shape(s.kind)/2)
      alpha=.84
      creature(s.kind,width,now,0,now,[.34,1,.95])
    }else{
      const width=Math.min(17*vw,17*vh)
      if(s.type==='leap'){
        const [x,y]=arc(t)
        use('swimmers')
        origin(x+width/2,h*.65+y+width/shape(s.kind)/2)
        turn(360*Math.max(0,Math.min(1,(t-.28)*2.5))-25*Math.cos(t*Math.PI))
        alpha=1
        creature(s.kind,width,now,0,now,[.6,1,.98])
      }else{
        const [x,y]=arc((s.i*2+4)/40), size=Math.max(7,Math.min(19,1.3*vw)), inset=Math.min(8*vw,8*vh)
        use('extras')
        origin(x+inset+size/2,h*.65+y+inset+size/2-4*vh*Math.max(0,(u-.25)/.75))
        alpha=u<.25?u*4:1-(u-.25)/.75
        zoom(u<.25?mix(.1,1,u*4):mix(1,.4,(u-.25)/.75))
        if(s.i%2)extra(cells.ring,size*2)
        else extra(cells.twinkle,size*1.6)
      }
    }
    return true
  }
  // Updates animation state and leaves the transform at the bubble's centre.
  function place(tile:Tile) {
    const {size}=view
    let y=0, scale=1
    alpha=1
    if(tile.intro){
      const p=progress(tile.intro,now), u=spring(p)
      if(p>=1)tile.intro=undefined
      else {alpha=Math.min(1,u);scale=.6+.4*u;y=.3*(1-u)}
    }
    if(tile.rise){
      const p=progress(tile.rise,now), far=tile.rise.distance
      if(p>=1)tile.rise=undefined
      else if(tile.rise.fall)y=far*(1-out(p))
      else {
        const u=inOut(p)
        y=u<.79 ? far-(far+.05)*u/.79 : -.05*(1-(u-.79)/.21)
      }
    }
    if(tile.bump){
      const p=progress(tile.bump,now), u=out(p)
      if(p>=1)tile.bump=undefined
      else scale*=1+(tile.bump.peak-1)*(1-Math.abs(u*2-1))
    }
    if(tile.pop){
      const u=out(progress(tile.pop,now)), {bonus}=tile.pop, peak=bonus?.5:.33, top=bonus?1.12:1.13
      if(u<peak)scale*=mix(1,top,u/peak)
      else {scale*=mix(top,bonus?0:.05,(u-peak)/(1-peak));alpha*=1-(u-peak)/(1-peak)}
    }
    scale*=1-.09*tile.press
    if(tile.hover)scale*=1.035
    tile.dy=y
    origin(view.x+(tile.x+.5)*size,view.y+(tile.y+.5+y)*size)
    zoom(scale)
  }

  // Four times the strength keeps gradient steps invisible.
  function waterSheet() {
    const pixels=new Uint8Array(side*side*4)
    const across=Math.sin(104*Math.PI/180), down=-Math.cos(104*Math.PI/180), length=view.w*across+view.h*down
    for(let row=0,i=0;row<side;row++)for(let col=0;col<side;col++,i+=4){
      const x=col/(side-1)-.5, y=row/(side-1)-.5, far=Math.hypot(x,y)
      const glow=.133*Math.max(0,1-far*Math.SQRT2/.57), t=.5+(x*view.w*across+y*view.h*down)/length
      const ray=.035*(1-glow)*(Math.max(0,Math.min(t-.26,.4-t)/.07)+Math.max(0,Math.min((t-.4)/.21,(.67-t)/.06)))
      pixels[i]=1020*(.02*glow+.565*ray)+.5
      pixels[i+1]=1020*(.851*glow+ray)+.5
      pixels[i+2]=1020*(.922*glow+ray)+.5
      pixels[i+3]=1020*(glow+ray)+.5
    }
    gl.bindTexture(gl.TEXTURE_2D,waterTexture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    bound=undefined
    aspect=view.w/view.h
  }
  function drawWater({clear,w,h}:NonNullable<View['water']>) {
    const t=swing(now+tide,8000), strength=mix(1,.33,t)*clear, wide=mix(1,1.13,t)
    const at=(n:number)=>.5+n*(side-1)/side
    function point(x:number,y:number) {
      const u=x/view.w,v=y/view.h
      data[used++]=u*2-1
      data[used++]=1-v*2
      data[used++]=at((u-.5)/wide)
      data[used++]=at(v-.5)
      data[used++]=at((u*view.w-view.x-w/2)/(1.3*w))
      data[used++]=at((v*view.h-view.y-h/2)/(1.3*h))
      data[used++]=0
      data[used++]=strength
      data[used++]=0
    }
    function strip(x:number,y:number,right:number,bottom:number) {
      if(right<=x || bottom<=y)return
      point(x,y);point(right,y);point(x,bottom)
      point(x,bottom);point(right,y);point(right,bottom)
    }
    // The centre of a stationary orb is fully opaque. Skip the water behind
    // it, leaving the full light field under all moving and translucent edges.
    const {size,x,y}=view, cols=Math.round(w/size), rows=holes.length
    holes.fill(0)
    for(const tile of tiles.values()){
      if(tile.intro || tile.pop || tile.rise || tile.bump || tile.press || tile.pressed)continue
      holes[tile.y]|=1<<tile.x
    }
    let top=0
    for(let j=0;j<rows;j++){
      if(!holes[j])continue
      const upper=y+size*(j+.2), lower=y+size*(j+.8)
      strip(0,top,view.w,upper)
      let left=0
      for(let i=0;i<cols;i++)if(holes[j]&(1<<i)){
        strip(left,upper,x+size*(i+.2),lower)
        left=x+size*(i+.8)
      }
      strip(left,upper,view.w,lower)
      top=lower
    }
    strip(0,top,view.w,view.h)
    gl.bindTexture(gl.TEXTURE_2D,waterTexture)
    bound=undefined
    gl.useProgram(water)
    gl.disable(gl.BLEND)
    flush()
    gl.enable(gl.BLEND)
    gl.useProgram(sprites)
  }

  function drawGlow(reach:number) {
    flush()
    const {size}=view, far=1+2*reach/size, half=far*size/2
    sheetW=sheetH=1
    for(const tile of tiles.values()){
      const tint=solid[tile.col]
      place(tile)
      paint(tint[0],tint[1],tint[2],2*reach/size)
      quad(-far,-far,2*far,2*far,-half,-half,2*half,2*half)
    }
    paint()
    gl.useProgram(rings)
    flush()
    gl.useProgram(sprites)
    bound=undefined
  }

  function frame(ms:number) {
    now+=ms
    gl.clear(gl.COLOR_BUFFER_BIT)
    if(view.water)drawWater(view.water)
    paint()
    const {size}=view
    shows=shows.length?shows.filter(drawShow):shows

    for(const [key,tile] of tiles){
      if(tile.pop && progress(tile.pop,now)>=1)tiles.delete(key)
      const step=ms/160
      tile.press=tile.pressed?Math.min(1,tile.press+step):Math.max(0,tile.press-step)
      if(tile.rise && !tile.rise.fall){
        place(tile)
        if(!tile.rise)continue
        use('extras')
        alpha=1
        move(0,size/2)
        extra(cells.trail,size*4/3)
      }
    }
    if(view.glow)drawGlow(view.glow)
    for(let popping=0;popping<2;popping++)for(const tile of tiles.values())if(!tile.power && !!tile.pop===!!popping){
      place(tile)
      use('orbs')
      if(tile.hover)paint(1.2)
      round(tile.col,view.row,view.glow?size*.967:size)
      paint()
    }
    for(const tile of tiles.values()){
      const star=view.star && !tile.power
      if(!tile.power && !tile.ice && !star && tile.lit<0)continue
      place(tile)
      use('extras')
      if(tile.hover)paint(1.2)
      if(tile.power)round(tile.col,0,size)
      paint()
      if(star)extra(cells.star,size*4/3)
      if(tile.ice)extra(cells.ice,size*4/3)
      if(tile.lit>=0){
        const t=cycle(now-tile.lit,1650), u=inOut(t<.38?t/.38:(1-t)/.62)
        zoom(mix(1,1.018,u))
        alpha=1-u
        extra(cells.lit,size*4/3)
        alpha=u
        extra(cells.glow,size*4/3)
      }
    }
    for(let front=0;front<2;front++)for(const [key,friend] of friends){
      if(friend.golden!==!!front)continue
      const width=friend.width*size, {kind,swim}=friend
      const free=swim?.free ?? false
      friend.fins+=ms*(swim?(free?3:2):1)
      alpha=1
      let drop=0
      if(friend.intro){
        const p=progress(friend.intro,now), u=out(p)
        if(p>=1)friend.intro=undefined
        else {alpha=u;drop=.35*(1-u)}
      }
      origin(view.x+(friend.x+.5)*size,view.y+(friend.y+.5+drop)*size)
      let leap=0
      if(swim){
        const p=progress(swim,now)
        if(p>=1){
          friend.swim=undefined
          if(free){friends.delete(key);continue}
        }else{
          route(Math.max(0,p),swim.distance,free,friend.dir,upright(kind),size)
          alpha=friend.golden?Math.max(0,1-away*1.6):Math.max(0,Math.min(1,(1.8-away)/1.2))
          leap=(now-swim.start)/900
        }
      }
      zoom(friend.dir<0?-1:1,1)
      if(free && kind==='dolphin')turn(leap<1?-360*inOut(leap):0)
      else sway(kind,width/shape(kind),now+friend.phase)
      use('swimmers')
      creature(kind,width,now,friend.phase,friend.fins,friend.golden?[1,.91,.36]:undefined)
    }
    if(wakes.length)wakes=wakes.filter(p=>{
      const t=progress(p,now)
      if(t>=1)return false
      if(t<0)return true
      const blink=1-Math.abs(cycle(now,620)*2-1)
      use('extras')
      origin(view.x+(p.x+.5)*size,view.y+(p.y+.5)*size)
      route(t,p.distance,true,p.dir,p.upright,size)
      alpha=(1-.52*ease(blink))*Math.max(0,1-away*1.6)
      extra(cells.spark,size*.32*(1-.55*ease(blink)))
      return true
    })
    if(halos.length)halos=halos.filter(p=>{
      const t=progress(p,now)
      if(t>=1)return false
      if(t<0)return true
      const u=out(t)
      place(p.tile)
      alpha=u<.6?u/.6:1-.45*(u-.6)/.4
      use('extras')
      extra(cells.halo,size*2)
      return true
    })
    if(particles.length)particles=particles.filter(p=>{
      const t=progress(p,now)
      if(t>=1)return false
      const u=out(t), first=Math.min(1,u/.36), rest=Math.max(0,(u-.36)/.64)
      use('droplets')
      origin(view.x+p.x+p.dx*(first*.6+rest*.4),view.y+p.y+p.dy*(first*.65+rest*.35)-p.r*.38*rest)
      if(p.row){
        alpha=1-rest
        turn(96*rest)
        zoom(.35+first*.65-rest*.85)
        quad(p.col*240+92,p.row*240+92,56,56,-.28*p.r,-.28*p.r,.56*p.r,.56*p.r)
      }else{
        alpha=1-u
        zoom(.65+.9*u)
        quad(p.col*240+1,1,238,238,-1.2*p.r,-1.2*p.r,2.4*p.r,2.4*p.r)
      }
      return true
    })
    flush()
    if(view.water || shows.length || particles.length || halos.length || wakes.length || friends.size)return true
    for(const t of tiles.values())if(t.intro||t.rise||t.pop||t.bump||t.lit>=0||t.press||t.pressed)return true
    return false
  }

  return {
    frame,
    run(list:Command[]){
      for(const c of list){
        if(typeof c?.do!=='string' || !Object.hasOwn(commands,c.do))continue
        const execute=commands[c.do] as (c:Command)=>void
        execute(c)
      }
    },
    look(next:View){
      view=next
      const w=Math.round(next.w*next.scale), h=Math.round(next.h*next.scale)
      if(canvas.width!==w || canvas.height!==h){
        canvas.width=w
        canvas.height=h
        gl.viewport(0,0,w,h)
      }
      if(next.water){
        if(next.w/next.h!==aspect)waterSheet()
        holes=new Uint16Array(next.size ? Math.round(next.water.h/next.size) : 0)
      }
      // Small bubbles on low-density screens need prefiltered sheets to stay crisp.
      const reduced=mips && 240/(next.size*next.scale)>2.2
      for(const name of Object.keys(textures) as SheetName[]){
        const t=textures[name]!
        if(t.mips===reduced)continue
        gl.bindTexture(gl.TEXTURE_2D,t.texture)
        if(reduced && !t.generated){
          gl.generateMipmap(gl.TEXTURE_2D)
          t.generated=true
        }
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,reduced?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
        t.mips=reduced
      }
      bound=undefined
    },
  }
}

export type Message =
  | {open:HTMLCanvasElement|OffscreenCanvas;sources:Partial<Record<SheetName,Blob>>}
  | {view:View}
  | {run:Command[]}
  | {paused:boolean}
  | {notify:true}
export type Reply = 'ready' | 'shown' | 'lost' | 'failed' | 'empty'

// One render loop per canvas. It normally lives in a worker, but runs anywhere.
export function engine(post:(reply:Reply)=>void) {
  let draw:ReturnType<typeof renderer>|undefined, view:View|undefined
  let tick=0, last=0, paused=false, notify=false, burstsOnly=false, bursts=0
  function frame(t:number) {
    tick=0
    if(!draw)return
    const running=draw.frame(last && !paused ? t-last : 0)
    last=running && !paused ? t : 0
    if(notify){notify=false;post('shown')}
    if(!running)while(bursts>0){bursts--;post('empty')}
    if(last)wake()
  }
  const wake=()=>{if(!tick && draw)tick=requestAnimationFrame(frame)}
  async function open(canvas:HTMLCanvasElement|OffscreenCanvas,sources:Partial<Record<SheetName,Blob>>) {
    const sheets:Sheets={}
    try {
      await Promise.all(Object.entries(sources).map(async ([name,blob])=>{
        sheets[name as SheetName]=await createImageBitmap(blob,{premultiplyAlpha:'premultiply'})
      }))
      draw=renderer(canvas,sheets)
      if(view)draw.look(view)
      post('ready')
    } catch { post('failed') }
    for(const sheet of Object.values(sheets))sheet.close()
  }
  return (message:Message)=>{
    if('open' in message){
      const {open:canvas,sources}=message
      burstsOnly=!sources.orbs
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault()
        cancelAnimationFrame(tick)
        draw=undefined
        tick=last=bursts=0
        post('lost')
      })
      canvas.addEventListener('webglcontextrestored',()=>void open(canvas,sources))
      void open(canvas,sources)
    }else if('view' in message){
      view=message.view
      draw?.look(view)
      wake()
    }else if('run' in message){
      if(burstsOnly)bursts++
      draw?.run(message.run)
      wake()
    }else if('paused' in message){
      paused=message.paused
      wake()
    }else{
      notify=true
      wake()
    }
  }
}
