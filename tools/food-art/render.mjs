// Path-traces parts to PNG: node render.mjs <outDir> <size> <samples> <line of parts.txt>...
import { chromium } from "playwright-core";
import fs from "node:fs";
const [,, out, size, spp, ...parts] = process.argv;
const lib=fs.readFileSync("lib.glsl","utf8"), tail=fs.readFileSync("tail.glsl","utf8");
const b = await chromium.launch({ executablePath:process.env.CHROMIUM, args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
const p = await b.newPage(); p.on("console",m=>console.log(m.text())); await p.goto("about:blank");
for (const spec of parts){ const [name,zoom="1.35",elev="24",def="",as=name]=spec.split(":");
 const t0=Date.now(); let src=fs.readFileSync(`parts/${name}.glsl`,"utf8");
 const head="#define STEPS 220\n#define SAFE .72\n"+def.split(";").filter(Boolean).map(d=>"#define "+d.replace("="," ")+"\n").join("");
 const url = await p.evaluate(async ({fs:frag,W,spp,zoom,elev})=>{
  const c=document.createElement("canvas"); c.width=c.height=W; const g=c.getContext("webgl2",{premultipliedAlpha:false,preserveDrawingBuffer:true}); g.getExtension("EXT_color_buffer_float"); g.getExtension("EXT_float_blend");
  const mk=(f)=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,"#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}"],[g.FRAGMENT_SHADER,f]]){const S=g.createShader(t);g.shaderSource(S,s);g.compileShader(S);if(!g.getShaderParameter(S,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(S));g.attachShader(P,S);}g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(P));return P;};
  const A=mk(frag); const Bp=mk(`#version 300 es
precision highp float; uniform sampler2D T; uniform float N; out vec4 O;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec4 a=texelFetch(T,ivec2(gl_FragCoord.xy),0)/N; vec3 c=a.a>0.?a.rgb/a.a:vec3(0); c*=.66; float L0=dot(c,vec3(.2126,.7152,.0722)); vec3 lc=c*(aces(vec3(L0)).x/max(L0,1e-4)); lc=mix(lc,vec3(1),smoothstep(.85,2.2,max(lc.x,max(lc.y,lc.z)))*.6); c=mix(aces(c),clamp(lc,0.,1.),.62); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.2); O=vec4(clamp(c,0.,1.),a.a); }`);
  const tex=g.createTexture(); g.bindTexture(g.TEXTURE_2D,tex); g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,W,W,0,g.RGBA,g.FLOAT,null); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
  const fb=g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER,fb); g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0); g.viewport(0,0,W,W); g.clearColor(0,0,0,0); g.clear(g.COLOR_BUFFER_BIT);
  g.useProgram(A); g.uniform2f(g.getUniformLocation(A,"R"),W,W); g.uniform1f(g.getUniformLocation(A,"ZOOM"),zoom); g.uniform1f(g.getUniformLocation(A,"ELEV"),elev); const uF=g.getUniformLocation(A,"F"); g.enable(g.BLEND); g.blendFunc(g.ONE,g.ONE); g.enable(g.SCISSOR_TEST);
  const T=16,px=new Float32Array(4); for(let i=0;i<spp;i++){ g.uniform1i(uF,i); for(let y=0;y<T;y++){ g.scissor(0,y*W/T,W,Math.ceil(W/T)); g.drawArrays(g.TRIANGLES,0,3); if(y%4==3) g.flush();} if(i%2==1) g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,px); if(i%8==7) await new Promise(r=>setTimeout(r)); }
  g.disable(g.SCISSOR_TEST); g.disable(g.BLEND); g.bindFramebuffer(g.FRAMEBUFFER,null); g.useProgram(Bp); g.uniform1f(g.getUniformLocation(Bp,"N"),spp); g.drawArrays(g.TRIANGLES,0,3);
  const out=c.toDataURL("image/png"); g.getExtension("WEBGL_lose_context").loseContext(); return out; },{fs:lib+head+src+tail,W:+size,spp:+spp,zoom:+zoom,elev:+elev*Math.PI/180}).catch(e=>{console.log(name,String(e).slice(0,900));return null});
 if(url){ fs.writeFileSync(`${out}/${as}.png`,Buffer.from(url.split(",")[1],"base64")); console.log(as,Date.now()-t0,"ms"); } }
await b.close();
