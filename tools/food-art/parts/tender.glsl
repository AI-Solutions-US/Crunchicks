float map(vec3 p){ gid=0; p.y-=.08*sin(p.x*1.8+.6); p.z-=.16*sin(p.x*1.5); float w=mix(.36,.20,smoothstep(-.9,1.1,p.x))+.04*sin(p.x*6.); vec3 q=p; q.z*=.82; float d=cap(q,vec3(-.82,0,0),vec3(.92,0,0),w,w*.85); if(d>.3) return d-.2; return (d-crust(p+3.,5.6)*.13); }
M mat(int id,vec3 p,vec3 n){ return M(crustCol(p+3.,5.6,0.),.42,.05,.05); }
