vec3 nrm(vec3 p){ vec2 e=vec2(.0012,-.0012); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float march(vec3 o,vec3 d,float mx){ float t=0.; for(int i=0;i<STEPS;i++){ float h=map(o+d*t); if(h<.0008) return t; t+=h*SAFE; if(t>mx) break; } return -1.; }
vec3 env(vec3 d){ float u=d.y*.5+.5; vec3 c=mix(vec3(.60,.49,.40),vec3(.74,.72,.70),u);
 vec3 k=normalize(vec3(-.62,.78,.42)); c+=vec3(1.,.93,.82)*7.5*smoothstep(.80,.93,dot(d,k));
 vec3 r=normalize(vec3(.85,.30,-.55)); c+=vec3(1.,.90,.78)*3.2*smoothstep(.82,.95,dot(d,r));
 vec3 f=normalize(vec3(.35,.25,.95)); c+=vec3(1.,.97,.93)*.7*smoothstep(.55,.95,dot(d,f)); return c; }
vec3 cosd(vec3 n){ float a=6.2831853*rnd(),z=2.*rnd()-1.; return normalize(n+vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)*.999); }
void main(){ seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(F)*26699u+1u; rnd();
 vec2 uv=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5*R)/R.x*2.*ZOOM;
 float ce=cos(ELEV),se=sin(ELEV); vec3 fw=vec3(0,-se,-ce),rt=vec3(1,0,0),up=vec3(0,ce,-se);
 vec3 o=rt*uv.x+up*uv.y-fw*8.,d=fw; vec3 th=vec3(1),L=vec3(0); float al=0.;
 for(int b=0;b<5;b++){ float t=march(o,d,b==0?16.:6.); if(t<0.){ if(b>0) L+=th*env(d); break; }
  if(b==0) al=1.; vec3 p=o+d*t,n=nrm(p); if(dot(n,d)>0.) n=normalize(n-d*dot(n,d)*1.02); map(p); int id=gid; M m=mat(id,p,n);
  float fr=m.spec+(1.-m.spec)*pow(1.-max(dot(n,-d),0.),5.)*(1.-m.rough)*.8;
  if(rnd()<fr){ vec3 h=normalize(mix(reflect(d,n),cosd(n),m.rough*m.rough)); d=h; if(dot(d,n)<0.) d=reflect(d,n); }
  else { th*=m.c; if(rnd()<m.sss) { d=cosd(-n); o=p-n*.03; float tt=0.; for(int i=0;i<24;i++){ float q=-map(o+d*tt); if(q<.002)break; tt+=q; } o=o+d*(tt+.02); th*=exp(-tt*vec3(1.2,2.,4.)); continue; } d=cosd(n); }
  o=p+n*.004; if(b>1){ float q=max(th.x,max(th.y,th.z)); if(rnd()>q) break; th/=q; } }
 L=min(L,vec3(6)); O=vec4(L*al,al); }
