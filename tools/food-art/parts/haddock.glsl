float map(vec3 p){ gid=0; vec3 q=p; q.y-=.10*sin(p.x*1.6+.4); q.z-=.13*sin(p.x*1.3); float k=smoothstep(-1.15,1.2,p.x); float d=ell(q*vec3(1,1,1),vec3(1.22,.24,mix(.56,.34,k))); d=d*.8; if(d>.25) return d-.13; return d-crust(p+5.,6.4)*.10; }
M mat(int id,vec3 p,vec3 n){ return M(crustCol(p+5.,6.4,0.),.42,.05,.05); }
