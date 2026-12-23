#version 300 es
precision highp float; precision highp int;
out vec4 O; uniform vec2 R; uniform int F; uniform float ZOOM; uniform float ELEV;
uint seed;
float rnd(){ seed=seed*747796405u+2891336453u; uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u; w=(w>>22u)^w; return float(w)/4294967295.0; }
float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h3(vec3 p){ return vec3(h1(p),h1(p+17.3),h1(p+41.7)); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec3(3.1,1.7,5.2); a*=.5;} return s; }
vec2 vor(vec3 p){ vec3 i=floor(p),f=fract(p); float d=9.,d2=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 r=g+h3(i+g)-f; float q=dot(r,r); if(q<d){d2=d;d=q;} else if(q<d2)d2=q; } return sqrt(vec2(d,d2)); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0<1e-4?-min(r.x,min(r.y,r.z)):k0*(k0-1.)/k1; }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p,float r,float h,float k){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+k; return min(max(d.x,d.y),0.)+length(max(d,0.))-k; }
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
float tor(vec3 p,float R0,float r){ return length(vec2(length(p.xz)-R0,p.y))-r; }
struct M{ vec3 c; float rough; float spec; float sss; };
int gid;
// Fried crust: clumps plus flakes
float crust(vec3 p,float s){ vec2 v=vor(p*s); vec2 w=vor(p*s*2.3+7.); return (.55-v.x)*.6+(.5-w.x)*.3+(fbm(p*s*3.)-.5)*.35; }
vec3 crustCol(vec3 p,float s,float heat){ float c=crust(p,s); float n=fbm(p*s*1.2+3.);
 vec3 a=mix(vec3(.36,.115,.018),vec3(.80,.40,.085),smoothstep(-.25,.42,c+(n-.5)*.5));
 a=mix(a,vec3(.93,.62,.24),smoothstep(.34,.62,c)*.6);
 a=mix(a,vec3(.62,.13,.02),heat*.55);
 float sp=vn(p*s*9.); a=mix(a,vec3(.12,.035,.01),smoothstep(.80,.9,sp)*.55); return a; }
// Many small rods or beans filling space; keep inside a shell with max()
float grains(vec3 p,float s,float L,float r,out float id){ p*=s; vec3 i=floor(p),f=fract(p); float d=9.; id=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 h=h3(i+g); vec3 q=f-g-h*.8-.1; vec3 u=normalize(h3(i+g+31.)-.5+vec3(0,1e-3,0)); float q1=length(q-u*clamp(dot(q,u),-L,L))-r; if(q1<d){d=q1;id=h.x;} } return d/s; }
float dome(vec3 p,float R0,float H){ return max(ell(p,vec3(R0,H,R0)),-p.y-.02); }
mat3 rr(float s){ vec3 h=h3(vec3(s,s*1.7,s*.3))*6.28; float a=sin(h.x),b=cos(h.x),c=sin(h.y),d=cos(h.y),e=sin(h.z),f=cos(h.z); return mat3(d*f,-d*e,c,a*c*f+b*e,b*f-a*c*e,-a*d,a*e-b*c*f,a*f+b*c*e,b*d); }
float hollow(vec3 p,float r0,float r1,float H,float t){ float k=clamp((p.y+H)/(2.*H),0.,1.); float r=mix(r0,r1,k); float l=length(p.xz); float w=abs(l-r)-t; float side=max(w,abs(p.y)-H); float base=cyl(p+vec3(0,H-.03,0),r0,.03,.01); return min(side*.95,base); }
