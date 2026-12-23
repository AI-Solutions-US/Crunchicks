#ifndef HEAT
#define HEAT 0.
#endif
float map(vec3 p){ gid=0; float d=9.; for(int i=0;i<34;i++){ float f=float(i); float r=sqrt((f+.5)/34.)*.46,a=f*2.4; vec3 h=h3(vec3(f,1.,2.)); vec3 b=vec3(cos(a)*r,-.62,sin(a)*r); vec3 q=p-b; vec3 u=normalize(vec3(cos(a)*r*1.05+(h.x-.5)*.35,1.,sin(a)*r*.8+(h.y-.5)*.3)); vec3 v=normalize(cross(u,vec3(h.z-.5,.1,1))),w=cross(u,v); float L=.52+.34*h.z+.12*(1.-r); vec3 l=vec3(dot(q,v),dot(q,u)-L,dot(q,w)); l.x+=.05*(h.x-.5)*sin(l.y*2.); float e=box(l,vec3(.062,L,.062),.018); if(e<d){d=e;gid=i;} } return d; }
M mat(int id,vec3 p,vec3 n){ float k=h1(vec3(float(id),5.,1.)); float m=fbm(p*6.); vec3 c=mix(vec3(.93,.66,.24),vec3(.82,.46,.11),clamp(k*.6+(m-.4),0.,1.)); float s=smoothstep(.60,.78,vn(p*34.))+.7*smoothstep(.62,.8,vn(p*19.+3.)); c=mix(c,vec3(.58,.13,.025),HEAT*clamp(s*.75+.22,0.,1.)); return M(c,.45,.045,.12); }
